"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CircleCheck, Mail, UserPlus, UserRound, Users } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError, getToken, safeNextPath, saveSession, setWorkspaceId, workspaceNamingUrl, type AuthResult } from "@/lib/api";
import { ageOn, blockSignup, EMPTY_BIRTH_DATE, MIN_AGE, signupBlocked, toIsoDate } from "@/lib/age";
import AuthLayout from "@/components/auth/AuthLayout";
import BirthDateField from "@/components/auth/BirthDateField";
import PasswordField, { passwordIsValid } from "@/components/auth/PasswordField";

const DEMO = { email: "demo@braidwork.local", password: "BraidworkDemo2026!" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INVITE_TOKEN = /^[a-f0-9]{48}$/;
const INVITE_KEYS = { workspace: "braidwork_wsinvite", project: "braidwork_invite" } as const;

type InviteOffer = { kind: "workspace" | "project"; name: string; invitedBy: string; role?: string };

// Invite tokens are 48 hex characters. Anything else is dropped before it can
// end up in a request path.
function storedInvite(key: string) {
  const token = sessionStorage.getItem(key);
  if (token && INVITE_TOKEN.test(token)) return token;
  sessionStorage.removeItem(key);
  return null;
}

function forgetInvites() {
  sessionStorage.removeItem(INVITE_KEYS.workspace);
  sessionStorage.removeItem(INVITE_KEYS.project);
}

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const showDemo = !isSignup && process.env.NEXT_PUBLIC_ENABLE_DEMO === "true";

  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [remember, setRemember] = useState(true);
  const [touchedEmail, setTouchedEmail] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [invited, setInvited] = useState(false);
  const [birthDate, setBirthDate] = useState(EMPTY_BIRTH_DATE);
  const [blocked, setBlocked] = useState(false);
  const [offer, setOffer] = useState<InviteOffer | "loading" | null>(null);

  // After signing in: use any pending invite, otherwise go to the naming step
  // (new accounts, or an account whose workspace still has no chosen name),
  // otherwise to ?next= or the dashboard.
  const finishSignIn = useCallback(async (needsWorkspaceName = false) => {
    const params = new URLSearchParams(window.location.search);
    const workspaceInvite = storedInvite(INVITE_KEYS.workspace);
    const projectInvite = storedInvite(INVITE_KEYS.project);
    try {
      if (workspaceInvite) {
        sessionStorage.removeItem(INVITE_KEYS.workspace);
        const joined = await api<{ workspace_id: string; workspace_name: string }>(`/api/workspace-invites/${encodeURIComponent(workspaceInvite)}/accept`, { method: "POST" });
        setWorkspaceId(joined.workspace_id);
        toast.success(`You joined ${joined.workspace_name}`);
        router.push("/dashboard");
        return;
      }
      if (projectInvite) {
        sessionStorage.removeItem(INVITE_KEYS.project);
        const accepted = await api<{ project_id: string }>(`/api/invites/${encodeURIComponent(projectInvite)}/accept`, { method: "POST" });
        router.push(`/projects/${accepted.project_id}`);
        return;
      }
    } catch (inviteError) {
      toast.error(`You’re signed in, but the invite couldn’t be used: ${(inviteError as Error).message}`);
    }
    const next = params.get("next");
    router.push(needsWorkspaceName ? workspaceNamingUrl(next) : safeNextPath(next));
  }, [router]);

  useEffect(() => {
    if (isSignup && signupBlocked()) setBlocked(true);
  }, [isSignup]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("passwordReset") === "1") setNotice("Your password was updated and other sessions were signed out. Sign in with your new password.");
    else if (params.get("expired") === "1") setNotice("Your session ended. Sign in again to pick up where you left off.");
    if (showDemo && params.get("demo") === "1") {
      setForm({ name: "", email: DEMO.email, password: DEMO.password });
      setNotice("Demo account filled in. Select “Sign in” to explore sample data.");
    }
    // Keep invites across the sign-in/sign-up switch.
    const invite = params.get("invite");
    const wsInvite = params.get("wsinvite");
    if (invite && INVITE_TOKEN.test(invite)) sessionStorage.setItem(INVITE_KEYS.project, invite);
    if (wsInvite && INVITE_TOKEN.test(wsInvite)) sessionStorage.setItem(INVITE_KEYS.workspace, wsInvite);
    const workspaceInvite = storedInvite(INVITE_KEYS.workspace);
    const projectInvite = storedInvite(INVITE_KEYS.project);
    if (!workspaceInvite && !projectInvite) return;
    if (!getToken()) {
      setInvited(true);
      return;
    }
    // Already signed in: show what the invite is for and let the person decide.
    setOffer("loading");
    const kind = workspaceInvite ? "workspace" : "project";
    const path = workspaceInvite
      ? `/api/workspace-invites/${encodeURIComponent(workspaceInvite)}`
      : `/api/invites/${encodeURIComponent(projectInvite ?? "")}`;
    api<{ workspace_name?: string; project_name?: string; invited_by?: string | null; role?: string }>(path)
      .then((info) => setOffer({ kind, name: info.workspace_name ?? info.project_name ?? "", invitedBy: info.invited_by ?? "", role: info.role }))
      .catch((inviteError) => {
        forgetInvites();
        toast.error(`This invite can’t be used: ${(inviteError as Error).message}`);
        router.push("/dashboard");
      });
  }, [showDemo, router]);

  async function acceptOffer() {
    setBusy(true);
    await finishSignIn();
  }

  function declineOffer() {
    forgetInvites();
    router.push("/dashboard");
  }

  const emailInvalid = touchedEmail && form.email.length > 0 && !EMAIL_RE.test(form.email);
  const birthIso = toIsoDate(birthDate);
  const canSubmit = !busy && (!isSignup || (form.name.trim() && EMAIL_RE.test(form.email) && passwordIsValid(form.password) && birthIso));

  function closeSignup() {
    blockSignup();
    setBlocked(true);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!EMAIL_RE.test(form.email)) {
      setTouchedEmail(true);
      setError("Enter a valid email address.");
      return;
    }
    if (isSignup) {
      if (!birthIso) return setError("Enter your date of birth.");
      if (ageOn(birthIso) < MIN_AGE) return closeSignup();
    }
    setBusy(true);
    // Someone signing up from an invite joins that team, so they don't get a
    // workspace of their own to name.
    const joiningByInvite = Boolean(storedInvite(INVITE_KEYS.workspace) || storedInvite(INVITE_KEYS.project));
    try {
      const result = await api<AuthResult>(`/api/${isSignup ? "register" : "login"}`, {
        method: "POST",
        body: JSON.stringify(
          isSignup
            ? { ...form, birth_date: birthIso, remember: true, joining_by_invite: joiningByInvite }
            : { email: form.email, password: form.password, remember },
        ),
      });
      saveSession(result);
      await finishSignIn(result.needs_workspace_name === true);
    } catch (err) {
      if (err instanceof ApiError && err.code === "under_age") return closeSignup();
      setError((err as Error).message);
      setBusy(false);
    }
  }

  if (offer) {
    if (offer === "loading") {
      return <AuthLayout title="Opening your invitation…" subtitle="One moment.">{null}</AuthLayout>;
    }
    const target =
      offer.kind === "workspace"
        ? `the ${offer.name} workspace${offer.role === "admin" ? " as an admin" : ""}`
        : `the ${offer.name} project`;
    return (
      <AuthLayout title={`Join ${offer.name}?`} subtitle={`${offer.invitedBy || "A teammate"} invited you to ${target}.`}>
        <div className="auth-invite">
          <p>You’re already signed in, so accepting adds this account straight away.</p>
          <button type="button" className="button button-primary button-lg button-block" onClick={acceptOffer} disabled={busy}>
            {busy ? "Joining…" : "Accept invitation"}
            {!busy && <ArrowRight size={17} aria-hidden="true" />}
          </button>
          <button type="button" className="button button-secondary button-lg button-block" onClick={declineOffer} disabled={busy}>
            Not now
          </button>
        </div>
      </AuthLayout>
    );
  }

  if (blocked) {
    return (
      <AuthLayout
        title="You can’t create an account"
        subtitle={`Braidwork is for people aged ${MIN_AGE} and older.`}
        footer={<>Already have an account? <Link href="/login">Sign in</Link></>}
      >
        <div className="auth-blocked">
          <p>
            Based on the date of birth you entered, you don’t meet the minimum age in our{" "}
            <Link href="/terms#account">Terms of Service</Link>. We didn’t create an account or keep the date you entered.
          </p>
          <p>If you picked the wrong date, you can try again tomorrow.</p>
          <Link href="/" className="button button-secondary button-lg button-block">Back to the home page</Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={isSignup ? "Create your account" : "Welcome back"}
      subtitle={
        isSignup
          ? "Start organizing your team’s work in minutes. Free, no credit card needed."
          : "Sign in to see what’s happening with your team today."
      }
      footer={
        <>
          {isSignup ? "Already have an account?" : "New to Braidwork?"}{" "}
          <Link href={isSignup ? "/login" : "/signup"}>{isSignup ? "Sign in" : "Create an account"}</Link>
        </>
      }
    >
      <AnimatePresence>
        {notice && (
          <motion.p className="auth-notice" role="status" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <CircleCheck size={16} aria-hidden="true" /> {notice}
          </motion.p>
        )}
      </AnimatePresence>

      {invited && (
        <p className="auth-notice auth-notice-info" role="status">
          <UserPlus size={16} aria-hidden="true" /> You’ve been invited to join a team on Braidwork. {isSignup ? "Create an account" : "Sign in"} to accept.
        </p>
      )}

      {showDemo && (
        <button
          type="button"
          className="auth-demo"
          onClick={() => {
            setForm({ name: "", email: DEMO.email, password: DEMO.password });
            setError("");
            setNotice("Demo account filled in. Select “Sign in” to explore sample data.");
          }}
        >
          <Users size={16} aria-hidden="true" />
          <span><b>Try the demo workspace</b><small>Explore Braidwork with sample projects and teammates</small></span>
        </button>
      )}

      <form className="auth-form" onSubmit={submit} noValidate>
        {isSignup && (
          <div className="field">
            <label htmlFor="auth-name">Full name</label>
            <div className="field-control">
              <UserRound size={17} className="field-icon" aria-hidden="true" />
              <input
                id="auth-name"
                className="input"
                autoComplete="name"
                required
                autoFocus
                maxLength={40}
                placeholder="e.g. Maya Lin"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
          </div>
        )}

        <div className="field">
          <label htmlFor="auth-email">{isSignup ? "Work email" : "Email"}</label>
          <div className="field-control">
            <Mail size={17} className="field-icon" aria-hidden="true" />
            <input
              id="auth-email"
              className="input"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              autoFocus={!isSignup}
              placeholder="name@company.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              onBlur={() => setTouchedEmail(true)}
              aria-invalid={emailInvalid}
              aria-describedby={emailInvalid ? "auth-email-error" : undefined}
            />
          </div>
          {emailInvalid && <p className="field-hint error" id="auth-email-error">That doesn’t look like a valid email address.</p>}
        </div>

        <PasswordField
          value={form.password}
          onChange={(password) => setForm({ ...form, password })}
          autoComplete={isSignup ? "new-password" : "current-password"}
          placeholder={isSignup ? "Create a password" : "Enter your password"}
          showRules={isSignup}
        />

        {isSignup && <BirthDateField id="auth-dob" value={birthDate} onChange={setBirthDate} />}

        {!isSignup && (
          <div className="auth-row">
            <label className="check">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              <span>Keep me signed in for 30 days</span>
            </label>
            <Link href="/forgot-password" className="auth-link">Forgot password?</Link>
          </div>
        )}

        <AnimatePresence>
          {error && (
            <motion.p className="auth-error" role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <button className="button button-primary button-lg button-block" type="submit" disabled={!canSubmit}>
          {busy ? (isSignup ? "Creating your account…" : "Signing in…") : isSignup ? "Create account" : "Sign in"}
          {!busy && <ArrowRight size={17} aria-hidden="true" />}
        </button>

        {isSignup && (
          <p className="auth-fine">
            By creating an account, you agree to the <Link href="/terms">Terms of Service</Link> and confirm you’ve read
            the <Link href="/privacy">Privacy Policy</Link>.
          </p>
        )}
      </form>
    </AuthLayout>
  );
}
