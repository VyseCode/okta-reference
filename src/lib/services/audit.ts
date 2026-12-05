import { randomUUID } from "node:crypto";
import { SystemLogModel } from "@/models/SystemLog";
import type { SystemLogRecordInput } from "@/lib/schemas/logs";

type AuditEvent = Omit<SystemLogRecordInput, "eventKey" | "actor" | "actorEmail" | "published"> & {
  actor?: string;
  actorEmail?: string;
};

export async function writeAuditEvent(event: AuditEvent) {
  return SystemLogModel.create({
    ...event,
    actor: event.actor ?? "Alex Morgan",
    actorEmail: event.actorEmail ?? "alex.morgan@acme.example",
    eventKey: randomUUID(),
    published: new Date(),
    clientIp: "127.0.0.1",
  });
}
