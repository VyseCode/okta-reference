import { z } from "zod";

export const policyRuleSchema = z.object({
  id: z.string().min(1).max(48),
  name: z.string().trim().min(1).max(80),
  summary: z.string().trim().min(1).max(200),
  action: z.enum(["allow", "deny", "require_mfa"]),
  enabled: z.boolean().default(true),
  priority: z.number().int().min(1).max(99),
});

export const policyUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().max(220),
    enabled: z.boolean(),
    rules: z.array(policyRuleSchema).max(20),
  })
  .partial();

export const policyRuleUpdateSchema = z.object({
  enabled: z.boolean(),
});

export type PolicyRule = z.infer<typeof policyRuleSchema>;
export type PolicyUpdateInput = z.infer<typeof policyUpdateSchema>;
