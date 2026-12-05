import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";

const ruleSchema = new Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 48 },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    summary: { type: String, required: true, trim: true, maxlength: 200 },
    action: { type: String, enum: ["allow", "deny", "require_mfa"], required: true },
    enabled: { type: Boolean, default: true },
    priority: { type: Number, required: true, min: 1, max: 99 },
  },
  { _id: false },
);

const policySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    type: { type: String, enum: ["sign_on", "mfa"], required: true, index: true },
    description: { type: String, default: "", trim: true, maxlength: 220 },
    enabled: { type: Boolean, default: true, index: true },
    rules: { type: [ruleSchema], default: [] },
    priority: { type: Number, default: 10, min: 1, max: 99 },
  },
  { timestamps: true, versionKey: false },
);

policySchema.index({ type: 1, priority: 1 });
policySchema.index({ name: 1, type: 1 }, { unique: true });

export type PolicyDocument = InferSchemaType<typeof policySchema>;
export const PolicyModel =
  (models.Policy as Model<PolicyDocument> | undefined) ||
  model<PolicyDocument>("Policy", policySchema);
