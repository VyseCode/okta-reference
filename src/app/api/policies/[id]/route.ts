import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { parseBody, routeError } from "@/lib/http";
import { policyUpdateSchema } from "@/lib/schemas/policies";
import { updatePolicy } from "@/lib/services/policies";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const input = await parseBody(request, policyUpdateSchema);
    await connectDb();
    return NextResponse.json({ data: await updatePolicy(id, input) });
  } catch (error) {
    return routeError(error);
  }
}
