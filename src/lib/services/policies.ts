import { PolicyModel } from "@/models/Policy";
import type { PolicyUpdateInput } from "@/lib/schemas/policies";
import { asJson, HttpError } from "@/lib/http";
import { writeAuditEvent } from "@/lib/services/audit";
import { requireObjectId } from "@/lib/services/shared";

export async function listPolicies(type = "all") {
  const filter: { type?: "sign_on" | "mfa" } = {};
  if (type === "sign_on" || type === "mfa") filter.type = type;
  const items = await PolicyModel.find(filter).sort({ priority: 1, name: 1 }).lean();
  return { items: asJson(items), total: items.length };
}

export async function updatePolicy(id: string, input: PolicyUpdateInput) {
  requireObjectId(id, "Policy");
  if (!Object.keys(input).length) throw new HttpError("Provide at least one policy change.", 422);
  const policy = await PolicyModel.findByIdAndUpdate(
    id,
    { $set: input },
    { returnDocument: "after", runValidators: true },
  );
  if (!policy) throw new HttpError("Policy could not be found.", 404);
  const enabledChanged = typeof input.enabled === "boolean";
  await writeAuditEvent({
    eventType: enabledChanged
      ? input.enabled
        ? "policy.lifecycle.activate"
        : "policy.lifecycle.deactivate"
      : "policy.lifecycle.update",
    target: policy.name,
    targetType: "policy",
    outcome: "success",
    severity: enabledChanged && !input.enabled ? "warning" : "info",
    description: enabledChanged
      ? `${input.enabled ? "Enabled" : "Disabled"} the simulated ${policy.name}.`
      : `Updated rules for the simulated ${policy.name}.`,
  });
  return asJson(policy.toObject());
}

export async function updatePolicyRule(
  policyId: string,
  ruleId: string,
  enabled: boolean,
) {
  requireObjectId(policyId, "Policy");
  const policy = await PolicyModel.findById(policyId);
  if (!policy) throw new HttpError("Policy could not be found.", 404);
  const rule = policy.rules.find((candidate) => candidate.id === ruleId);
  if (!rule) throw new HttpError("Policy rule could not be found.", 404);
  if (rule.enabled === enabled) return asJson(policy.toObject());

  rule.enabled = enabled;
  await policy.save();
  await writeAuditEvent({
    eventType: "policy.lifecycle.update",
    target: policy.name,
    targetType: "policy",
    outcome: "success",
    severity: "info",
    description: `${enabled ? "Enabled" : "Disabled"} the ${rule.name} simulation rule.`,
  });
  return asJson(policy.toObject());
}
