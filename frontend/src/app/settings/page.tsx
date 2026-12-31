"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Download, KeyRound, LogOut, MonitorSmartphone, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import AppShell from "@/components/AppShell";
import Avatar from "@/components/Avatar";
import PasswordField, { passwordIsValid } from "@/components/auth/PasswordField";
import { api, ApiError, clearSession, downloadFile, updateStoredProfile } from "@/lib/api";
import { closeSocket } from "@/lib/socket";

type Account = {
  id: string;
  email: string;
  display_name: string;
  job_title: string;
  created_at: string;
  last_login_at?: string | null;
  token?: string;
};

export default function SettingsPage() {
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [name, setName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [email, setEmail] = useState("");
  const [profilePassword, setProfilePassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"" | "profile" | "password" | "sessions" | "export" | "delete">("");
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteUnderstood, setDeleteUnderstood] = useState(false);
  const [deleteError, setDeleteError] = useState<{ message: string; ownsWorkspace: boolean } | null>(null);

  useEffect(() => {
    api<Account>("/api/me")
      .then((user) => {
        setAccount(user);
        setName(user.display_name);
        setJobTitle(user.job_title ?? "");
        setEmail(user.email);
      })
      .catch((e) => setError(e.message));
  }, []);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setBusy("profile");
    setError("");
    try {
      const updated = await api<Account>("/api/me", {
        method: "PATCH",
        body: JSON.stringify({ display_name: name, email, job_title: jobTitle, current_password: profilePassword }),
      });
      setAccount(updated);
      updateStoredProfile(updated);
      setProfilePassword("");
      toast.success("Profile saved");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    setBusy("password");
    setError("");
    try {
      const updated = await api<Account>("/api/me", {
        method: "PATCH",
        body: JSON.stringify({ display_name: name, email, current_password: currentPassword, new_password: newPassword }),
      });
      updateStoredProfile(updated);
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password changed. Other devices were signed out.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function signOutEverywhere() {
    setBusy("sessions");
    try {
      await api("/api/logout-all", { method: "POST" });
      clearSession();
      closeSocket();
      router.replace("/login");
    } catch (e) {
      setError((e as Error).message);
      setBusy("");
    }
  }

  async function downloadData() {
    setBusy("export");
    try {
      await downloadFile("/api/me/export", `braidwork-data-${new Date().toISOString().slice(0, 10)}.json`);
      toast.success("Your data was downloaded");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function deleteAccount(e: FormEvent) {
    e.preventDefault();
    setBusy("delete");
    setDeleteError(null);
    try {
      await api("/api/me", { method: "DELETE", body: JSON.stringify({ password: deletePassword }) });
      clearSession();
      closeSocket();
      toast.success("Your account was deleted");
      router.replace("/");
    } catch (e) {
      setDeleteError({ message: (e as Error).message, ownsWorkspace: e instanceof ApiError && e.code === "owns_shared_workspace" });
      setBusy("");
    }
  }

  function cancelDelete() {
    setDeleting(false);
    setDeletePassword("");
    setDeleteUnderstood(false);
    setDeleteError(null);
  }

  const memberSince = account?.created_at
    ? new Date(account.created_at).toLocaleDateString(undefined, { month: "long", year: "numeric" })
    : "";

  return (
    <AppShell>
      <div className="page">
        <div className="page-head">
          <div>
            <h1>Settings</h1>
            <p>Manage your profile, password, sessions and data.</p>
          </div>
          <Link href="/notification-preferences" className="button button-secondary button-sm">
            <Bell size={15} aria-hidden="true" /> Notification preferences
          </Link>
        </div>

        {error && <p className="auth-error" role="alert" style={{ marginBottom: 16 }}>{error}</p>}

        <div className="settings-grid">
          <section className="panel" id="profile">
            <div className="panel-head">
              <div className="panel-icon-title">
                <span className="panel-icon"><UserRound size={18} aria-hidden="true" /></span>
                <div>
                  <h2 className="panel-title">Personal details</h2>
                  <p className="panel-sub">How teammates see you across Braidwork.</p>
                </div>
              </div>
            </div>
            <form className="form-stack" onSubmit={saveProfile}>
              <div className="profile-strip">
                <Avatar name={name || "User"} seed={name} size="lg" />
                <div>
                  <b>{name || "Your profile"}</b>
                  <small>{jobTitle || "Add a job title"}{memberSince ? ` · Member since ${memberSince}` : ""}</small>
                </div>
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="set-name">Full name</label>
                  <input id="set-name" className="input" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="set-title">Job title</label>
                  <input id="set-title" className="input" maxLength={60} placeholder="e.g. Product Manager" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label htmlFor="set-email">Email</label>
                <input id="set-email" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              {account && email !== account.email && (
                <PasswordField label="Current password" value={profilePassword} onChange={setProfilePassword} autoComplete="current-password" placeholder="Confirm to change your email" />
              )}
              <div className="form-actions">
                <button className="button button-primary" disabled={busy === "profile"}>{busy === "profile" ? "Saving…" : "Save changes"}</button>
              </div>
            </form>
          </section>

          <div className="settings-side">
            <section className="panel" id="security">
              <div className="panel-head">
                <div className="panel-icon-title">
                  <span className="panel-icon"><KeyRound size={18} aria-hidden="true" /></span>
                  <div>
                    <h2 className="panel-title">Password</h2>
                    <p className="panel-sub">Changing it signs out your other devices.</p>
                  </div>
                </div>
              </div>
              <form className="form-stack" onSubmit={savePassword}>
                <PasswordField label="Current password" name="current" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" />
                <PasswordField label="New password" value={newPassword} onChange={setNewPassword} autoComplete="new-password" showRules />
                <div className="form-actions">
                  <button className="button button-primary" disabled={busy === "password" || !currentPassword || !passwordIsValid(newPassword)}>
                    {busy === "password" ? "Updating…" : "Update password"}
                  </button>
                </div>
              </form>
            </section>

            <section className="panel">
              <div className="panel-head">
                <div className="panel-icon-title">
                  <span className="panel-icon"><MonitorSmartphone size={18} aria-hidden="true" /></span>
                  <div>
                    <h2 className="panel-title">Sessions</h2>
                    <p className="panel-sub">
                      {account?.last_login_at ? `Last sign-in ${new Date(account.last_login_at).toLocaleString()}.` : "Manage where you’re signed in."}
                    </p>
                  </div>
                </div>
              </div>
              <p className="muted-copy">Lost a device or signed in on a shared computer? End every session, including this one.</p>
              {!confirmSignOut ? (
                <button className="button button-secondary" onClick={() => setConfirmSignOut(true)}>
                  <LogOut size={15} aria-hidden="true" /> Sign out everywhere
                </button>
              ) : (
                <div className="confirm-row" role="alert">
                  <span>Sign out on all devices now?</span>
                  <button className="button button-danger button-sm" onClick={signOutEverywhere} disabled={busy === "sessions"}>
                    {busy === "sessions" ? "Signing out…" : "Yes, sign out"}
                  </button>
                  <button className="button button-quiet button-sm" onClick={() => setConfirmSignOut(false)}>Cancel</button>
                </div>
              )}
            </section>
          </div>
        </div>

        <section className="panel data-panel" id="data">
          <div className="panel-head">
            <div className="panel-icon-title">
              <span className="panel-icon"><Download size={18} aria-hidden="true" /></span>
              <div>
                <h2 className="panel-title">Your data and account</h2>
                <p className="panel-sub">
                  See what we keep in the <Link href="/privacy#rights">Privacy Policy</Link>.
                </p>
              </div>
            </div>
          </div>

          <div className="data-row">
            <div>
              <b>Download your data</b>
              <p>A JSON file with your profile, the tasks you created or were given, your comments, time entries, posts, notifications and reports.</p>
            </div>
            <button className="button button-secondary" onClick={downloadData} disabled={busy === "export"}>
              <Download size={15} aria-hidden="true" /> {busy === "export" ? "Preparing…" : "Download"}
            </button>
          </div>

          <div className="data-row data-row-danger">
            <div>
              <b>Delete account</b>
              <p>
                Removes your account and signs you out everywhere. Workspaces you own alone, and projects nobody else is in, are deleted
                with it. Tasks and comments in shared projects stay for your team without your name.
              </p>
            </div>
            {!deleting && (
              <button className="button button-danger-outline" onClick={() => setDeleting(true)}>
                <Trash2 size={15} aria-hidden="true" /> Delete account
              </button>
            )}
          </div>

          {deleting && (
            <form className="delete-account" onSubmit={deleteAccount}>
              <PasswordField label="Your password" name="delete-password" value={deletePassword} onChange={setDeletePassword} autoComplete="current-password" />
              <label className="check">
                <input type="checkbox" checked={deleteUnderstood} onChange={(e) => setDeleteUnderstood(e.target.checked)} />
                <span>I understand this can’t be undone.</span>
              </label>
              {deleteError && (
                <p className="auth-error" role="alert">
                  {deleteError.message}
                  {deleteError.ownsWorkspace && <> <Link href="/team">Open the Team page</Link></>}
                </p>
              )}
              <div className="form-actions">
                <button type="button" className="button button-quiet" onClick={cancelDelete} disabled={busy === "delete"}>Cancel</button>
                <button className="button button-danger" disabled={busy === "delete" || !deletePassword || !deleteUnderstood}>
                  {busy === "delete" ? "Deleting…" : "Delete my account"}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </AppShell>
  );
}
