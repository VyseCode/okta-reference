import mongoose from "mongoose";
import { HttpError } from "@/lib/http";

export function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function requireObjectId(value: string, label = "Record") {
  if (!mongoose.isValidObjectId(value)) {
    throw new HttpError(`${label} could not be found.`, 404);
  }
}

export function displayName(record: { firstName: string; lastName: string }) {
  return `${record.firstName} ${record.lastName}`.trim();
}
