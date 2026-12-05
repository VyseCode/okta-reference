import { SystemLogModel } from "@/models/SystemLog";
import type { SystemLogQuery } from "@/lib/schemas/logs";
import { asJson } from "@/lib/http";
import { escapeRegex } from "@/lib/services/shared";

export async function listSystemLogs(query: SystemLogQuery) {
  const filter: Record<string, unknown> = {};
  if (query.outcome !== "all") filter.outcome = query.outcome;
  if (query.eventType !== "all") filter.eventType = query.eventType;
  if (query.q) {
    const expression = new RegExp(escapeRegex(query.q), "i");
    filter.$or = [
      { actor: expression },
      { actorEmail: expression },
      { eventType: expression },
      { target: expression },
      { description: expression },
    ];
  }

  const [items, total, eventTypes] = await Promise.all([
    SystemLogModel.find(filter)
      .sort({ published: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    SystemLogModel.countDocuments(filter),
    SystemLogModel.distinct("eventType"),
  ]);
  return {
    items: asJson(items),
    total,
    page: query.page,
    limit: query.limit,
    pages: Math.max(1, Math.ceil(total / query.limit)),
    eventTypes: eventTypes.sort(),
  };
}
