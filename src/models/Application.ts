import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";

const applicationSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: "", trim: true, maxlength: 220 },
    category: {
      type: String,
      enum: ["Collaboration", "Productivity", "Engineering", "Finance", "Sales", "HR", "Infrastructure"],
      default: "Productivity",
      index: true,
    },
    signOnMethod: { type: String, enum: ["SAML 2.0", "OIDC", "Bookmark"], default: "SAML 2.0" },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
    launchUrl: { type: String, default: "", trim: true, maxlength: 240 },
    assignmentCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

applicationSchema.index({ name: 1 });

export type ApplicationDocument = InferSchemaType<typeof applicationSchema>;
export const ApplicationModel =
  (models.Application as Model<ApplicationDocument> | undefined) ||
  model<ApplicationDocument>("Application", applicationSchema);
