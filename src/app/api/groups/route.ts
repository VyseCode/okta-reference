import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { parseBody, routeError } from "@/lib/http";
import { groupCreateSchema } from "@/lib/schemas/groups";
import { createGroup, listGroups } from "@/lib/services/groups";

export async function GET(request: Request) {
  try {
    await connectDb();
    const url = new URL(request.url);
    const result = await listGroups({
      q: url.searchParams.get("q") ?? "",
      type: url.searchParams.get("type") ?? "all",
    });
    return NextResponse.json({ data: result });
  } catch (error) {
    return routeError(error);
  }
}

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, groupCreateSchema);
    await connectDb();
    return NextResponse.json({ data: await createGroup(input) }, { status: 201 });
  } catch (error) {
    return routeError(error);
  }
}
