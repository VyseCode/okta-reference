import { z } from "zod";

export const groupCreateSchema = z.object({
  name: z.string().trim().min(2, "Group name must be at least 2 characters").max(80),
  description: z.string().trim().max(220).default(""),
  type: z.enum(["okta", "app"]).default("okta"),
});

export const groupUpdateSchema = groupCreateSchema.partial();

export const membershipSchema = z.object({
  userId: z.string().regex(/^[a-f\d]{24}$/i, "Select a valid user"),
});

export type GroupCreateInput = z.infer<typeof groupCreateSchema>;
export type GroupUpdateInput = z.infer<typeof groupUpdateSchema>;
