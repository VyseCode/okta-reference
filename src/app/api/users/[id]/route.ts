import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { parseBody, routeError } from "@/lib/http";
import { userUpdateSchema } from "@/lib/schemas/users";
import { deleteUser, updateUser } from "@/lib/services/users";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const input = await parseBody(request, userUpdateSchema);
    await connectDb();
    return NextResponse.json({ data: await updateUser(id, input) });
  } catch (error) {
    return routeError(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    await connectDb();
    await deleteUser(id);
    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    return routeError(error);
  }
}
