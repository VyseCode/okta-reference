import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { routeError } from "@/lib/http";
import { listPolicies } from "@/lib/services/policies";

export async function GET(request: Request) {
  try {
    await connectDb();
    const type = new URL(request.url).searchParams.get("type") ?? "all";
    return NextResponse.json({ data: await listPolicies(type) });
  } catch (error) {
    return routeError(error);
  }
}
