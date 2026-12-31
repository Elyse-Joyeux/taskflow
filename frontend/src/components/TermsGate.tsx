"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { api, ApiError, clearSession, downloadFile } from "@/lib/api";
import { ageOn, blockSignup, EMPTY_BIRTH_DATE, MIN_AGE, toIsoDate } from "@/lib/age";
import { site } from "@/lib/site";
import { closeSocket } from "@/lib/socket";
import BirthDateField from "@/components/auth/BirthDateField";

// Shown over the app when the account hasn't accepted the current Terms of
// Service, or was made before sign-up asked for a date of birth. It can't be
// dismissed: the only ways out are agreeing or signing out.
export default function TermsGate({
  needsTerms,
  needsAge,
  onDone,
  onSignOut,
}: {
  needsTerms: boolean;
  needsAge: boolean;
  onDone: () => void;
  onSignOut: () => void;
}) {
  const [agreed, setAgreed] = useState(false);
  const [birthDate, setBirthDate] = useState(EMPTY_BIRTH_DATE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [underAge, setUnderAge] = useState(false);
  const birthIso = toIsoDate(birthDate);

  async function download() {
    try {
      await downloadFile("/api/me/export", `braidwork-data-${new Date().toISOString().slice(0, 10)}.json`);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function endForUnderAge() {
    blockSignup();
    clearSession();
    closeSocket();
    setUnderAge(true);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (needsAge && birthIso && ageOn(birthIso) < MIN_AGE) return endForUnderAge();
    setBusy(true);
    try {
      await api("/api/me/accept-terms", {
        method: "POST",
        body: JSON.stringify({ accept: true, ...(needsAge && { birth_date: birthIso }) }),
      });
      onDone();
    } catch (err) {
      if (err instanceof ApiError && err.code === "under_age") return endForUnderAge();
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const title = underAge
    ? "This account can’t stay open"
    : needsTerms && needsAge
      ? "Before you continue"
      : needsTerms
        ? "We’ve updated our terms"
        : "Confirm your date of birth";

  return (
    <motion.div className="dialog-backdrop terms-gate" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <motion.div
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="terms-gate-title"
        aria-describedby="terms-gate-body"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="dialog-head">
          <div>
            <h2 id="terms-gate-title">{title}</h2>
          </div>
        </div>

        {underAge ? (
          <div id="terms-gate-body" className="terms-gate-body">
            <p>
              Braidwork is for people aged {MIN_AGE} and older, so under our <Link href="/terms#account">Terms of Service</Link> we
              can’t keep this account open. You’ve been signed out.
            </p>
            <p>
              If you entered the wrong date, or you’d like the account and its data deleted now,{" "}
              <Link href="/concerns?category=account">contact us</Link>.
            </p>
            <div className="terms-gate-actions">
              <a href="/" className="button button-primary">Go to the home page</a>
            </div>
          </div>
        ) : (
          <form id="terms-gate-body" className="terms-gate-body" onSubmit={submit}>
            {needsTerms && (
              <p>
                We updated the <Link href="/terms" target="_blank">Terms of Service</Link> and{" "}
                <Link href="/privacy" target="_blank">Privacy Policy</Link> on {site.termsUpdated}. Please read them and agree to keep
                using Braidwork.
              </p>
            )}
            {needsAge && (
              <>
                <p>{needsTerms ? "We also need" : "We need"} your date of birth to confirm you meet the minimum age for Braidwork.</p>
                <BirthDateField id="gate-dob" value={birthDate} onChange={setBirthDate} />
              </>
            )}
            <label className="check terms-gate-check">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} autoFocus={!needsAge} />
              <span>I agree to the Terms of Service and have read the Privacy Policy.</span>
            </label>
            {error && <p className="auth-error" role="alert">{error}</p>}
            {needsTerms && !needsAge && (
              <p className="terms-gate-fine">
                Don’t agree? You can <button type="button" className="link-button" onClick={download}>download your data</button>{" "}
                before you sign out.
              </p>
            )}
            <div className="terms-gate-actions">
              <button type="button" className="button button-secondary" onClick={onSignOut} disabled={busy}>Sign out</button>
              <button type="submit" className="button button-primary" disabled={busy || !agreed || (needsAge && !birthIso)}>
                {busy ? "Saving…" : "Agree and continue"}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}
