import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { parseBody, routeError } from "@/lib/http";
import { userCreateSchema } from "@/lib/schemas/users";
import { createUser, listUsers } from "@/lib/services/users";

export async function GET(request: Request) {
  try {
    await connectDb();
    const url = new URL(request.url);
    const result = await listUsers({
      q: url.searchParams.get("q") ?? "",
      status: url.searchParams.get("status") ?? "all",
    });
    return NextResponse.json({ data: result });
  } catch (error) {
    return routeError(error);
  }
}

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, userCreateSchema);
    await connectDb();
    const user = await createUser(input);
    return NextResponse.json({ data: user }, { status: 201 });
  } catch (error) {
    return routeError(error);
  }
}
