import { randomUUID } from "node:crypto";
import { ApplicationModel } from "@/models/Application";
import type {
  ApplicationCreateInput,
  ApplicationUpdateInput,
} from "@/lib/schemas/applications";
import { asJson, HttpError } from "@/lib/http";
import { writeAuditEvent } from "@/lib/services/audit";
import { escapeRegex, requireObjectId } from "@/lib/services/shared";

export async function listApplications({
  q = "",
  category = "all",
  status = "all",
}: {
  q?: string;
  category?: string;
  status?: string;
} = {}) {
  const filter: Record<string, unknown> = {};
  if (category !== "all") filter.category = category;
  if (status === "active" || status === "inactive") filter.status = status;
  if (q.trim()) {
    const expression = new RegExp(escapeRegex(q.trim()), "i");
    filter.$or = [
      { name: expression },
      { description: expression },
      { category: expression },
      { signOnMethod: expression },
    ];
  }
  const [items, total] = await Promise.all([
    ApplicationModel.find(filter).sort({ name: 1 }).lean(),
    ApplicationModel.countDocuments(filter),
  ]);
  return { items: asJson(items), total };
}

export async function createApplication(input: ApplicationCreateInput) {
  const baseSlug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const application = await ApplicationModel.create({
    ...input,
    slug: `${baseSlug}-${randomUUID().slice(0, 6)}`,
  });
  await writeAuditEvent({
    eventType: "application.lifecycle.create",
    target: input.name,
    targetType: "application",
    outcome: "success",
    severity: "info",
    description: `Added ${input.name} to the local application catalog.`,
  });
  return asJson(application.toObject());
}

export async function updateApplication(id: string, input: ApplicationUpdateInput) {
  requireObjectId(id, "Application");
  if (!Object.keys(input).length) throw new HttpError("Provide at least one application change.", 422);
  const before = await ApplicationModel.findById(id).lean();
  if (!before) throw new HttpError("Application could not be found.", 404);
  const application = await ApplicationModel.findByIdAndUpdate(
    id,
    { $set: input },
    { returnDocument: "after", runValidators: true },
  );
  if (!application) throw new HttpError("Application could not be found.", 404);

  const statusChanged = input.status && input.status !== before.status;
  await writeAuditEvent({
    eventType: statusChanged
      ? input.status === "active"
        ? "application.lifecycle.activate"
        : "application.lifecycle.deactivate"
      : "application.lifecycle.update",
    target: application.name,
    targetType: "application",
    outcome: "success",
    severity: statusChanged && input.status === "inactive" ? "warning" : "info",
    description: statusChanged
      ? `${input.status === "active" ? "Enabled" : "Disabled"} the local ${application.name} integration.`
      : `Updated the local ${application.name} application record.`,
  });
  return asJson(application.toObject());
}

export async function deleteApplication(id: string) {
  requireObjectId(id, "Application");
  const application = await ApplicationModel.findByIdAndDelete(id);
  if (!application) throw new HttpError("Application could not be found.", 404);
  await writeAuditEvent({
    eventType: "application.lifecycle.delete",
    target: application.name,
    targetType: "application",
    outcome: "success",
    severity: "warning",
    description: `Removed ${application.name} from the local application catalog.`,
  });
}
