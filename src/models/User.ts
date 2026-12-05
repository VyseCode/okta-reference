import { model, models, Schema, type InferSchemaType } from "mongoose";

const userSchema = new Schema(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 60 },
    lastName: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    department: { type: String, default: "", trim: true, maxlength: 80 },
    title: { type: String, default: "", trim: true, maxlength: 100 },
    status: { type: String, enum: ["active", "suspended"], default: "active", index: true },
    lastLoginAt: { type: Date, default: null },
    source: { type: String, enum: ["Okta", "Active Directory"], default: "Okta" },
  },
  { timestamps: true, versionKey: false },
);

userSchema.index({ lastName: 1, firstName: 1 });
userSchema.index({ email: 1 }, { unique: true });

export type UserDocument = InferSchemaType<typeof userSchema>;
export const UserModel =
  models.User || model("User", userSchema);
