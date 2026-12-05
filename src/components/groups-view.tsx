"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { Dialog, EmptyState, ErrorState, InlineNotice, LoadingState, StatusBadge } from "@/components/admin-ui";
import { apiRequest, getErrorMessage } from "@/lib/client";

type Member = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  status: "active" | "suspended";
};

type Group = {
  _id: string;
  name: string;
  description: string;
  type: "okta" | "app";
  members: Member[];
};

type UserOption = Pick<Member, "_id" | "firstName" | "lastName" | "email" | "status">;
type GroupDraft = { name: string; description: string; type: "okta" | "app" };

const emptyGroup: GroupDraft = { name: "", description: "", type: "okta" };

export function GroupsView() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Group | null>(null);
  const [draft, setDraft] = useState<GroupDraft>(emptyGroup);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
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
    try {
      const params = new URLSearchParams({ q: debouncedSearch, type });
      const [groupResult, userResult] = await Promise.all([
        apiRequest<{ items: Group[]; total: number }>(`/api/groups?${params}`),
        apiRequest<{ items: UserOption[]; total: number }>("/api/users?status=all"),
      ]);
      setGroups(groupResult.items);
      setUsers(userResult.items);
      setSelectedGroup((current) =>
        current ? groupResult.items.find((group) => group._id === current._id) ?? null : null,
      );
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, type]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  function openCreate() {
    setEditing(null);
    setDraft(emptyGroup);
    setDialogOpen(true);
  }

  function openEdit(group: Group) {
    setEditing(group);
    setDraft({ name: group.name, description: group.description, type: group.type });
    setDialogOpen(true);
  }

  async function saveGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await apiRequest(editing ? `/api/groups/${editing._id}` : "/api/groups", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(draft),
      });
      setDialogOpen(false);
      setNotice({ message: editing ? "Group updated." : "Group created in the local directory.", tone: "success" });
      setRefreshKey((key) => key + 1);
    } catch (saveError) {
      setNotice({ message: getErrorMessage(saveError), tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  function openManage(group: Group) {
    setSelectedGroup(group);
    setSelectedUserId("");
    setManageOpen(true);
  }

  async function changeMembership(userId: string, operation: "add" | "remove") {
    if (!selectedGroup) return;
    setBusy(true);
    try {
      await apiRequest(`/api/groups/${selectedGroup._id}/members`, {
        method: operation === "add" ? "POST" : "DELETE",
        body: JSON.stringify({ userId }),
      });
      setNotice({
        message: operation === "add" ? "User added to group." : "User removed from group.",
        tone: "success",
      });
      setRefreshKey((key) => key + 1);
    } catch (actionError) {
      setNotice({ message: getErrorMessage(actionError), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function removeGroup(group: Group) {
    if (!window.confirm(`Delete the ${group.name} group and its membership list?`)) return;
    setBusy(true);
    try {
      await apiRequest(`/api/groups/${group._id}`, { method: "DELETE" });
      setNotice({ message: `${group.name} deleted.`, tone: "success" });
      if (selectedGroup?._id === group._id) setManageOpen(false);
      setRefreshKey((key) => key + 1);
    } catch (actionError) {
      setNotice({ message: getErrorMessage(actionError), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  const availableUsers = useMemo(() => {
    if (!selectedGroup) return [];
    const memberIds = new Set(selectedGroup.members.map((member) => member._id));
    return users.filter((user) => !memberIds.has(user._id));
  }, [selectedGroup, users]);

  const memberCount = groups.reduce((total, group) => total + group.members.length, 0);

  return (
    <>
      <div className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">ADMIN / DIRECTORY</p>
          <h1 className="page-title">Groups</h1>
          <p className="page-description">
            Organize people into teams and manage group membership for local app assignments.
          </p>
        </div>
        <div className="header-actions">
          <button className="button" type="button" onClick={() => setRefreshKey((key) => key + 1)}>
            <Icon name="clock" size={14} /> Refresh
          </button>
          <button className="button button-primary" type="button" onClick={openCreate}>
            <Icon name="plus" size={15} /> Add group
          </button>
        </div>
      </div>
      <div className="simulation-banner">
        <Icon name="globe" size={15} />
        <span><strong>Local group simulation</strong> · Membership changes are stored only in this demo database.</span>
      </div>
      {notice && <InlineNotice message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}

      <section className="group-summary-row" aria-label="Group overview">
        <div className="group-summary-card card">
          <span className="group-summary-icon"><Icon name="group" size={19} /></span>
          <span><strong>{loading ? "—" : groups.length}</strong><small>groups in view</small></span>
        </div>
        <div className="group-summary-card card">
          <span className="group-summary-icon summary-icon-purple"><Icon name="users" size={19} /></span>
          <span><strong>{loading ? "—" : memberCount}</strong><small>group memberships</small></span>
        </div>
        <div className="group-summary-copy">
          <strong>Group-based access</strong>
          <span>Use groups to represent teams and organize demo app assignments.</span>
        </div>
      </section>

      <section className="card data-card">
        <div className="table-section-heading">
          <div><h2 className="card-title">Directory groups</h2><p className="card-subtitle">Okta groups and app-linked groups</p></div>
          <span className="result-count">{groups.length} groups</span>
        </div>
        <div className="table-toolbar">
          <label className="table-search">
            <Icon name="search" size={15} />
            <input aria-label="Search groups" onChange={(event) => setSearch(event.target.value)} placeholder="Search groups" value={search} />
          </label>
          <label className="toolbar-select">
            <span className="sr-only">Group type</span>
            <select aria-label="Filter by group type" onChange={(event) => setType(event.target.value)} value={type}>
              <option value="all">All group types</option>
              <option value="okta">Okta groups</option>
              <option value="app">App groups</option>
            </select>
          </label>
        </div>
        {loading ? (
          <LoadingState label="Loading groups" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => setRefreshKey((key) => key + 1)} />
        ) : groups.length === 0 ? (
          <EmptyState
            title="No groups found"
            detail={search || type !== "all" ? "Try a different search or group type." : "Create a group to organize people in your directory."}
            action={search || type !== "all" ? undefined : <button className="button button-primary button-small" type="button" onClick={openCreate}>Add group</button>}
          />
        ) : (
          <div className="table-scroll">
            <table className="data-table group-table">
              <thead>
                <tr><th>Group</th><th>Type</th><th>Members</th><th>Created by</th><th><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody>
                {groups.map((group) => (
                  <tr key={group._id}>
                    <td>
                      <div className="entity-cell">
                        <span className={`group-mark group-mark-${group.type}`}><Icon name="group" size={16} /></span>
                        <span className="entity-copy"><strong>{group.name}</strong><small>{group.description || "No description"}</small></span>
                      </div>
                    </td>
                    <td><StatusBadge tone={group.type === "okta" ? "info" : "neutral"}>{group.type === "okta" ? "Okta group" : "App group"}</StatusBadge></td>
                    <td>
                      <div className="member-stack">
                        <span className="member-count">{group.members.length}</span>
                        <div className="stack-avatars">
                          {group.members.slice(0, 3).map((member, index) => (
                            <span className={`stack-avatar stack-avatar-${index}`} key={member._id} title={`${member.firstName} ${member.lastName}`}>
                              {member.firstName[0]}{member.lastName[0]}
                            </span>
                          ))}
                          {group.members.length > 3 && <span className="stack-overflow">+{group.members.length - 3}</span>}
                        </div>
                      </div>
                    </td>
                    <td><span className="owner-copy"><span className="owner-avatar">AM</span> Alex Morgan</span></td>
                    <td>
                      <div className="row-actions">
                        <button className="button button-small" type="button" onClick={() => openManage(group)}>Manage members</button>
                        <button className="button button-small" type="button" onClick={() => openEdit(group)}>Edit</button>
                        <button className="row-icon-button" aria-label={`Delete ${group.name}`} disabled={busy} onClick={() => void removeGroup(group)} type="button"><Icon name="more" size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !error && groups.length > 0 && <div className="table-footer"><span>Showing {groups.length} groups</span><span>Membership changes are audited</span></div>}
      </section>

      {dialogOpen && (
        <Dialog
          title={editing ? "Edit group" : "Create group"}
          description="Manage a synthetic directory group. No external directory is connected."
          onClose={() => setDialogOpen(false)}
        >
          <form id="group-form" className="admin-form" onSubmit={saveGroup}>
            <label className="form-field"><span>Group name <b>*</b></span><input autoFocus maxLength={80} required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
            <label className="form-field"><span>Description</span><textarea maxLength={220} rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
            <label className="form-field"><span>Group type</span><select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value as GroupDraft["type"] })}><option value="okta">Okta group</option><option value="app">App group</option></select></label>
          </form>
          <div className="dialog-disclaimer"><Icon name="shield" size={14} /> Memberships are local records, not provisioning requests.</div>
          <div className="dialog-footer">
            <button className="button" onClick={() => setDialogOpen(false)} type="button">Cancel</button>
            <button className="button button-primary" disabled={saving} form="group-form" type="submit">{saving ? "Saving…" : editing ? "Save changes" : "Create group"}</button>
          </div>
        </Dialog>
      )}

      {manageOpen && selectedGroup && (
        <Dialog
          title="Manage group members"
          description={`${selectedGroup.name} · ${selectedGroup.members.length} current members`}
          onClose={() => setManageOpen(false)}
          width="wide"
        >
          <div className="member-add-row">
            <label className="form-field">
              <span>Add a person</span>
              <select value={selectedUserId} onChange={(event) => setSelectedUserId(event.target.value)}>
                <option value="">Select a person…</option>
                {availableUsers.map((user) => <option value={user._id} key={user._id}>{user.firstName} {user.lastName} · {user.email}</option>)}
              </select>
            </label>
            <button className="button button-primary" disabled={!selectedUserId || busy} onClick={() => void changeMembership(selectedUserId, "add")} type="button">
              <Icon name="plus" size={14} /> Add member
            </button>
          </div>
          <div className="member-list-heading"><strong>Current members</strong><span>{selectedGroup.members.length}</span></div>
          {selectedGroup.members.length ? (
            <div className="member-list">
              {selectedGroup.members.map((member) => (
                <div className="member-list-row" key={member._id}>
                  <span className="person-avatar person-avatar-blue">{member.firstName[0]}{member.lastName[0]}</span>
                  <span className="entity-copy"><strong>{member.firstName} {member.lastName}</strong><small>{member.email}</small></span>
                  <span className="member-department">{member.department || "—"}</span>
                  <button className="button button-small button-quiet" disabled={busy} onClick={() => void changeMembership(member._id, "remove")} type="button">Remove</button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No members yet" detail="Add people from the local directory to this group." />
          )}
          <div className="dialog-footer">
            <button className="button button-primary" onClick={() => setManageOpen(false)} type="button">Done</button>
          </div>
        </Dialog>
      )}
    </>
  );
}
