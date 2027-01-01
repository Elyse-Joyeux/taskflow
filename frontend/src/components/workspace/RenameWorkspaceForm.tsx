"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ShieldCheck } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import PasswordField from "@/components/auth/PasswordField";
import type { Workspace } from "@/lib/types";

// Keep in step with cleanWorkspaceName() in backend/src/index.ts.
const MIN_LENGTH = 2;
const MAX_LENGTH = 80;
const tidy = (value: string) => value.replace(/\s+/g, " ").trim();

// Renaming happens in two steps: type the new name, then confirm with your
// password. The server checks the password too; this only shapes the flow.
export default function RenameWorkspaceForm({
  workspace,
  canRename,
  onRenamed,
}: {
  workspace: Workspace;
  canRename: boolean;
  onRenamed: (workspace: Workspace) => void;
}) {
  const [name, setName] = useState(workspace.name);
  const [verifying, setVerifying] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Start over when another workspace is picked or the name changes elsewhere.
  useEffect(() => {
    setName(workspace.name);
    setVerifying(false);
    setPassword("");
    setError("");
  }, [workspace.id, workspace.name]);

  const cleaned = tidy(name);
  const changed = cleaned !== workspace.name;
  const problem =
    cleaned.length < MIN_LENGTH
      ? `Use at least ${MIN_LENGTH} characters.`
      : cleaned.length > MAX_LENGTH
        ? `Keep it to ${MAX_LENGTH} characters or fewer.`
        : "";

  function review(e: FormEvent) {
    e.preventDefault();
    if (!canRename || !changed || problem) return;
    setError("");
    setVerifying(true);
  }

  function cancel() {
    setVerifying(false);
    setPassword("");
    setError("");
  }

  async function confirm(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const updated = await api<Workspace>(`/api/workspaces/${workspace.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: cleaned, password }),
      });
      setPassword("");
      setVerifying(false);
      onRenamed(updated);
    } catch (err) {
      // A wrong password keeps the confirm step open; anything else goes back to editing.
      if (!(err instanceof ApiError && err.code === "wrong_password")) setVerifying(false);
      setPassword("");
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (verifying) {
    return (
      <form className="verify-box" onSubmit={confirm}>
        <div className="verify-box-head">
          <ShieldCheck size={18} aria-hidden="true" />
          <div>
            <b>Confirm it’s you</b>
            <p>
              Enter your password to rename “{workspace.name}” to “{cleaned}”. Everyone in the workspace will get a notification
              about the new name.
            </p>
          </div>
        </div>
        <PasswordField
          label="Your password"
          name="rename-password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          autoFocus
        />
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="button" className="button button-quiet" onClick={cancel} disabled={busy}>
            Cancel
          </button>
          <button className="button button-primary" disabled={busy || !password}>
            {busy ? "Renaming…" : "Confirm and rename"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form className="workspace-rename-form" onSubmit={review} noValidate>
      <label className="field-label">
        Workspace name
        <input
          required
          maxLength={MAX_LENGTH}
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={!canRename}
          aria-invalid={changed && Boolean(problem)}
        />
      </label>
      {changed && problem && <p className="field-hint error">{problem}</p>}
      {!canRename && <p className="field-hint">Only the workspace owner and admins can rename it.</p>}
      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}
      <button className="button button-primary" disabled={!canRename || !changed || Boolean(problem)}>
        Rename workspace
      </button>
    </form>
  );
}
