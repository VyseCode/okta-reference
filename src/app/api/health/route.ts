import { connection, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import { routeError } from "@/lib/http";

export async function GET() {
  try {
    await connection();
    await connectDb();
    return NextResponse.json({
      data: {
        status: "ok",
        database: mongoose.connection.name,
      },
    });
  } catch (error) {
    return routeError(error);
  }
}
