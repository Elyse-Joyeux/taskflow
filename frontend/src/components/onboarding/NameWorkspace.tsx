"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2 } from "lucide-react";
import AuthLayout from "@/components/auth/AuthLayout";
import { announceWorkspaceName, api, clearSession, getEmail, getToken, safeNextPath, setWorkspaceId } from "@/lib/api";
import { closeSocket } from "@/lib/socket";

// Keep in step with cleanWorkspaceName() in backend/src/index.ts.
const MIN_LENGTH = 2;
const MAX_LENGTH = 80;
const tidy = (value: string) => value.replace(/\s+/g, " ").trim();
const nextPath = () => safeNextPath(new URLSearchParams(window.location.search).get("next"));

// The step after sign-up where the owner names their workspace, before they
// reach the dashboard. Accounts whose workspace already has a chosen name are
// sent straight on.
export default function NameWorkspace() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    setEmail(getEmail() ?? "");
    api<{ needs_workspace_name?: boolean }>("/api/me")
      .then((profile) => (profile.needs_workspace_name ? setReady(true) : router.replace(nextPath())))
      .catch(() => setReady(true));
  }, [router]);

  const cleaned = tidy(name);
  const problem =
    cleaned.length < MIN_LENGTH
      ? `Use at least ${MIN_LENGTH} characters.`
      : cleaned.length > MAX_LENGTH
        ? `Keep it to ${MAX_LENGTH} characters or fewer.`
        : "";
  const showProblem = touched && Boolean(problem);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTouched(true);
    if (problem) return;
    setBusy(true);
    setError("");
    try {
      const workspace = await api<{ id: string; name: string }>("/api/onboarding/workspace", {
        method: "POST",
        body: JSON.stringify({ name: cleaned }),
      });
      setWorkspaceId(workspace.id);
      announceWorkspaceName(workspace.id, workspace.name);
      router.replace(nextPath());
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  function switchAccount() {
    clearSession();
    closeSocket();
    router.push("/login");
  }

  return (
    <AuthLayout
      title="Name your workspace"
      subtitle="This is where your team’s projects, tasks and calendar live. Most teams use the name of their company or team."
      footer={
        email ? (
          <>
            Signed in as {email}.{" "}
            <button type="button" className="auth-link" onClick={switchAccount}>
              Use a different account
            </button>
          </>
        ) : undefined
      }
    >
      {ready && (
        <form className="auth-form" onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="workspace-name">Workspace name</label>
            <div className="field-control">
              <Building2 size={17} className="field-icon" aria-hidden="true" />
              <input
                id="workspace-name"
                className="input"
                autoFocus
                required
                maxLength={MAX_LENGTH}
                autoComplete="organization"
                placeholder="e.g. Northwind Design"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched(true)}
                aria-invalid={showProblem}
                aria-describedby="workspace-name-hint"
              />
            </div>
            <p className={showProblem ? "field-hint error" : "field-hint"} id="workspace-name-hint">
              {showProblem ? problem : "You can change it later on the Workspaces page."}
            </p>
          </div>

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button className="button button-primary button-lg button-block" type="submit" disabled={busy || !cleaned}>
            {busy ? "Setting up your workspace…" : "Continue"}
            {!busy && <ArrowRight size={17} aria-hidden="true" />}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
