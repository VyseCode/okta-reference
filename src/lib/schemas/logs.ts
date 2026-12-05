import { z } from "zod";

export const systemLogQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  outcome: z.enum(["all", "success", "failure"]).optional().default("all"),
  eventType: z.string().trim().max(80).optional().default("all"),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
});

export const systemLogRecordSchema = z.object({
  eventKey: z.string().min(1).max(120),
  actor: z.string().trim().min(1).max(100),
  actorEmail: z.string().trim().email().max(180),
  eventType: z.string().trim().min(1).max(100),
  target: z.string().trim().min(1).max(180),
  targetType: z.enum(["user", "group", "application", "policy", "system"]),
  outcome: z.enum(["success", "failure"]),
  severity: z.enum(["info", "warning", "error"]),
  description: z.string().trim().max(240).default(""),
  published: z.coerce.date().default(() => new Date()),
});

export type SystemLogQuery = z.infer<typeof systemLogQuerySchema>;
export type SystemLogRecordInput = z.infer<typeof systemLogRecordSchema>;
