"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Copy, Crown, Link2, Mail, Search, UserMinus, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import AppShell from "@/components/AppShell";
import Avatar from "@/components/Avatar";
import PanelMenu, { type PanelMenuItem } from "@/components/PanelMenu";
import { api, getWorkspaceId } from "@/lib/api";
import type { Workspace } from "@/lib/types";
import { ROLE_LABEL, WORKLOAD_LABEL, workloadState, type WorkloadState } from "@/lib/ui";
import { useWorkspaceRefresh } from "@/lib/useWorkspaceRefresh";

type Member = { id: string; display_name: string; email: string; job_title: string; role: string; joined_at?: string };
type Load = { id: string; open_count: number; overdue_count: number; done_week: number };
type Row = Member & { open_count: number; overdue_count: number; done_week: number; state: WorkloadState };

const PILL: Record<WorkloadState, string> = {
  overloaded: "pill-danger",
  pressure: "pill-warning",
  balanced: "pill-info",
  on_track: "pill-success",
  available: "pill-muted",
};

export default function TeamPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="panel"><div className="skeleton" style={{ height: 320 }} /></div>}>
        <TeamView />
      </Suspense>
    </AppShell>
  );
}

function TeamView() {
  const router = useRouter();
  const params = useSearchParams();
  const highlight = params.get("member");
  const [rows, setRows] = useState<Row[]>([]);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [me, setMe] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [inviteOpen, setInviteOpen] = useState(params.get("invite") === "1");
  const highlightRef = useRef<HTMLTableRowElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const wid = getWorkspaceId();
      const workspaces = await api<Workspace[]>("/api/workspaces");
      const ws = workspaces.find((w) => w.id === wid) ?? workspaces[0];
      if (!ws) throw new Error("Create or join a workspace to manage its team.");
      setWorkspace(ws);
      setMe(localStorage.getItem("uid") ?? "");
      const [members, dashboard] = await Promise.all([
        api<Member[]>(`/api/workspaces/${ws.id}/members`),
        api<{ workload: Load[] }>(`/api/workspaces/${ws.id}/dashboard`),
      ]);
      const loads = new Map(dashboard.workload.map((l) => [l.id, l]));
      setRows(
        members.map((m) => {
          const l = loads.get(m.id) ?? { open_count: 0, overdue_count: 0, done_week: 0 };
          return { ...m, open_count: l.open_count, overdue_count: l.overdue_count, done_week: l.done_week, state: workloadState(l.open_count, l.overdue_count) };
        }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);
  useWorkspaceRefresh(useCallback(() => void load(), [load]));
  useEffect(() => {
    if (highlight && !loading) highlightRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlight, loading]);

  const canManage = workspace?.role === "owner" || workspace?.role === "admin";
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (roleFilter === "all" || r.role === roleFilter) &&
        (!q || r.display_name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q) || r.job_title.toLowerCase().includes(q)),
    );
  }, [rows, query, roleFilter]);

  const counts = {
    members: rows.length,
    admins: rows.filter((r) => r.role === "owner" || r.role === "admin").length,
    attention: rows.filter((r) => r.state === "overloaded" || r.state === "pressure").length,
    available: rows.filter((r) => r.state === "available").length,
  };

  async function changeRole(row: Row, role: "admin" | "member") {
    if (!workspace) return;
    try {
      await api(`/api/workspaces/${workspace.id}/members`, { method: "POST", body: JSON.stringify({ email: row.email, role }) });
      setRows((items) => items.map((r) => (r.id === row.id ? { ...r, role } : r)));
      toast.success(`${row.display_name} is now ${role === "admin" ? "an admin" : "a member"}`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function makeOwner(row: Row) {
    if (!workspace) return;
    const ok = window.confirm(
      `Make ${row.display_name} the owner of ${workspace.name}? You’ll stay on as an admin. Only the new owner can hand it back.`,
    );
    if (!ok) return;
    try {
      await api(`/api/workspaces/${workspace.id}/transfer`, { method: "POST", body: JSON.stringify({ user_id: row.id }) });
      toast.success(`${row.display_name} now owns ${workspace.name}`);
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function remove(row: Row) {
    if (!workspace) return;
    const self = row.id === me;
    if (!window.confirm(self ? `Leave ${workspace.name}?` : `Remove ${row.display_name} from ${workspace.name}?`)) return;
    try {
      await api(`/api/workspaces/${workspace.id}/members/${row.id}`, { method: "DELETE" });
      if (self) {
        localStorage.removeItem("wid");
        router.push("/workspaces");
        return;
      }
      setRows((items) => items.filter((r) => r.id !== row.id));
      toast.success(`${row.display_name} was removed`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Team Members</h1>
          <p>People in {workspace?.name ?? "this workspace"}, their roles and current workload.</p>
        </div>
        {canManage && (
          <button className="button button-primary" onClick={() => setInviteOpen(true)}>
            <UserPlus size={16} aria-hidden="true" /> Invite members
          </button>
        )}
      </div>

      <section className="panel dash-stats team-stats" aria-label="Team summary">
        <div className="stat-tile tint-slate"><strong>{counts.members}</strong><span>Members</span></div>
        <div className="stat-tile tint-lavender"><strong>{counts.admins}</strong><span>Owners & admins</span></div>
        <div className="stat-tile tint-rose"><strong>{counts.attention}</strong><span>Need attention</span></div>
        <div className="stat-tile tint-mint"><strong>{counts.available}</strong><span>Available</span></div>
      </section>

      <section className="panel" style={{ marginTop: 16 }}>
        <div className="toolbar">
          <div className="search-field">
            <Search size={16} aria-hidden="true" />
            <input className="input" placeholder="Search by name, email or title" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search members" />
          </div>
          <select className="input select-sm" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} aria-label="Filter by role">
            <option value="all">All roles</option>
            <option value="owner">Owners</option>
            <option value="admin">Admins</option>
            <option value="member">Members</option>
          </select>
        </div>

        {error && <p className="auth-error" role="alert">{error}</p>}
        {loading ? (
          <div className="skeleton" style={{ height: 260 }} />
        ) : (
          <div className="table-scroll team-table-wrap">
            <table className="data-table team-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col" className="col-role">Role</th>
                  <th scope="col">Active work</th>
                  <th scope="col" className="col-overdue">Overdue</th>
                  <th scope="col" className="col-done">Done (7d)</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="col-action">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const items: PanelMenuItem[] = [{ label: "Send email", icon: Mail, onSelect: () => window.location.assign(`mailto:${row.email}`) }];
                  if (workspace?.role === "owner" && row.id !== me) items.push({ label: "Make owner", icon: Crown, onSelect: () => makeOwner(row) });
                  if (canManage && row.role !== "owner" && row.id !== me) {
                    items.push(
                      row.role === "admin"
                        ? { label: "Make member", icon: UserPlus, onSelect: () => changeRole(row, "member") }
                        : { label: "Make admin", icon: UserPlus, onSelect: () => changeRole(row, "admin") },
                      { label: "Remove from workspace", icon: UserMinus, onSelect: () => remove(row), danger: true },
                    );
                  }
                  if (row.id === me && row.role !== "owner") items.push({ label: "Leave workspace", icon: UserMinus, onSelect: () => remove(row), danger: true });
                  return (
                    <tr key={row.id} ref={row.id === highlight ? highlightRef : undefined} className={row.id === highlight ? "row-highlight" : ""}>
                      <td>
                        <div className="person">
                          <Avatar name={row.display_name} seed={row.id} />
                          <div>
                            <b>{row.display_name}{row.id === me && <span className="you-tag">You</span>}</b>
                            <small>{row.job_title || row.email}</small>
                            <span className={`role-tag role-${row.role} person-role`}>{ROLE_LABEL[row.role] ?? row.role}</span>
                          </div>
                        </div>
                      </td>
                      <td className="col-role"><span className={`role-tag role-${row.role}`}>{ROLE_LABEL[row.role] ?? row.role}</span></td>
                      <td>{row.open_count}</td>
                      <td className="col-overdue">{row.overdue_count}</td>
                      <td className="col-done">{row.done_week}</td>
                      <td><span className={`pill pill-dot ${PILL[row.state]}`}>{WORKLOAD_LABEL[row.state]}</span></td>
                      <td className="col-action"><PanelMenu size="sm" label={`Actions for ${row.display_name}`} items={items} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length === 0 && <p className="empty-hint">No members match your search.</p>}
          </div>
        )}
      </section>

      <AnimatePresence>
        {inviteOpen && workspace && (
          <InviteDialog
            workspace={workspace}
            onClose={() => setInviteOpen(false)}
            onAdded={() => void load()}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function InviteDialog({ workspace, onClose, onAdded }: { workspace: Workspace; onClose: () => void; onAdded: () => void }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "admin">("member");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState<"" | "add" | "email" | "link">("");
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function addExisting(e: FormEvent) {
    e.preventDefault();
    setBusy("add");
    setError("");
    try {
      await api(`/api/workspaces/${workspace.id}/members`, { method: "POST", body: JSON.stringify({ email, role }) });
      toast.success(`${email} was added to ${workspace.name}`);
      setEmail("");
      onAdded();
    } catch (err) {
      const message = (err as Error).message;
      // Not a Braidwork user yet: fall back to an emailed invitation.
      if (/no user/i.test(message)) {
        setBusy("email");
        try {
          await api(`/api/workspaces/${workspace.id}/invites`, { method: "POST", body: JSON.stringify({ email, role }) });
          toast.success(`Invitation emailed to ${email}`);
          setEmail("");
        } catch (inviteErr) {
          setError(`${email} doesn’t have an account yet, and the invite email couldn’t be sent: ${(inviteErr as Error).message}`);
        }
      } else {
        setError(message);
      }
    } finally {
      setBusy("");
    }
  }

  async function createLink() {
    setBusy("link");
    setError("");
    try {
      const result = await api<{ invite_url: string }>(`/api/workspaces/${workspace.id}/invites`, { method: "POST", body: JSON.stringify({ role }) });
      setLink(`${window.location.origin}${result.invite_url}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  return (
    <motion.div className="dialog-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
      <motion.div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-title"
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="dialog-head">
          <div>
            <h2 id="invite-title">Invite to {workspace.name}</h2>
            <p>Add teammates by email or share a one-time invite link.</p>
          </div>
          <button className="icon-btn icon-btn-sm" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>

        <div className="field">
          <label htmlFor="invite-role">Role</label>
          <select id="invite-role" className="input" value={role} onChange={(e) => setRole(e.target.value as "member" | "admin")}>
            <option value="member">Member: works on projects they’re added to</option>
            <option value="admin">Admin: can also manage members and settings</option>
          </select>
        </div>

        <form className="invite-email" onSubmit={addExisting}>
          <div className="field" style={{ flex: 1 }}>
            <label htmlFor="invite-email">Email address</label>
            <input id="invite-email" className="input" type="email" required placeholder="teammate@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <button className="button button-primary" disabled={busy !== "" || !email}>
            {busy === "add" ? "Adding…" : busy === "email" ? "Sending…" : "Invite"}
          </button>
        </form>

        <div className="dialog-divider"><span>or</span></div>

        {link ? (
          <div className="invite-link">
            <input className="input" readOnly value={link} aria-label="Invite link" onFocus={(e) => e.target.select()} />
            <button
              className="button button-secondary"
              onClick={() => navigator.clipboard.writeText(link).then(() => toast.success("Link copied"), () => toast.error("Couldn’t copy. Select the link and copy it manually."))}
            >
              <Copy size={15} aria-hidden="true" /> Copy
            </button>
          </div>
        ) : (
          <button className="button button-secondary button-block" onClick={createLink} disabled={busy !== ""}>
            <Link2 size={15} aria-hidden="true" /> {busy === "link" ? "Creating link…" : "Create invite link"}
          </button>
        )}
        <p className="dialog-fine">Invite links work once and expire after 7 days.</p>
        {error && <p className="auth-error" role="alert">{error}</p>}
      </motion.div>
    </motion.div>
  );
}
