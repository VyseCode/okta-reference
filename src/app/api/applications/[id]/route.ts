import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { parseBody, routeError } from "@/lib/http";
import { applicationUpdateSchema } from "@/lib/schemas/applications";
import { deleteApplication, updateApplication } from "@/lib/services/applications";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const input = await parseBody(request, applicationUpdateSchema);
    await connectDb();
    return NextResponse.json({ data: await updateApplication(id, input) });
  } catch (error) {
    return routeError(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    await connectDb();
    await deleteApplication(id);
    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    return routeError(error);
  }
}
