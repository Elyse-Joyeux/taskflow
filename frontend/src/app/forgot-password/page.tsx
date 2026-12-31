"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CircleCheck, Hash, Mail } from "lucide-react";
import { api } from "@/lib/api";
import AuthLayout from "@/components/auth/AuthLayout";
import PasswordField, { passwordIsValid } from "@/components/auth/PasswordField";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function requestReset(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await api<{ message: string }>("/api/password/forgot", { method: "POST", body: JSON.stringify({ email }) });
      setMessage(result.message);
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function resetWithCode(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("The passwords don’t match.");
      return;
    }
    setBusy(true);
    try {
      await api("/api/password/reset", { method: "POST", body: JSON.stringify({ email, otp, password }) });
      router.replace("/login?passwordReset=1");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title={sent ? "Check your inbox" : "Forgot your password?"}
      subtitle={
        sent
          ? <>Enter the 6-digit code we sent to <b>{email}</b> and choose a new password, or use the reset link in that email.</>
          : "Enter the email on your account and we’ll send a reset link and a one-time code."
      }
      footer={<Link href="/login"><ArrowLeft size={14} aria-hidden="true" /> Back to sign in</Link>}
    >
      {!sent ? (
        <form className="auth-form" onSubmit={requestReset}>
          <div className="field">
            <label htmlFor="fp-email">Email</label>
            <div className="field-control">
              <Mail size={17} className="field-icon" aria-hidden="true" />
              <input id="fp-email" className="input" type="email" autoComplete="email" required autoFocus placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="button button-primary button-lg button-block" disabled={busy}>
            {busy ? "Sending…" : "Send reset instructions"} {!busy && <ArrowRight size={17} aria-hidden="true" />}
          </button>
        </form>
      ) : (
        <form className="auth-form" onSubmit={resetWithCode}>
          <p className="auth-notice" role="status"><CircleCheck size={16} aria-hidden="true" /> {message}</p>
          <div className="field">
            <label htmlFor="fp-code">6-digit code</label>
            <div className="field-control">
              <Hash size={17} className="field-icon" aria-hidden="true" />
              <input
                id="fp-code"
                className="input input-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoFocus
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
            </div>
          </div>
          <PasswordField label="New password" value={password} onChange={setPassword} autoComplete="new-password" placeholder="Create a new password" showRules />
          <PasswordField label="Confirm new password" name="confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder="Enter it again" />
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="button button-primary button-lg button-block" disabled={busy || otp.length !== 6 || !passwordIsValid(password)}>
            {busy ? "Updating password…" : "Reset password"}
          </button>
          <button
            type="button"
            className="auth-link auth-link-center"
            disabled={busy}
            onClick={() => { setSent(false); setOtp(""); setPassword(""); setConfirm(""); setError(""); }}
          >
            Didn’t get it? Send a new code
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
