import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { parseBody, routeError } from "@/lib/http";
import { membershipSchema } from "@/lib/schemas/groups";
import { changeGroupMembership } from "@/lib/services/groups";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  try {
    const [{ id }, { userId }] = await Promise.all([
      params,
      parseBody(request, membershipSchema),
    ]);
    await connectDb();
    return NextResponse.json({
      data: await changeGroupMembership(id, userId, "add"),
    });
  } catch (error) {
    return routeError(error);
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const [{ id }, { userId }] = await Promise.all([
      params,
      parseBody(request, membershipSchema),
    ]);
    await connectDb();
    return NextResponse.json({
      data: await changeGroupMembership(id, userId, "remove"),
    });
  } catch (error) {
    return routeError(error);
  }
}
