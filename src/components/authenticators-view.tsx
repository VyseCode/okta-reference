import Link from "next/link";
import { Icon } from "@/components/icons";
import { StatusBadge } from "@/components/admin-ui";

const authenticators = [
  {
    name: "Okta Verify",
    detail: "Push notification, TOTP, and FastPass",
    state: "active",
    availability: "Allowed",
    icon: "shield" as const,
    tone: "blue",
    note: "Recommended",
  },
  {
    name: "Security key or biometric authenticator",
    detail: "WebAuthn / FIDO2 security keys and platform biometrics",
    state: "active",
    availability: "Allowed",
    icon: "key" as const,
    tone: "green",
    note: "Phishing resistant",
  },
  {
    name: "Google Authenticator",
    detail: "Time-based one-time password (TOTP)",
    state: "active",
    availability: "Allowed",
    icon: "clock" as const,
    tone: "gold",
    note: "Third-party TOTP",
  },
  {
    name: "Email",
    detail: "Email one-time passcode",
    state: "limited",
    availability: "Disabled",
    icon: "activity" as const,
    tone: "slate",
    note: "Not configured",
  },
  {
    name: "SMS",
    detail: "Text message one-time passcode",
    state: "limited",
    availability: "Disabled",
    icon: "user" as const,
    tone: "slate",
    note: "Not configured",
  },
];

export function AuthenticatorsView() {
  const allowed = authenticators.filter((item) => item.state === "active").length;
  return (
    <>
      <div className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">SECURITY / AUTHENTICATORS</p>
          <h1 className="page-title">Authenticators</h1>
          <p className="page-description">
            Review the factors that appear in your simulated sign-in and enrollment policies.
          </p>
        </div>
        <div className="header-actions">
          <Link className="button button-primary" href="/security/policies">
            <Icon name="shield" size={15} /> Manage policies
          </Link>
        </div>
      </div>
      <div className="simulation-banner">
        <Icon name="globe" size={15} />
        <span>
          <strong>No factors are delivered or verified</strong> · These controls are a catalog preview only.
          No MFA enrollment, push, SMS, or email is performed.
        </span>
      </div>

      <section className="authenticator-overview">
        <div className="authenticator-overview-main card">
          <div className="auth-overview-icon"><Icon name="key" size={20} /></div>
          <div>
            <p className="eyebrow">WORKFORCE MFA</p>
            <h2>Authenticator methods</h2>
            <p>Choose factors for the policy simulation and review their status.</p>
          </div>
          <div className="authenticator-overview-count">
            <strong>{allowed}</strong><span>allowed methods</span>
          </div>
        </div>
        <div className="authenticator-callout card">
          <span className="callout-check"><Icon name="check" size={16} /></span>
          <div><strong>Phishing-resistant factors</strong><small>Security keys and platform biometrics are represented in this demo.</small></div>
          <StatusBadge tone="info">FIDO2</StatusBadge>
        </div>
      </section>

      <section className="card authenticator-list-card">
        <div className="table-section-heading">
          <div><h2 className="card-title">Authenticator types</h2><p className="card-subtitle">Availability shown for this local preview</p></div>
          <span className="result-count">{authenticators.length} methods</span>
        </div>
        <div className="authenticator-list">
          {authenticators.map((authenticator) => (
            <div className="authenticator-row" key={authenticator.name}>
              <span className={`authenticator-icon authenticator-icon-${authenticator.tone}`}>
                <Icon name={authenticator.icon} size={19} />
              </span>
              <div className="authenticator-copy">
                <div className="authenticator-name">
                  <strong>{authenticator.name}</strong>
                  {authenticator.note !== "Not configured" && <span>{authenticator.note}</span>}
                </div>
                <small>{authenticator.detail}</small>
              </div>
              <StatusBadge tone={authenticator.state === "active" ? "success" : "neutral"}>
                <span className="badge-dot" />{authenticator.availability}
              </StatusBadge>
              <span className="authenticator-local">Local simulation</span>
            </div>
          ))}
        </div>
        <div className="authenticator-footer">
          <Icon name="help" size={15} />
          <span>Factor availability does not imply real identity verification or enrollment. Configure simulated requirements in</span>
          <Link className="text-link" href="/security/policies">Policies <Icon name="arrow" size={13} /></Link>
        </div>
      </section>

      <section className="authenticator-note">
        <Icon name="lock" size={15} />
        <p><strong>Security note</strong> — No secret, seed, recovery code, phone number, or authenticator credential is stored by this reference app.</p>
      </section>
    </>
  );
}
