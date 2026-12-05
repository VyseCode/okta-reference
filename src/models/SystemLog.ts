import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";

const systemLogSchema = new Schema(
  {
    eventKey: { type: String, required: true, unique: true, maxlength: 120 },
    actor: { type: String, required: true, trim: true, maxlength: 100 },
    actorEmail: { type: String, required: true, lowercase: true, trim: true, maxlength: 180 },
    eventType: { type: String, required: true, trim: true, maxlength: 100 },
    target: { type: String, required: true, trim: true, maxlength: 180 },
    targetType: {
      type: String,
      enum: ["user", "group", "application", "policy", "system"],
      required: true,
    },
    outcome: { type: String, enum: ["success", "failure"], default: "success", index: true },
    severity: { type: String, enum: ["info", "warning", "error"], default: "info" },
    description: { type: String, default: "", trim: true, maxlength: 240 },
    published: { type: Date, default: Date.now, index: true },
    clientIp: { type: String, default: "127.0.0.1" },
  },
  { timestamps: true, versionKey: false },
);

systemLogSchema.index({ published: -1 });
systemLogSchema.index({ eventType: 1, published: -1 });
systemLogSchema.index({ outcome: 1, published: -1 });

export type SystemLogDocument = InferSchemaType<typeof systemLogSchema>;
export const SystemLogModel =
  (models.SystemLog as Model<SystemLogDocument> | undefined) ||
  model<SystemLogDocument>("SystemLog", systemLogSchema);
