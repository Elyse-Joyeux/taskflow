"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/api";
import AuthLayout from "@/components/auth/AuthLayout";
import PasswordField, { passwordIsValid } from "@/components/auth/PasswordField";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => setToken(new URLSearchParams(window.location.search).get("token") ?? ""), []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("The passwords don’t match.");
      return;
    }
    setBusy(true);
    try {
      await api<{ message: string }>("/api/password/reset", { method: "POST", body: JSON.stringify({ token, password }) });
      router.replace("/login?passwordReset=1");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password. Resetting it signs you out on every other device."
      footer={<Link href="/forgot-password"><ArrowLeft size={14} aria-hidden="true" /> Request another reset link</Link>}
    >
      {token === "" ? (
        <p className="auth-error" role="alert">This reset link is missing or invalid. Request a fresh link to continue.</p>
      ) : (
        <form className="auth-form" onSubmit={submit}>
          <PasswordField label="New password" value={password} onChange={setPassword} autoComplete="new-password" placeholder="Create a new password" showRules autoFocus />
          <PasswordField label="Confirm new password" name="confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder="Enter it again" />
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="button button-primary button-lg button-block" disabled={busy || !token || !passwordIsValid(password)}>
            {busy ? "Updating password…" : "Reset password"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
