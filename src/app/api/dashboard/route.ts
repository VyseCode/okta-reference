import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { routeError } from "@/lib/http";
import { getDashboardSummary } from "@/lib/services/dashboard";

export async function GET() {
  try {
    await connectDb();
    return NextResponse.json({ data: await getDashboardSummary() });
  } catch (error) {
    return routeError(error);
  }
}
