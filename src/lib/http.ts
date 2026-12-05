import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { z, type ZodType } from "zod";

export class HttpError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let value: unknown;
  try {
    value = await request.json();
  } catch {
    throw new HttpError("Request body must be valid JSON.", 400);
  }

  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new HttpError("Please review the highlighted fields.", 422, parsed.error.issues);
  }
  return parsed.data;
}

export function routeError(error: unknown) {
  unstable_rethrow(error);

  if (error instanceof HttpError) {
    return NextResponse.json(
      { error: error.message, ...(error.details ? { details: error.details } : {}) },
      { status: error.status },
    );
  }

  if (error instanceof z.ZodError) {
    return NextResponse.json(
      { error: "Please review the highlighted fields.", details: error.issues },
      { status: 422 },
    );
  }

  if (
    error instanceof Error &&
    (error.name === "MongooseServerSelectionError" ||
      error.name === "MongoNetworkError" ||
      error.name === "MongoNotConnectedError")
  ) {
    return NextResponse.json(
      {
        error: "MongoDB is unavailable. Start the local MongoDB service and try again.",
        code: "DATABASE_UNAVAILABLE",
      },
      { status: 503 },
    );
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: number }).code === 11000
  ) {
    return NextResponse.json(
      { error: "A record with that name or email already exists.", code: "DUPLICATE_RECORD" },
      { status: 409 },
    );
  }

  console.error("API route failed:", error);
  return NextResponse.json(
    { error: "Something went wrong while processing this request.", code: "INTERNAL_ERROR" },
    { status: 500 },
  );
}

export function asJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
