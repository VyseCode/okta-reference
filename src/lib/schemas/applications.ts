import { z } from "zod";

export const applicationCategories = [
  "Collaboration",
  "Productivity",
  "Engineering",
  "Finance",
  "Sales",
  "HR",
  "Infrastructure",
] as const;

export const signOnMethods = ["SAML 2.0", "OIDC", "Bookmark"] as const;

export const applicationCreateSchema = z.object({
  name: z.string().trim().min(2, "Application name must be at least 2 characters").max(80),
  description: z.string().trim().max(220).default(""),
  category: z.enum(applicationCategories).default("Productivity"),
  signOnMethod: z.enum(signOnMethods).default("SAML 2.0"),
  status: z.enum(["active", "inactive"]).default("active"),
  launchUrl: z.string().trim().max(240).default(""),
});

export const applicationUpdateSchema = applicationCreateSchema.partial();

export type ApplicationCreateInput = z.infer<typeof applicationCreateSchema>;
export type ApplicationUpdateInput = z.infer<typeof applicationUpdateSchema>;
