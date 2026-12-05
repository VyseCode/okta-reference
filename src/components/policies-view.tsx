"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { ErrorState, InlineNotice, LoadingState, StatusBadge, Toggle } from "@/components/admin-ui";
import { apiRequest, getErrorMessage } from "@/lib/client";

type PolicyRule = {
  id: string;
  name: string;
  summary: string;
  action: "allow" | "deny" | "require_mfa";
  enabled: boolean;
  priority: number;
};

type Policy = {
  _id: string;
  name: string;
  type: "sign_on" | "mfa";
  description: string;
  enabled: boolean;
  priority: number;
  rules: PolicyRule[];
};

type PolicyType = "sign_on" | "mfa";

function actionLabel(action: PolicyRule["action"]) {
  if (action === "require_mfa") return "Require MFA";
  return action === "allow" ? "Allow" : "Deny";
}

function actionTone(action: PolicyRule["action"]) {
  if (action === "require_mfa") return "info" as const;
  return action === "allow" ? "success" as const : "danger" as const;
}

export function PoliciesView() {
  const [type, setType] = useState<PolicyType>("sign_on");
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest<{ items: Policy[]; total: number }>(`/api/policies?type=${type}`);
      setPolicies(result.items);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  async function togglePolicy(policy: Policy) {
    const key = policy._id;
    setBusyKey(key);
    try {
      await apiRequest(`/api/policies/${policy._id}`, {
        method: "PATCH",
        body: JSON.stringify({ enabled: !policy.enabled }),
      });
      setNotice({
        message: `${policy.name} ${policy.enabled ? "disabled" : "enabled"} in this simulation.`,
        tone: "success",
      });
      setRefreshKey((value) => value + 1);
    } catch (toggleError) {
      setNotice({ message: getErrorMessage(toggleError), tone: "error" });
    } finally {
      setBusyKey("");
    }
  }

  async function toggleRule(policy: Policy, rule: PolicyRule) {
    const key = `${policy._id}:${rule.id}`;
    setBusyKey(key);
    try {
      await apiRequest(`/api/policies/${policy._id}/rules/${rule.id}`, {
        method: "PATCH",
        body: JSON.stringify({ enabled: !rule.enabled }),
      });
      setNotice({
        message: `Rule “${rule.name}” ${rule.enabled ? "disabled" : "enabled"}.`,
        tone: "success",
      });
      setRefreshKey((value) => value + 1);
    } catch (toggleError) {
      setNotice({ message: getErrorMessage(toggleError), tone: "error" });
    } finally {
      setBusyKey("");
    }
  }

  const enabledPolicyCount = policies.filter((policy) => policy.enabled).length;
  const enabledRuleCount = policies.reduce(
    (count, policy) => count + policy.rules.filter((rule) => rule.enabled).length,
    0,
  );

  return (
    <>
      <div className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">SECURITY / POLICIES</p>
          <h1 className="page-title">Policies</h1>
          <p className="page-description">
            Set simulated sign-on requirements and authenticator enrollment rules.
          </p>
        </div>
        <div className="header-actions">
          <button className="button" type="button" onClick={() => setRefreshKey((value) => value + 1)}>
            <Icon name="clock" size={14} /> Refresh
          </button>
        </div>
      </div>
      <div className="simulation-banner">
        <Icon name="globe" size={15} />
        <span><strong>Simulation only</strong> · These rules do not evaluate logins, challenge users, or deliver MFA.</span>
      </div>
      {notice && <InlineNotice message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}

      <section className="policy-summary-row" aria-label="Policy summary">
        <div className="policy-summary-card card">
          <span className="policy-summary-icon"><Icon name="shield" size={18} /></span>
          <span><strong>{loading ? "—" : enabledPolicyCount}</strong><small>enabled policies</small></span>
        </div>
        <div className="policy-summary-card card">
          <span className="policy-summary-icon policy-summary-icon-purple"><Icon name="key" size={18} /></span>
          <span><strong>{loading ? "—" : enabledRuleCount}</strong><small>active rules</small></span>
        </div>
        <div className="policy-summary-note">
          <Icon name="lock" size={16} />
          <span><strong>Evaluation is not connected</strong><small>Policy switches update demo configuration only.</small></span>
        </div>
      </section>

      <div className="policy-tabs" role="tablist" aria-label="Policy types">
        <button
          aria-selected={type === "sign_on"}
          className={`policy-tab${type === "sign_on" ? " is-selected" : ""}`}
          onClick={() => setType("sign_on")}
          role="tab"
          type="button"
        >
          <Icon name="shield" size={15} /> Sign-on
        </button>
        <button
          aria-selected={type === "mfa"}
          className={`policy-tab${type === "mfa" ? " is-selected" : ""}`}
          onClick={() => setType("mfa")}
          role="tab"
          type="button"
        >
          <Icon name="key" size={15} /> MFA enrollment
        </button>
        <span className="policy-tabs-context">
          {type === "sign_on" ? "Access requirements for workforce applications" : "Authenticator enrollment requirements"}
        </span>
      </div>

      {loading ? (
        <section className="card"><LoadingState label="Loading policies" /></section>
      ) : error ? (
        <section className="card"><ErrorState message={error} onRetry={() => setRefreshKey((value) => value + 1)} /></section>
      ) : policies.length === 0 ? (
        <section className="card"><div className="empty-state"><strong>No policies found</strong><p>There are no policies in this category.</p></div></section>
      ) : (
        <div className="policy-list">
          {policies.map((policy) => (
            <section className={`policy-card card${policy.enabled ? "" : " policy-card-disabled"}`} key={policy._id}>
              <header className="policy-card-header">
                <span className="policy-priority">#{policy.priority}</span>
                <div className="policy-card-title">
                  <h2>{policy.name}</h2>
                  <p>{policy.description}</p>
                </div>
                <StatusBadge tone={policy.enabled ? "success" : "neutral"}>
                  {policy.enabled ? "Active" : "Inactive"}
                </StatusBadge>
                <div className="policy-enable">
                  <span>{policy.enabled ? "Enabled" : "Disabled"}</span>
                  <Toggle
                    checked={policy.enabled}
                    disabled={busyKey === policy._id}
                    label={`${policy.enabled ? "Disable" : "Enable"} ${policy.name}`}
                    onChange={() => void togglePolicy(policy)}
                  />
                </div>
              </header>
              <div className="policy-rules-heading">
                <span>RULES</span>
                <span>{policy.rules.length} {policy.rules.length === 1 ? "rule" : "rules"}</span>
              </div>
              {policy.rules.map((rule) => (
                <div className={`policy-rule-row${rule.enabled && policy.enabled ? "" : " is-muted"}`} key={rule.id}>
                  <span className="rule-order">{rule.priority}</span>
                  <div className="rule-copy">
                    <strong>{rule.name}</strong>
                    <span>{rule.summary}</span>
                  </div>
                  <StatusBadge tone={actionTone(rule.action)}>{actionLabel(rule.action)}</StatusBadge>
                  <span className="rule-state">{rule.enabled ? "On" : "Off"}</span>
                  <Toggle
                    checked={rule.enabled}
                    disabled={!policy.enabled || busyKey === `${policy._id}:${rule.id}`}
                    label={`${rule.enabled ? "Disable" : "Enable"} ${rule.name}`}
                    onChange={() => void toggleRule(policy, rule)}
                  />
                </div>
              ))}
              <footer className="policy-card-footer">
                <span><Icon name="clock" size={13} /> Updated recently</span>
                <span>Rule changes are recorded in System Log</span>
              </footer>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
