"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { Dialog, EmptyState, ErrorState, InlineNotice, LoadingState, StatusBadge } from "@/components/admin-ui";
import { apiRequest, getErrorMessage } from "@/lib/client";

type LogEvent = {
  _id: string;
  eventKey: string;
  eventType: string;
  actor: string;
  actorEmail: string;
  target: string;
  targetType: "user" | "group" | "application" | "policy" | "system";
  outcome: "success" | "failure";
  severity: "info" | "warning" | "error";
  description: string;
  published: string;
  clientIp: string;
};

type LogResult = {
  items: LogEvent[];
  total: number;
  page: number;
  pages: number;
  eventTypes: string[];
};

function titleCaseEvent(value: string) {
  return value
    .split(".")
    .slice(-2)
    .join(" ")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function SystemLogView() {
  const [result, setResult] = useState<LogResult>({
    items: [],
    total: 0,
    page: 1,
    pages: 1,
    eventTypes: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [outcome, setOutcome] = useState("all");
  const [eventType, setEventType] = useState("all");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selected, setSelected] = useState<LogEvent | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 220);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        q: debouncedSearch,
        outcome,
        eventType,
        page: String(page),
        limit: "25",
      });
      setResult(await apiRequest<LogResult>(`/api/logs?${params}`));
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, eventType, outcome, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  function updateSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function updateOutcome(value: string) {
    setOutcome(value);
    setPage(1);
  }

  function updateEventType(value: string) {
    setEventType(value);
    setPage(1);
  }

  function exportCsv() {
    if (!result.items.length) {
      setNotice({ message: "There are no visible events to export.", tone: "error" });
      return;
    }
    const fields = ["published", "eventType", "actor", "actorEmail", "target", "targetType", "outcome", "severity", "description"];
    const lines = [
      fields.join(","),
      ...result.items.map((item) =>
        fields.map((field) => `"${String(item[field as keyof LogEvent] ?? "").replaceAll('"', '""')}"`).join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "okta-reference-system-log.csv";
    anchor.click();
    URL.revokeObjectURL(url);
    setNotice({ message: "Current page exported as CSV.", tone: "success" });
  }

  return (
    <>
      <div className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">REPORTS / SYSTEM LOG</p>
          <h1 className="page-title">System Log</h1>
          <p className="page-description">
            Search and review simulated activity across people, applications, groups, and policies.
          </p>
        </div>
        <div className="header-actions">
          <button className="button" type="button" onClick={exportCsv}>
            <Icon name="download" size={14} /> Export CSV
          </button>
          <button className="button" type="button" onClick={() => setRefreshKey((key) => key + 1)}>
            <Icon name="clock" size={14} /> Refresh
          </button>
        </div>
      </div>
      <div className="simulation-banner">
        <Icon name="globe" size={15} />
        <span><strong>Synthetic audit trail</strong> · Events describe local demo changes only; no real authentication telemetry is collected.</span>
      </div>
      {notice && <InlineNotice message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}

      <section className="log-summary-row" aria-label="System log overview">
        <div className="log-summary-card card">
          <span className="log-summary-icon"><Icon name="activity" size={18} /></span>
          <span><strong>{loading ? "—" : result.total.toLocaleString()}</strong><small>events in this view</small></span>
        </div>
        <div className="log-summary-card card">
          <span className="log-summary-icon log-summary-icon-green"><Icon name="check" size={18} /></span>
          <span><strong>{loading ? "—" : result.items.filter((item) => item.outcome === "success").length}</strong><small>successful on this page</small></span>
        </div>
        <div className="log-summary-note">
          <Icon name="lock" size={15} /> Audit records are retained in the local MongoDB database.
        </div>
      </section>

      <section className="card data-card log-card">
        <div className="table-section-heading">
          <div><h2 className="card-title">Events</h2><p className="card-subtitle">Most recent events appear first</p></div>
          <span className="result-count">{result.total.toLocaleString()} total</span>
        </div>
        <div className="table-toolbar">
          <label className="table-search">
            <Icon name="search" size={15} />
            <input aria-label="Search system log" onChange={(event) => updateSearch(event.target.value)} placeholder="Search events, people, or targets" value={search} />
          </label>
          <div className="toolbar-filters">
            <label>
              <span className="sr-only">Outcome</span>
              <select aria-label="Filter by outcome" onChange={(event) => updateOutcome(event.target.value)} value={outcome}>
                <option value="all">All outcomes</option>
                <option value="success">Success</option>
                <option value="failure">Failure</option>
              </select>
            </label>
            <label>
              <span className="sr-only">Event type</span>
              <select aria-label="Filter by event type" onChange={(event) => updateEventType(event.target.value)} value={eventType}>
                <option value="all">All event types</option>
                {result.eventTypes.map((item) => <option key={item} value={item}>{titleCaseEvent(item)}</option>)}
              </select>
            </label>
          </div>
        </div>
        {loading ? (
          <LoadingState label="Loading system events" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => setRefreshKey((key) => key + 1)} />
        ) : result.items.length === 0 ? (
          <EmptyState
            title="No events found"
            detail={search || outcome !== "all" || eventType !== "all" ? "Try changing the search or filters." : "Events will appear here as local simulation actions are performed."}
          />
        ) : (
          <div className="table-scroll">
            <table className="data-table log-table">
              <thead>
                <tr><th>Event</th><th>Actor</th><th>Target</th><th>Outcome</th><th>Published</th><th><span className="sr-only">Details</span></th></tr>
              </thead>
              <tbody>
                {result.items.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <div className="event-cell">
                        <span className={`event-severity event-severity-${item.severity}`} />
                        <span className="event-copy"><strong>{titleCaseEvent(item.eventType)}</strong><small>{item.eventType}</small></span>
                      </div>
                    </td>
                    <td><span className="log-actor"><span className="owner-avatar">{item.actor.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span><span>{item.actor}</span></span></td>
                    <td><span className="log-target"><strong>{item.target}</strong><small>{item.targetType}</small></span></td>
                    <td><StatusBadge tone={item.outcome === "success" ? "success" : "warning"}><span className="badge-dot" />{item.outcome === "success" ? "Success" : "Failure"}</StatusBadge></td>
                    <td><time className="log-time">{formatTime(item.published)}</time></td>
                    <td><button className="button button-small" type="button" onClick={() => setSelected(item)}>Details</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !error && result.items.length > 0 && (
          <div className="log-pagination">
            <span>Showing {(page - 1) * 25 + 1}–{Math.min(page * 25, result.total)} of {result.total} events</span>
            <div>
              <button className="button button-small" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} type="button">Previous</button>
              <span>Page {page} of {result.pages}</span>
              <button className="button button-small" disabled={page >= result.pages} onClick={() => setPage((value) => Math.min(result.pages, value + 1))} type="button">Next</button>
            </div>
          </div>
        )}
      </section>

      {selected && (
        <Dialog
          title="Event details"
          description="Full details for a synthetic local system log event."
          onClose={() => setSelected(null)}
        >
          <div className="event-detail-grid">
            <span>Event type</span><strong>{selected.eventType}</strong>
            <span>Published</span><strong>{formatTime(selected.published)}</strong>
            <span>Actor</span><strong>{selected.actor} · {selected.actorEmail}</strong>
            <span>Target</span><strong>{selected.target} · {selected.targetType}</strong>
            <span>Outcome</span><StatusBadge tone={selected.outcome === "success" ? "success" : "warning"}>{selected.outcome}</StatusBadge>
            <span>Severity</span><StatusBadge tone={selected.severity === "error" ? "danger" : selected.severity === "warning" ? "warning" : "neutral"}>{selected.severity}</StatusBadge>
            <span>Client address</span><strong>{selected.clientIp}</strong>
            <span>Description</span><p>{selected.description}</p>
          </div>
          <div className="dialog-disclaimer"><Icon name="globe" size={14} /> This record is synthetic and was generated by the local reference app.</div>
          <div className="dialog-footer"><button className="button button-primary" onClick={() => setSelected(null)} type="button">Close</button></div>
        </Dialog>
      )}
    </>
  );
}
