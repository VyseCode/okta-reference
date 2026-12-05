import Link from "next/link";
import { Icon } from "@/components/icons";
import { DashboardView } from "@/components/dashboard-view";

const metrics = [
  {
    label: "Active users",
    value: "1,284",
    change: "+4.8%",
    note: "vs. last 30 days",
    icon: "users" as const,
    tone: "blue",
  },
  {
    label: "Applications",
    value: "38",
    change: "34 active",
    note: "4 in setup",
    icon: "apps" as const,
    tone: "violet",
  },
  {
    label: "MFA enrollment",
    value: "92.4%",
    change: "+2.1%",
    note: "of active users",
    icon: "shield" as const,
    tone: "green",
  },
  {
    label: "Sign-in events",
    value: "8,642",
    change: "Last 7 days",
    note: "across your org",
    icon: "activity" as const,
    tone: "amber",
  },
];

const events = [
  {
    initials: "JD",
    title: "Jordan Davis signed in to Slack",
    detail: "Successful sign-in · San Francisco, US",
    time: "2 minutes ago",
    tone: "sky",
  },
  {
    initials: "AM",
    title: "Alex Morgan added a user to Finance",
    detail: "Group membership updated",
    time: "18 minutes ago",
    tone: "plum",
  },
  {
    initials: "RK",
    title: "Riley Kim enrolled Okta Verify",
    detail: "Authenticator enrollment · Web",
    time: "42 minutes ago",
    tone: "mint",
  },
  {
    initials: "SC",
    title: "SCIM provisioning completed",
    detail: "2 users pushed to Salesforce",
    time: "1 hour ago",
    tone: "sand",
  },
];

