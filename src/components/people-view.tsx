"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { Dialog, EmptyState, ErrorState, InlineNotice, LoadingState, StatusBadge } from "@/components/admin-ui";
import { apiRequest, getErrorMessage } from "@/lib/client";

type Person = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  title: string;
  status: "active" | "suspended";
  source: string;
  lastLoginAt: string | null;
};

type PersonDraft = Pick<Person, "firstName" | "lastName" | "email" | "department" | "title" | "status">;

const emptyPerson: PersonDraft = {
  firstName: "",
  lastName: "",
  email: "",
  department: "",
  title: "",
  status: "active",
};

const avatarTones = ["blue", "mauve", "sage", "ochre", "rose", "slate"];

function initials(person: Pick<Person, "firstName" | "lastName">) {
  return `${person.firstName[0] ?? ""}${person.lastName[0] ?? ""}`.toUpperCase();
}

function lastSeen(value: string | null) {
  if (!value) return "Never";
  const age = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(age / 60_000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

export function PeopleView() {
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Person | null>(null);
  const [draft, setDraft] = useState<PersonDraft>(emptyPerson);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 220);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ q: debouncedSearch, status });
      const result = await apiRequest<{ items: Person[]; total: number }>(`/api/users?${params}`);
      setPeople(result.items);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  function openCreate() {
    setEditing(null);
    setDraft(emptyPerson);
    setDialogOpen(true);
  }

  function openEdit(person: Person) {
    setEditing(person);
    setDraft({
      firstName: person.firstName,
      lastName: person.lastName,
      email: person.email,
      department: person.department,
      title: person.title,
      status: person.status,
    });
    setDialogOpen(true);
  }

  async function savePerson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await apiRequest(editing ? `/api/users/${editing._id}` : "/api/users", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(draft),
      });
      setDialogOpen(false);
      setNotice({
        message: editing ? "User profile updated." : "User created in the local directory.",
        tone: "success",
      });
      setRefreshKey((key) => key + 1);
    } catch (saveError) {
      setNotice({ message: getErrorMessage(saveError), tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(person: Person) {
    setBusyId(person._id);
    const nextStatus = person.status === "active" ? "suspended" : "active";
    try {
      await apiRequest(`/api/users/${person._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setNotice({
        message: `${person.firstName} ${person.lastName} ${nextStatus === "active" ? "activated" : "suspended"} in this simulation.`,
        tone: "success",
      });
      setRefreshKey((key) => key + 1);
    } catch (actionError) {
      setNotice({ message: getErrorMessage(actionError), tone: "error" });
    } finally {
      setBusyId("");
    }
  }

  async function deletePerson(person: Person) {
    if (!window.confirm(`Permanently remove ${person.firstName} ${person.lastName} from the local directory?`)) return;
    setBusyId(person._id);
    try {
      await apiRequest(`/api/users/${person._id}`, { method: "DELETE" });
      setNotice({ message: `${person.firstName} ${person.lastName} removed from the directory.`, tone: "success" });
      setRefreshKey((key) => key + 1);
    } catch (actionError) {
      setNotice({ message: getErrorMessage(actionError), tone: "error" });
    } finally {
      setBusyId("");
    }
  }

  const activeCount = people.filter((person) => person.status === "active").length;

  return (
    <>
      <div className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">ADMIN / DIRECTORY</p>
          <h1 className="page-title">People</h1>
          <p className="page-description">
            Manage workforce identities, profile information, and account status.
          </p>
        </div>
        <div className="header-actions">
          <button className="button" type="button" onClick={() => setRefreshKey((key) => key + 1)}>
            <Icon name="clock" size={14} /> Refresh
          </button>
          <button className="button button-primary" type="button" onClick={openCreate}>
            <Icon name="plus" size={15} /> Add person
          </button>
        </div>
      </div>
      <div className="simulation-banner">
        <Icon name="globe" size={15} />
        <span>
          <strong>Local directory simulation</strong> · These synthetic profiles have no credentials,
          login sessions, or email delivery.
        </span>
      </div>
      {notice && <InlineNotice message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}

      <div className="people-overview card">
        <div className="people-overview-icon"><Icon name="users" size={20} /></div>
        <div className="people-overview-copy">
          <strong>Directory</strong>
          <span>Users managed in this local Okta-style org</span>
        </div>
        <div className="people-overview-stat"><strong>{loading ? "—" : people.length}</strong><span>people shown</span></div>
        <div className="people-overview-stat"><strong>{loading ? "—" : activeCount}</strong><span>active</span></div>
        <div className="people-overview-stat"><strong>Okta</strong><span>primary source</span></div>
      </div>

      <section className="card data-card">
        <div className="table-section-heading">
          <div>
            <h2 className="card-title">All people</h2>
            <p className="card-subtitle">A directory of user profiles in Acme Workforce</p>
          </div>
          <span className="result-count">{people.length} results</span>
        </div>
        <div className="table-toolbar">
          <label className="table-search">
            <Icon name="search" size={15} />
            <input
              aria-label="Search people"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email, department"
              value={search}
            />
          </label>
          <div className="toolbar-filters">
            <label>
              <span className="sr-only">User status</span>
              <select aria-label="Filter by user status" onChange={(event) => setStatus(event.target.value)} value={status}>
                <option value="all">All people</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
            </label>
          </div>
        </div>
        {loading ? (
          <LoadingState label="Loading people" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => setRefreshKey((key) => key + 1)} />
        ) : people.length === 0 ? (
          <EmptyState
            title="No people found"
            detail={search || status !== "all"
              ? "Try a different search term or status filter."
              : "Add a user to begin building your local directory."}
            action={search || status !== "all"
              ? undefined
              : <button className="button button-primary button-small" type="button" onClick={openCreate}>Add person</button>}
          />
        ) : (
          <div className="table-scroll">
            <table className="data-table people-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Source</th>
                  <th>Last sign-in</th>
                  <th>Status</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {people.map((person, index) => (
                  <tr key={person._id}>
                    <td>
                      <div className="entity-cell">
                        <span className={`person-avatar person-avatar-${avatarTones[index % avatarTones.length]}`}>
                          {initials(person)}
                        </span>
                        <span className="entity-copy">
                          <strong>{person.firstName} {person.lastName}</strong>
                          <small>{person.email}</small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="department-copy"><strong>{person.department || "—"}</strong><small>{person.title || "No title"}</small></span>
                    </td>
                    <td><span className="source-label"><span className="source-mark">O</span>{person.source}</span></td>
                    <td className="last-seen-cell">{lastSeen(person.lastLoginAt)}</td>
                    <td>
                      <StatusBadge tone={person.status === "active" ? "success" : "warning"}>
                        <span className="badge-dot" />{person.status === "active" ? "Active" : "Suspended"}
                      </StatusBadge>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="button button-small" type="button" onClick={() => openEdit(person)}>Edit</button>
                        <button
                          className="button button-small"
                          disabled={busyId === person._id}
                          onClick={() => void toggleStatus(person)}
                          type="button"
                        >
                          {person.status === "active" ? "Suspend" : "Activate"}
                        </button>
                        <button
                          className="row-icon-button"
                          aria-label={`Delete ${person.firstName} ${person.lastName}`}
                          disabled={busyId === person._id}
                          onClick={() => void deletePerson(person)}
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
        {!loading && !error && people.length > 0 && (
          <div className="table-footer"><span>Showing {people.length} people</span><span>Directory synced just now</span></div>
        )}
      </section>

      {dialogOpen && (
        <Dialog
          title={editing ? "Edit person" : "Add person"}
          description="Create or update a synthetic profile in the local directory."
          onClose={() => setDialogOpen(false)}
        >
          <form id="person-form" className="admin-form" onSubmit={savePerson}>
            <div className="form-field-row">
              <label className="form-field">
                <span>First name <b>*</b></span>
                <input autoFocus maxLength={60} required value={draft.firstName} onChange={(event) => setDraft({ ...draft, firstName: event.target.value })} />
              </label>
              <label className="form-field">
                <span>Last name <b>*</b></span>
                <input maxLength={60} required value={draft.lastName} onChange={(event) => setDraft({ ...draft, lastName: event.target.value })} />
              </label>
            </div>
            <label className="form-field">
              <span>Email address <b>*</b></span>
              <input autoComplete="off" maxLength={180} required type="email" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} />
              <small>Demo data only. No welcome or verification email will be sent.</small>
            </label>
            <div className="form-field-row">
              <label className="form-field">
                <span>Department</span>
                <input maxLength={80} value={draft.department} onChange={(event) => setDraft({ ...draft, department: event.target.value })} />
              </label>
              <label className="form-field">
                <span>Title</span>
                <input maxLength={100} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
              </label>
            </div>
            {editing && (
              <label className="form-field">
                <span>Account status</span>
                <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as PersonDraft["status"] })}>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </label>
            )}
          </form>
          <div className="dialog-disclaimer"><Icon name="lock" size={14} /> User actions change local demo data only.</div>
          <div className="dialog-footer">
            <button className="button" onClick={() => setDialogOpen(false)} type="button">Cancel</button>
            <button className="button button-primary" disabled={saving} form="person-form" type="submit">
              {saving ? "Saving…" : editing ? "Save changes" : "Create user"}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
