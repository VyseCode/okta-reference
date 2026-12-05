import { z } from "zod";

export const userStatuses = ["active", "suspended"] as const;

export const userCreateSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(60),
  lastName: z.string().trim().min(1, "Last name is required").max(60),
  email: z.string().trim().email("Enter a valid email address").max(180).toLowerCase(),
  department: z.string().trim().max(80).default(""),
  title: z.string().trim().max(100).default(""),
  status: z.enum(userStatuses).default("active"),
});

export const userUpdateSchema = userCreateSchema.partial();

export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;
