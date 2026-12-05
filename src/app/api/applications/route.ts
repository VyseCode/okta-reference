import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { parseBody, routeError } from "@/lib/http";
import { applicationCreateSchema } from "@/lib/schemas/applications";
import { createApplication, listApplications } from "@/lib/services/applications";

export async function GET(request: Request) {
  try {
    await connectDb();
    const url = new URL(request.url);
    const result = await listApplications({
      q: url.searchParams.get("q") ?? "",
      category: url.searchParams.get("category") ?? "all",
      status: url.searchParams.get("status") ?? "all",
    });
    return NextResponse.json({ data: result });
  } catch (error) {
    return routeError(error);
  }
}

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, applicationCreateSchema);
    await connectDb();
    return NextResponse.json({ data: await createApplication(input) }, { status: 201 });
  } catch (error) {
    return routeError(error);
  }
}
