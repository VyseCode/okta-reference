import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { parseBody, routeError } from "@/lib/http";
import { policyRuleUpdateSchema } from "@/lib/schemas/policies";
import { updatePolicyRule } from "@/lib/services/policies";

type RouteParams = { params: Promise<{ id: string; ruleId: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const [{ id, ruleId }, { enabled }] = await Promise.all([
      params,
      parseBody(request, policyRuleUpdateSchema),
    ]);
    await connectDb();
    return NextResponse.json({
      data: await updatePolicyRule(id, ruleId, enabled),
    });
  } catch (error) {
    return routeError(error);
  }
}
