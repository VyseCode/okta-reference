"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { ErrorState, LoadingState } from "@/components/admin-ui";
import { apiRequest, getErrorMessage } from "@/lib/client";

type Summary = {
  metrics: {
    activeUsers: number;
    totalUsers: number;
    activeApplications: number;
    totalApplications: number;
    mfaEnrollment: number;
    signInEvents: number;
    groupCount: number;
    enabledPolicies: number;
  };
  signInTrend: { date: string; label: string; count: number }[];
  recentActivity: {
    _id: string;
    actor: string;
    actorEmail: string;
    eventType: string;
    target: string;
    targetType: string;
    outcome: string;
    description: string;
    published: string;
  }[];
};

function timeAgo(value: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function initials(value: string) {
  return value.split(" ").slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase();
}

function friendlyEvent(eventType: string) {
  const parts = eventType.split(".");
  return parts.slice(-2).join(" ").replaceAll("_", " ");
}

export function DashboardView() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setSummary(await apiRequest<Summary>("/api/dashboard"));
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const trendPoints = useMemo(() => {
    if (!summary?.signInTrend.length) return "";
    const max = Math.max(1, ...summary.signInTrend.map((point) => point.count));
    return summary.signInTrend
      .map((point, index) => {
        const x = (index / Math.max(1, summary.signInTrend.length - 1)) * 760;
        const y = 168 - (point.count / max) * 132;
        return `${x},${y}`;
      })
      .join(" ");
  }, [summary]);

  const metrics = summary
    ? [
        {
          label: "Active users",
          value: summary.metrics.activeUsers.toLocaleString(),
          change: `${summary.metrics.totalUsers} total`,
          note: "in your directory",
          icon: "users" as const,
          tone: "blue",
        },
        {
          label: "Applications",
          value: summary.metrics.totalApplications.toLocaleString(),
          change: `${summary.metrics.activeApplications} active`,
          note: "in the app catalog",
          icon: "apps" as const,
          tone: "violet",
        },
        {
          label: "MFA enrollment",
          value: `${summary.metrics.mfaEnrollment}%`,
          change: "Demo estimate",
          note: "synthetic directory metric",
          icon: "shield" as const,
          tone: "green",
        },
        {
          label: "Sign-in events",
          value: summary.metrics.signInEvents.toLocaleString(),
          change: "Last 7 days",
          note: "local audit events",
          icon: "activity" as const,
          tone: "amber",
        },
      ]
    : [];

  return (
    <>
      <div className="page-header dashboard-heading">
        <div className="page-header-copy">
          <p className="eyebrow">OVERVIEW</p>
          <h1 className="page-title">Welcome back, Alex</h1>
          <p className="page-description">Here&apos;s what&apos;s happening across your identity environment.</p>
        </div>
        <div className="header-actions">
          <button className="button" type="button" onClick={() => void load()}>
            <Icon name="clock" size={15} /> Refresh
          </button>
          <Link className="button" href="/reports/system-log"><Icon name="download" size={15} /> System Log</Link>
        </div>
      </div>
      <div className="simulation-banner">
        <Icon name="globe" size={15} />
        <span><strong>Demo organization</strong> · Data and actions are simulated locally. No authentication or external identity providers are connected.</span>
      </div>
      {error ? (
        <section className="card dashboard-load-error"><ErrorState message={error} onRetry={() => void load()} /></section>
      ) : loading || !summary ? (
        <section className="card dashboard-loading"><LoadingState label="Loading organization overview" /></section>
      ) : (
        <>
          <section className="metric-grid" aria-label="Organization metrics">
            {metrics.map((metric) => (
              <article className="metric-card card" key={metric.label}>
                <div className={`metric-icon metric-icon-${metric.tone}`}><Icon name={metric.icon} size={18} /></div>
                <div className="metric-content">
                  <p>{metric.label}</p>
                  <div className="metric-value-row"><strong>{metric.value}</strong><span className={`metric-change metric-change-${metric.tone}`}>{metric.change}</span></div>
                  <small>{metric.note}</small>
                </div>
                <button className="metric-more" aria-label={`More about ${metric.label}`} type="button"><Icon name="more" size={16} /></button>
              </article>
            ))}
          </section>

          <div className="dashboard-main-grid">
            <section className="card sign-in-card">
              <div className="card-header">
                <div><h2 className="card-title">Sign-in activity</h2><p className="card-subtitle">Authentication events across your organization</p></div>
                <Link className="text-link" href="/reports/system-log">View system log <Icon name="arrow" size={14} /></Link>
              </div>
              <div className="chart-summary"><div><span className="chart-legend-dot" /><span>Successful sign-ins</span></div><strong>{summary.metrics.signInEvents.toLocaleString()} <small>events</small></strong></div>
              <div className="chart-wrap" role="img" aria-label="Sign-ins trend over the last seven days">
                <div className="chart-y-labels"><span>2.0k</span><span>1.5k</span><span>1.0k</span><span>500</span><span>0</span></div>
                <svg className="activity-chart" viewBox="0 0 760 194" preserveAspectRatio="none">
                  <defs><linearGradient id="area-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#2796c5" stopOpacity=".17" /><stop offset="100%" stopColor="#2796c5" stopOpacity=".01" /></linearGradient></defs>
                  <path className="chart-grid-line" d="M0 16H760M0 54H760M0 92H760M0 130H760M0 168H760" />
                  <polygon points={`0,168 ${trendPoints} 760,168`} fill="url(#area-fill)" />
                  <polyline className="chart-line" points={trendPoints} />
                </svg>
              </div>
              <div className="chart-x-labels">{summary.signInTrend.map((point) => <span key={point.date}>{point.label}</span>)}</div>
            </section>

            <section className="card activity-feed-card">
              <div className="card-header"><div><h2 className="card-title">Recent activity</h2><p className="card-subtitle">Latest events in your organization</p></div><Link className="card-more-link" href="/reports/system-log" aria-label="Open system log"><Icon name="more" size={18} /></Link></div>
              <div className="activity-feed">
                {summary.recentActivity.slice(0, 4).map((event, index) => (
                  <div className="activity-feed-row" key={event._id}>
                    <span className={`feed-avatar feed-avatar-${["sky", "plum", "mint", "sand"][index]}`}>{initials(event.actor)}</span>
                    <div className="feed-copy"><strong>{event.actor} · {friendlyEvent(event.eventType)}</strong><span>{event.description || event.target}</span></div>
                    <time>{timeAgo(event.published)}</time>
                  </div>
                ))}
              </div>
              <div className="feed-footer"><Link className="text-link" href="/reports/system-log">View all activity <Icon name="arrow" size={14} /></Link></div>
            </section>

            <section className="card identity-card">
              <div className="card-header"><div><h2 className="card-title">Identity health</h2><p className="card-subtitle">Coverage across your workforce</p></div><span className="health-status"><span className="status-dot" /> Good</span></div>
              <div className="health-body">
                <div className="health-score"><div className="health-ring"><strong>86</strong><span>/100</span></div><div><strong>Healthy posture</strong><p>Synthetic posture score</p></div></div>
                <div className="health-progress-list">
                  <div className="health-progress-row"><span>MFA enrolled</span><strong>{summary.metrics.mfaEnrollment}%</strong><div className="progress-track"><span style={{ width: `${summary.metrics.mfaEnrollment}%` }} /></div></div>
                  <div className="health-progress-row"><span>Active applications</span><strong>{summary.metrics.totalApplications ? Math.round((summary.metrics.activeApplications / summary.metrics.totalApplications) * 100) : 0}%</strong><div className="progress-track"><span style={{ width: `${summary.metrics.totalApplications ? (summary.metrics.activeApplications / summary.metrics.totalApplications) * 100 : 0}%` }} /></div></div>
                  <div className="health-progress-row"><span>Enabled policies</span><strong>{summary.metrics.enabledPolicies}</strong><div className="progress-track"><span style={{ width: `${Math.min(100, summary.metrics.enabledPolicies * 20)}%` }} /></div></div>
                </div>
              </div>
              <div className="card-bottom-link"><Link className="text-link" href="/security/authenticators">Review security posture <Icon name="arrow" size={14} /></Link></div>
            </section>

            <section className="card quick-actions-card">
              <div className="card-header"><div><h2 className="card-title">Quick actions</h2><p className="card-subtitle">Common administration tasks</p></div></div>
              <div className="quick-action-list">
                <Link href="/directory/people"><span className="quick-action-icon"><Icon name="user" size={17} /></span><span><strong>Add a person</strong><small>Create a user profile</small></span><Icon className="quick-chevron" name="chevron" size={15} /></Link>
                <Link href="/applications"><span className="quick-action-icon"><Icon name="apps" size={17} /></span><span><strong>Integrate an app</strong><small>Connect a catalog app</small></span><Icon className="quick-chevron" name="chevron" size={15} /></Link>
                <Link href="/security/policies"><span className="quick-action-icon"><Icon name="shield" size={17} /></span><span><strong>Review sign-on policy</strong><small>Manage access rules</small></span><Icon className="quick-chevron" name="chevron" size={15} /></Link>
                <Link href="/directory/groups"><span className="quick-action-icon"><Icon name="group" size={17} /></span><span><strong>Manage groups</strong><small>{summary.metrics.groupCount} groups in the directory</small></span><Icon className="quick-chevron" name="chevron" size={15} /></Link>
              </div>
            </section>
          </div>
        </>
      )}
    </>
  );
}
