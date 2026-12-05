import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { routeError } from "@/lib/http";
import { systemLogQuerySchema } from "@/lib/schemas/logs";
import { listSystemLogs } from "@/lib/services/logs";

export async function GET(request: Request) {
  try {
    await connectDb();
    const url = new URL(request.url);
    const query = systemLogQuerySchema.parse({
      q: url.searchParams.get("q") ?? undefined,
      outcome: url.searchParams.get("outcome") ?? undefined,
      eventType: url.searchParams.get("eventType") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
      page: url.searchParams.get("page") ?? undefined,
    });
    return NextResponse.json({ data: await listSystemLogs(query) });
  } catch (error) {
    return routeError(error);
  }
}