export default function DashboardPage() {
  return <DashboardView />;
  return (
    <>
      <div className="page-header dashboard-heading">
        <div className="page-header-copy">
          <p className="eyebrow">OVERVIEW</p>
          <h1 className="page-title">Welcome back, Alex</h1>
          <p className="page-description">
            Here&apos;s what&apos;s happening across your identity environment.
          </p>
        </div>
        <div className="header-actions">
          <button className="button" type="button">
            <Icon name="clock" size={15} />
            Last 7 days
          </button>
          <button className="button" type="button">
            <Icon name="download" size={15} />
            Export
          </button>
        </div>
      </div>

      <div className="simulation-banner">
        <Icon name="globe" size={15} />
        <span>
          <strong>Demo organization</strong> · Data and actions are simulated locally. No
          authentication or external identity providers are connected.
        </span>
      </div>

      <section className="metric-grid" aria-label="Organization metrics">
        {metrics.map((metric) => (
          <article className="metric-card card" key={metric.label}>
            <div className={`metric-icon metric-icon-${metric.tone}`}>
              <Icon name={metric.icon} size={18} />
            </div>
            <div className="metric-content">
              <p>{metric.label}</p>
              <div className="metric-value-row">
                <strong>{metric.value}</strong>
                <span className={`metric-change metric-change-${metric.tone}`}>
                  {metric.change}
                </span>
              </div>
              <small>{metric.note}</small>
            </div>
            <button className="metric-more" aria-label={`More about ${metric.label}`} type="button">
              <Icon name="more" size={16} />
            </button>
          </article>
        ))}
      </section>

      <div className="dashboard-main-grid">
        <section className="card sign-in-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Sign-in activity</h2>
              <p className="card-subtitle">Authentication events across your organization</p>
            </div>
            <Link className="text-link" href="/reports/system-log">
              View system log <Icon name="arrow" size={14} />
            </Link>
          </div>
          <div className="chart-summary">
            <div>
              <span className="chart-legend-dot" />
              <span>Successful sign-ins</span>
            </div>
            <strong>8,642 <small>events</small></strong>
          </div>
          <div className="chart-wrap" role="img" aria-label="Sign-ins trend over the last seven days">
            <div className="chart-y-labels">
              <span>2.0k</span>
              <span>1.5k</span>
              <span>1.0k</span>
              <span>500</span>
              <span>0</span>
            </div>
            <svg className="activity-chart" viewBox="0 0 760 194" preserveAspectRatio="none">
              <defs>
                <linearGradient id="area-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#2796c5" stopOpacity=".17" />
                  <stop offset="100%" stopColor="#2796c5" stopOpacity=".01" />
                </linearGradient>
              </defs>
              <path className="chart-grid-line" d="M0 16H760M0 54H760M0 92H760M0 130H760M0 168H760" />
              <path
                d="M0 134 C38 126 43 112 78 117 S119 134 153 107 202 86 230 101 270 117 307 84 354 58 385 70 427 106 460 87 508 41 540 54 583 83 614 61 661 34 691 44 728 52 760 26 L760 168H0Z"
                fill="url(#area-fill)"
              />
              <path
                className="chart-line"
                d="M0 134 C38 126 43 112 78 117 S119 134 153 107 202 86 230 101 270 117 307 84 354 58 385 70 427 106 460 87 508 41 540 54 583 83 614 61 661 34 691 44 728 52 760 26"
              />
              <circle cx="760" cy="26" r="4" className="chart-last-point" />
            </svg>
          </div>
          <div className="chart-x-labels">
            <span>Mon, Jun 10</span>
            <span>Tue, Jun 11</span>
            <span>Wed, Jun 12</span>
            <span>Thu, Jun 13</span>
            <span>Fri, Jun 14</span>
            <span>Sat, Jun 15</span>
            <span>Sun, Jun 16</span>
          </div>
        </section>

        <section className="card activity-feed-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent activity</h2>
              <p className="card-subtitle">Latest events in your organization</p>
            </div>
            <Link className="card-more-link" href="/reports/system-log" aria-label="Open system log">
              <Icon name="more" size={18} />
            </Link>
          </div>
          <div className="activity-feed">
            {events.map((event) => (
              <div className="activity-feed-row" key={event.title}>
                <span className={`feed-avatar feed-avatar-${event.tone}`}>{event.initials}</span>
                <div className="feed-copy">
                  <strong>{event.title}</strong>
                  <span>{event.detail}</span>
                </div>
                <time>{event.time}</time>
              </div>
            ))}
          </div>
          <div className="feed-footer">
            <Link className="text-link" href="/reports/system-log">
              View all activity <Icon name="arrow" size={14} />
            </Link>
          </div>
        </section>

        <section className="card identity-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Identity health</h2>
              <p className="card-subtitle">Coverage across your workforce</p>
            </div>
            <span className="health-status"><span className="status-dot" /> Good</span>
          </div>
          <div className="health-body">
            <div className="health-score">
              <div className="health-ring"><strong>86</strong><span>/100</span></div>
              <div>
                <strong>Healthy posture</strong>
                <p>Up 3 points this month</p>
              </div>
            </div>
            <div className="health-progress-list">
              <div className="health-progress-row">
                <span>MFA enrolled</span><strong>92%</strong>
                <div className="progress-track"><span style={{ width: "92%" }} /></div>
              </div>
              <div className="health-progress-row">
                <span>Apps with SSO</span><strong>89%</strong>
                <div className="progress-track"><span style={{ width: "89%" }} /></div>
              </div>
              <div className="health-progress-row">
                <span>Users with recovery</span><strong>77%</strong>
                <div className="progress-track"><span style={{ width: "77%" }} /></div>
              </div>
            </div>
          </div>
          <div className="card-bottom-link">
            <Link className="text-link" href="/security/authenticators">
              Review security posture <Icon name="arrow" size={14} />
            </Link>
          </div>
        </section>

        <section className="card quick-actions-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Quick actions</h2>
              <p className="card-subtitle">Common administration tasks</p>
            </div>
          </div>
          <div className="quick-action-list">
            <Link href="/directory/people">
              <span className="quick-action-icon"><Icon name="user" size={17} /></span>
              <span><strong>Add a person</strong><small>Create a user profile</small></span>
              <Icon className="quick-chevron" name="chevron" size={15} />
            </Link>
            <Link href="/applications">
              <span className="quick-action-icon"><Icon name="apps" size={17} /></span>
              <span><strong>Integrate an app</strong><small>Connect a catalog app</small></span>
              <Icon className="quick-chevron" name="chevron" size={15} />
            </Link>
            <Link href="/security/policies">
              <span className="quick-action-icon"><Icon name="shield" size={17} /></span>
              <span><strong>Review sign-on policy</strong><small>Manage access rules</small></span>
              <Icon className="quick-chevron" name="chevron" size={15} />
            </Link>
            <Link href="/directory/groups">
              <span className="quick-action-icon"><Icon name="group" size={17} /></span>
              <span><strong>Manage groups</strong><small>Organize your users</small></span>
              <Icon className="quick-chevron" name="chevron" size={15} />
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
