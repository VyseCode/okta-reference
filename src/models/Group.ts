import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";

const groupSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 80 },
    description: { type: String, default: "", trim: true, maxlength: 220 },
    type: { type: String, enum: ["okta", "app"], default: "okta", index: true },
    members: [{ type: Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true, versionKey: false },
);

export type GroupDocument = InferSchemaType<typeof groupSchema>;
export const GroupModel =
  (models.Group as Model<GroupDocument> | undefined) ||
  model<GroupDocument>("Group", groupSchema);
