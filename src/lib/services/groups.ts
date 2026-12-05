import mongoose from "mongoose";
import { GroupModel } from "@/models/Group";
import { UserModel } from "@/models/User";
import type { GroupCreateInput, GroupUpdateInput } from "@/lib/schemas/groups";
import { asJson, HttpError } from "@/lib/http";
import { writeAuditEvent } from "@/lib/services/audit";
import { escapeRegex, requireObjectId } from "@/lib/services/shared";

const memberFields = "firstName lastName email department status";

export async function listGroups({ q = "", type = "all" }: { q?: string; type?: string } = {}) {
  const filter: Record<string, unknown> = {};
  if (type === "okta" || type === "app") filter.type = type;
  if (q.trim()) {
    const expression = new RegExp(escapeRegex(q.trim()), "i");
    filter.$or = [{ name: expression }, { description: expression }];
  }
  const [items, total] = await Promise.all([
    GroupModel.find(filter)
      .sort({ name: 1 })
      .populate("members", memberFields)
      .lean(),
    GroupModel.countDocuments(filter),
  ]);
  return { items: asJson(items), total };
}

export async function createGroup(input: GroupCreateInput) {
  const group = await GroupModel.create(input);
  await writeAuditEvent({
    eventType: "group.lifecycle.create",
    target: group.name,
    targetType: "group",
    outcome: "success",
    severity: "info",
    description: `Created the ${group.name} directory group.`,
  });
  return asJson(group.toObject());
}

export async function updateGroup(id: string, input: GroupUpdateInput) {
  requireObjectId(id, "Group");
  if (!Object.keys(input).length) throw new HttpError("Provide at least one group change.", 422);
  const group = await GroupModel.findByIdAndUpdate(
    id,
    { $set: input },
    { returnDocument: "after", runValidators: true },
  );
  if (!group) throw new HttpError("Group could not be found.", 404);
  await writeAuditEvent({
    eventType: "group.lifecycle.update",
    target: group.name,
    targetType: "group",
    outcome: "success",
    severity: "info",
    description: `Updated the ${group.name} directory group.`,
  });
  return asJson(group.toObject());
}

export async function deleteGroup(id: string) {
  requireObjectId(id, "Group");
  const group = await GroupModel.findByIdAndDelete(id);
  if (!group) throw new HttpError("Group could not be found.", 404);
  await writeAuditEvent({
    eventType: "group.lifecycle.delete",
    target: group.name,
    targetType: "group",
    outcome: "success",
    severity: "warning",
    description: `Deleted the ${group.name} directory group.`,
  });
}

export async function changeGroupMembership(
  groupId: string,
  userId: string,
  operation: "add" | "remove",
) {
  requireObjectId(groupId, "Group");
  requireObjectId(userId, "User");
  const [group, user] = await Promise.all([
    GroupModel.findById(groupId),
    UserModel.findById(userId).select("firstName lastName email"),
  ]);
  if (!group) throw new HttpError("Group could not be found.", 404);
  if (!user) throw new HttpError("User could not be found.", 404);

  const alreadyMember = group.members.some((memberId) =>
    new mongoose.Types.ObjectId(memberId).equals(user._id),
  );
  if (operation === "add" && !alreadyMember) {
    await GroupModel.updateOne({ _id: group._id }, { $addToSet: { members: user._id } });
  } else if (operation === "remove" && alreadyMember) {
    await GroupModel.updateOne({ _id: group._id }, { $pull: { members: user._id } });
  }

  if (alreadyMember !== (operation === "add")) {
    const name = `${user.firstName} ${user.lastName}`;
    await writeAuditEvent({
      eventType: operation === "add" ? "group.user_membership.add" : "group.user_membership.remove",
      target: group.name,
      targetType: "group",
      outcome: "success",
      severity: "info",
      description: `${operation === "add" ? "Added" : "Removed"} ${name} ${
        operation === "add" ? "to" : "from"
      } the ${group.name} group.`,
    });
  }

  const updated = await GroupModel.findById(groupId).populate("members", memberFields).lean();
  return asJson(updated);
}
