"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { Dialog, EmptyState, ErrorState, InlineNotice, LoadingState, StatusBadge } from "@/components/admin-ui";
import { apiRequest, getErrorMessage } from "@/lib/client";

type Application = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  signOnMethod: string;
  status: "active" | "inactive";
  assignmentCount: number;
};

type ApplicationDraft = {
  name: string;
  description: string;
  category: string;
  signOnMethod: string;
  status: "active" | "inactive";
};

const blankDraft: ApplicationDraft = {
  name: "",
  description: "",
  category: "Productivity",
  signOnMethod: "SAML 2.0",
  status: "active",
};

const categories = [
  "Collaboration",
  "Productivity",
  "Engineering",
  "Finance",
  "Sales",
  "HR",
  "Infrastructure",
];
const logoTones = ["cyan", "plum", "navy", "coral", "green", "gold"];

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function ApplicationsView() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Application | null>(null);
  const [draft, setDraft] = useState<ApplicationDraft>(blankDraft);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState("");
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 220);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ q: debouncedSearch, category, status });
    try {
      const result = await apiRequest<{ items: Application[]; total: number }>(
        `/api/applications?${params.toString()}`,
      );
      setApplications(result.items);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [category, debouncedSearch, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  const activeCount = useMemo(
    () => applications.filter((application) => application.status === "active").length,
    [applications],
  );

  function openCreate() {
    setEditing(null);
    setDraft(blankDraft);
    setDialogOpen(true);
  }

  function openEdit(application: Application) {
    setEditing(application);
    setDraft({
      name: application.name,
      description: application.description,
      category: application.category,
      signOnMethod: application.signOnMethod,
      status: application.status,
    });
    setDialogOpen(true);
  }

  async function saveApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await apiRequest(
        editing ? `/api/applications/${editing._id}` : "/api/applications",
        {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify(draft),
        },
      );
      setDialogOpen(false);
      setNotice({
        message: editing ? "Application integration updated." : "Application integration added.",
        tone: "success",
      });
      setRefreshKey((key) => key + 1);
    } catch (saveError) {
      setNotice({ message: getErrorMessage(saveError), tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function toggleApplication(application: Application) {
    setActionId(application._id);
    try {
      await apiRequest(`/api/applications/${application._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: application.status === "active" ? "inactive" : "active" }),
      });
      setNotice({
        message: `${application.name} ${application.status === "active" ? "disabled" : "enabled"} in this simulation.`,
        tone: "success",
      });
      setRefreshKey((key) => key + 1);
    } catch (actionError) {
      setNotice({ message: getErrorMessage(actionError), tone: "error" });
    } finally {
      setActionId("");
    }
  }

  async function removeApplication(application: Application) {
    if (!window.confirm(`Remove ${application.name} from the local application catalog?`)) return;
    setActionId(application._id);
    try {
      await apiRequest(`/api/applications/${application._id}`, { method: "DELETE" });
      setNotice({ message: `${application.name} removed from the catalog.`, tone: "success" });
      setRefreshKey((key) => key + 1);
    } catch (actionError) {
      setNotice({ message: getErrorMessage(actionError), tone: "error" });
    } finally {
      setActionId("");
    }
  }

  return (
    <>
      <div className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">ADMIN / APPLICATIONS</p>
          <h1 className="page-title">Applications</h1>
          <p className="page-description">
            Manage the application catalog and simulated single sign-on integrations.
          </p>
        </div>
        <div className="header-actions">
          <button className="button" type="button" onClick={() => setRefreshKey((key) => key + 1)}>
            <Icon name="clock" size={14} /> Refresh
          </button>
          <button className="button button-primary" type="button" onClick={openCreate}>
            <Icon name="plus" size={15} /> Add application
          </button>
        </div>
      </div>

      <div className="simulation-banner">
        <Icon name="globe" size={15} />
        <span>
          <strong>Local simulation</strong> · Integrations and SSO methods are catalog examples only.
          No external identity provider or application is contacted.
        </span>
      </div>

      {notice && (
        <InlineNotice
          message={notice.message}
          tone={notice.tone}
          onDismiss={() => setNotice(null)}
        />
      )}

      <section className="apps-summary-grid" aria-label="Application summary">
        <div className="apps-summary-card card">
          <span className="apps-summary-label">Total applications</span>
          <strong>{loading ? "—" : applications.length}</strong>
          <small>in the current view</small>
        </div>
        <div className="apps-summary-card card">
          <span className="apps-summary-label">Active integrations</span>
          <strong>{loading ? "—" : activeCount}</strong>
          <small>enabled in this simulation</small>
        </div>
        <div className="apps-summary-card card">
          <span className="apps-summary-label">SSO protocols</span>
          <strong>3</strong>
          <small>SAML 2.0 · OIDC · Bookmark</small>
        </div>
        <div className="apps-summary-card apps-summary-catalog">
          <div className="catalog-orbit"><Icon name="apps" size={20} /></div>
          <div><strong>App catalog</strong><small>Explore integrations for your org</small></div>
          <span className="catalog-label">LOCAL</span>
        </div>
      </section>

      <section className="card data-card">
        <div className="table-section-heading">
          <div>
            <h2 className="card-title">Application integrations</h2>
            <p className="card-subtitle">A curated catalog of apps available to your workforce</p>
          </div>
          <span className="result-count">{applications.length} shown</span>
        </div>
        <div className="table-toolbar">
          <label className="table-search">
            <Icon name="search" size={15} />
            <input
              aria-label="Search applications"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search applications"
              value={search}
            />
          </label>
          <div className="toolbar-filters">
            <label>
              <span className="sr-only">Category</span>
              <select aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="all">All categories</option>
                {categories.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Status</span>
              <select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
        </div>

        {loading ? (
          <LoadingState label="Loading applications" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => setRefreshKey((key) => key + 1)} />
        ) : applications.length === 0 ? (
          <EmptyState
            title="No applications found"
            detail={search || category !== "all" || status !== "all"
              ? "Try changing the search or filters."
              : "Add an application integration to start building your local catalog."}
            action={search || category !== "all" || status !== "all"
              ? undefined
              : <button className="button button-primary button-small" type="button" onClick={openCreate}>Add application</button>}
          />
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Application</th>
                  <th>Category</th>
                  <th>Assignments</th>
                  <th>Sign-on method</th>
                  <th>Status</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application, index) => (
                  <tr key={application._id}>
                    <td>
                      <div className="entity-cell">
                        <span className={`app-logo app-logo-${logoTones[index % logoTones.length]}`}>
                          {initials(application.name)}
                        </span>
                        <span className="entity-copy">
                          <strong>{application.name}</strong>
                          <small>{application.description || application.slug}</small>
                        </span>
                      </div>
                    </td>
                    <td><span className="category-label">{application.category}</span></td>
                    <td>{application.assignmentCount.toLocaleString()}</td>
                    <td><span className="protocol-label">{application.signOnMethod}</span></td>
                    <td>
                      <StatusBadge tone={application.status === "active" ? "success" : "neutral"}>
                        <span className="badge-dot" />{application.status === "active" ? "Active" : "Inactive"}
                      </StatusBadge>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="button button-small" type="button" onClick={() => openEdit(application)}>Edit</button>
                        <button
                          className="button button-small"
                          disabled={actionId === application._id}
                          onClick={() => void toggleApplication(application)}
                          type="button"
                        >
                          {application.status === "active" ? "Disable" : "Enable"}
                        </button>
                        <button
                          className="row-icon-button"
                          aria-label={`Remove ${application.name}`}
                          disabled={actionId === application._id}
                          onClick={() => void removeApplication(application)}
                          type="button"
                        >
                          <Icon name="more" size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !error && applications.length > 0 && (
          <div className="table-footer">
            <span>Showing {applications.length} applications</span>
            <span>Updated just now</span>
          </div>
        )}
      </section>

      {dialogOpen && (
        <Dialog
          title={editing ? "Edit application" : "Add application"}
          description="Manage a local application catalog record. This does not connect to an external service."
          onClose={() => setDialogOpen(false)}
        >
          <form id="application-form" className="admin-form" onSubmit={saveApplication}>
            <label className="form-field">
              <span>Application name <b>*</b></span>
              <input
                autoFocus
                maxLength={80}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                placeholder="e.g. Linear"
                required
                value={draft.name}
              />
            </label>
            <label className="form-field">
              <span>Description</span>
              <textarea
                maxLength={220}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                placeholder="What is this application used for?"
                rows={3}
                value={draft.description}
              />
            </label>
            <div className="form-field-row">
              <label className="form-field">
                <span>Category</span>
                <select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>
                  {categories.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label className="form-field">
                <span>Sign-on method</span>
                <select value={draft.signOnMethod} onChange={(event) => setDraft({ ...draft, signOnMethod: event.target.value })}>
                  <option>SAML 2.0</option>
                  <option>OIDC</option>
                  <option>Bookmark</option>
                </select>
              </label>
            </div>
            <label className="form-field">
              <span>Catalog status</span>
              <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as ApplicationDraft["status"] })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </form>
          <div className="dialog-disclaimer">
            <Icon name="shield" size={14} /> No credentials or external SSO settings are stored.
          </div>
          <div className="dialog-footer">
            <button className="button" onClick={() => setDialogOpen(false)} type="button">Cancel</button>
            <button className="button button-primary" disabled={saving} form="application-form" type="submit">
              {saving ? "Saving…" : editing ? "Save changes" : "Add application"}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
