import { GroupModel } from "@/models/Group";
import { UserModel } from "@/models/User";
import type { UserCreateInput, UserUpdateInput } from "@/lib/schemas/users";
import { HttpError, asJson } from "@/lib/http";
import { writeAuditEvent } from "@/lib/services/audit";
import { displayName, escapeRegex, requireObjectId } from "@/lib/services/shared";

export async function listUsers({
  q = "",
  status = "all",
}: {
  q?: string;
  status?: string;
} = {}) {
  const filter: Record<string, unknown> = {};
  if (status === "active" || status === "suspended") filter.status = status;
  if (q.trim()) {
    const expression = new RegExp(escapeRegex(q.trim()), "i");
    filter.$or = [
      { firstName: expression },
      { lastName: expression },
      { email: expression },
      { department: expression },
      { title: expression },
    ];
  }

  const [users, total] = await Promise.all([
    UserModel.find(filter).sort({ lastName: 1, firstName: 1 }).lean(),
    UserModel.countDocuments(filter),
  ]);
  return { items: asJson(users), total };
}

export async function createUser(input: UserCreateInput) {
  const user = await UserModel.create(input);
  const name = displayName(user);
  await writeAuditEvent({
    eventType: "user.account.create",
    target: name,
    targetType: "user",
    outcome: "success",
    severity: "info",
    description: `Created ${name} in the local directory.`,
  });
  return asJson(user.toObject());
}

export async function updateUser(id: string, input: UserUpdateInput) {
  requireObjectId(id, "User");
  if (!Object.keys(input).length) throw new HttpError("Provide at least one profile change.", 422);

  const before = await UserModel.findById(id).lean();
  if (!before) throw new HttpError("User could not be found.", 404);
  const user = await UserModel.findByIdAndUpdate(
    id,
    { $set: input },
    { returnDocument: "after", runValidators: true },
  );
  if (!user) throw new HttpError("User could not be found.", 404);

  const name = displayName(user);
  const statusChanged = input.status && input.status !== before.status;
  const eventType = statusChanged
    ? input.status === "suspended"
      ? "user.account.suspend"
      : "user.account.activate"
    : "user.account.update_profile";
  await writeAuditEvent({
    eventType,
    target: name,
    targetType: "user",
    outcome: "success",
    severity: statusChanged && input.status === "suspended" ? "warning" : "info",
    description: statusChanged
      ? `${input.status === "suspended" ? "Suspended" : "Activated"} the ${name} demo account.`
      : `Updated profile attributes for ${name}.`,
  });

  return asJson(user.toObject());
}

export async function deleteUser(id: string) {
  requireObjectId(id, "User");
  const user = await UserModel.findById(id);
  if (!user) throw new HttpError("User could not be found.", 404);
  const name = displayName(user);

  await Promise.all([
    UserModel.findByIdAndDelete(id),
    GroupModel.updateMany({ members: user._id }, { $pull: { members: user._id } }),
  ]);
  await writeAuditEvent({
    eventType: "user.account.delete",
    target: name,
    targetType: "user",
    outcome: "success",
    severity: "warning",
    description: `Deleted ${name} and removed the user from directory groups.`,
  });
}
