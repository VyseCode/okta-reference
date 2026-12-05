import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { parseBody, routeError } from "@/lib/http";
import { groupUpdateSchema } from "@/lib/schemas/groups";
import { deleteGroup, updateGroup } from "@/lib/services/groups";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const input = await parseBody(request, groupUpdateSchema);
    await connectDb();
    return NextResponse.json({ data: await updateGroup(id, input) });
  } catch (error) {
    return routeError(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    await connectDb();
    await deleteGroup(id);
    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    return routeError(error);
  }
}
