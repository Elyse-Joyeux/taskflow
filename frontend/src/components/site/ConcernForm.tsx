"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CircleCheck, Copyright, Flag, KeyRound, Lock, MessageSquare, ShieldAlert } from "lucide-react";
import { api, getEmail, getName, getToken } from "@/lib/api";

const CATEGORIES = [
  {
    key: "abuse",
    icon: Flag,
    title: "Abuse or harmful content",
    text: "Harassment, spam, threats or illegal content in a workspace or community post.",
    placeholder: "Who or what is involved, where you saw it, and when it happened.",
  },
  {
    key: "security",
    icon: ShieldAlert,
    title: "Security vulnerability",
    text: "A bug that could expose data or let someone into an account they shouldn't reach.",
    placeholder: "Steps to reproduce, what you expected, what actually happened, and the impact.",
  },
  {
    key: "privacy",
    icon: Lock,
    title: "Privacy or data request",
    text: "Get a copy of your data, correct it, or close your account.",
    placeholder: "Tell us what you'd like us to do. If you want your account closed, list any workspaces you own.",
  },
  {
    key: "copyright",
    icon: Copyright,
    title: "Copyright or trademark",
    text: "Content in Braidwork that uses your work or brand without permission.",
    placeholder: "Describe the original work, where it appears in Braidwork, and your relationship to the owner.",
  },
  {
    key: "account",
    icon: KeyRound,
    title: "Account access",
    text: "Someone else may be using your account, or you can't get in.",
    placeholder: "What happened, when you noticed, and the email address on the account.",
  },
  {
    key: "other",
    icon: MessageSquare,
    title: "Something else",
    text: "Questions about our terms, or anything that doesn't fit above.",
    placeholder: "Tell us what's on your mind.",
  },
] as const;

type Category = (typeof CATEGORIES)[number]["key"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_DETAILS = 5000;
const EMPTY = { name: "", email: "", subject: "", link: "", details: "" };

export default function ConcernForm() {
  const [category, setCategory] = useState<Category | "">("");
  const [form, setForm] = useState(EMPTY);
  const [affirmed, setAffirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // Links like /concerns?category=abuse&link=… (from "Report post") open
  // with that option chosen and the link filled in.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wanted = params.get("category");
    if (CATEGORIES.some((c) => c.key === wanted)) setCategory(wanted as Category);
    const link = params.get("link") ?? "";
    // Only links back to this site, so a crafted URL can't plant something else.
    const ownLink = link.startsWith(`${window.location.origin}/`) && link.length <= 500 ? link : "";
    if (ownLink) setForm((f) => ({ ...f, link: ownLink }));
    if (getToken()) {
      setSignedIn(true);
      setForm((f) => ({ ...f, name: getName() ?? "", email: getEmail() ?? "" }));
    }
  }, []);

  // Bring the confirmation into view once it has replaced the form.
  useEffect(() => {
    if (reference) topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [reference]);

  const chosen = CATEGORIES.find((c) => c.key === category);
  const set = (key: keyof typeof EMPTY) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!category) return setError("Choose what your report is about.");
    if (!EMAIL_RE.test(form.email.trim())) return setError("Enter a valid email address so we can reply.");
    if (form.subject.trim().length < 4) return setError("Add a short summary of at least 4 characters.");
    if (form.details.trim().length < 20) return setError("Describe what happened in at least 20 characters.");
    if (category === "copyright" && !affirmed) return setError("Confirm the statement about the copyright or trademark.");
    setBusy(true);
    try {
      const result = await api<{ reference: string }>("/api/concerns", {
        method: "POST",
        body: JSON.stringify({ category, ...form }),
      });
      setReference(result.reference);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function startOver() {
    setReference("");
    setCategory("");
    setAffirmed(false);
    setForm((f) => ({ ...EMPTY, name: f.name, email: f.email }));
  }

  if (reference) {
    return (
      <div ref={topRef} className="concern-done" role="status">
        <CircleCheck size={30} aria-hidden="true" />
        <h2>Report sent</h2>
        <p>
          Your reference is <strong>{reference}</strong>. Keep it in case you need to follow up. If we need more details,
          we&rsquo;ll write to <strong>{form.email}</strong>.
        </p>
        <div className="concern-done-actions">
          <button type="button" className="button button-secondary" onClick={startOver}>Send another report</button>
          <Link href={signedIn ? "/dashboard" : "/"} className="button button-primary">
            {signedIn ? "Back to Braidwork" : "Back to home"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div ref={topRef} className="concern-anchor">
      <form className="concern-form" onSubmit={submit} noValidate>
        <fieldset className="concern-options">
          <legend>What is this about?</legend>
          {CATEGORIES.map(({ key, icon: Icon, title, text }) => (
            <label key={key} className={`concern-option${category === key ? " selected" : ""}`}>
              <input type="radio" name="category" value={key} checked={category === key} onChange={() => setCategory(key)} />
              <Icon size={18} aria-hidden="true" />
              <span>
                <b>{title}</b>
                <small>{text}</small>
              </span>
            </label>
          ))}
        </fieldset>

        {category === "account" && (
          <p className="concern-note">
            If you can still sign in, change your password in <Link href="/settings#security">Settings</Link> and choose{" "}
            <em>Sign out everywhere</em> first. Locked out? <Link href="/forgot-password">Reset your password</Link>.
          </p>
        )}
        {category === "privacy" && (
          <p className="concern-note">Send this from the email address on your account, so we can confirm the request is yours.</p>
        )}
        {category === "security" && (
          <p className="concern-note">
            Please read the <a href="#security-guidelines">security research guidelines</a> before you test anything.
          </p>
        )}

        <div className="form-row">
          <div className="field">
            <label htmlFor="concern-name">Your name <span className="concern-optional">(optional)</span></label>
            <input id="concern-name" className="input" autoComplete="name" maxLength={80} value={form.name} onChange={(e) => set("name")(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="concern-email">Email</label>
            <input
              id="concern-email"
              className="input"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder="name@company.com"
              value={form.email}
              onChange={(e) => set("email")(e.target.value)}
            />
          </div>
        </div>
        <p className="field-hint concern-email-hint">We only use this to follow up on your report.</p>

        <div className="field">
          <label htmlFor="concern-subject">Summary</label>
          <input
            id="concern-subject"
            className="input"
            required
            maxLength={120}
            placeholder="One line about what happened"
            value={form.subject}
            onChange={(e) => set("subject")(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="concern-link">Link <span className="concern-optional">(optional)</span></label>
          <input
            id="concern-link"
            className="input"
            type="url"
            inputMode="url"
            maxLength={500}
            placeholder="https://… link to the task, project or post"
            value={form.link}
            onChange={(e) => set("link")(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="concern-details">Details</label>
          <textarea
            id="concern-details"
            className="input concern-details"
            required
            rows={7}
            maxLength={MAX_DETAILS}
            placeholder={chosen?.placeholder ?? "Tell us what happened."}
            value={form.details}
            onChange={(e) => set("details")(e.target.value)}
            aria-describedby="concern-details-count"
          />
          <p className="field-hint concern-count" id="concern-details-count">
            {form.details.length.toLocaleString()} / {MAX_DETAILS.toLocaleString()}
          </p>
        </div>

        {category === "copyright" && (
          <label className="check concern-affirm">
            <input type="checkbox" checked={affirmed} onChange={(e) => setAffirmed(e.target.checked)} />
            <span>
              I believe in good faith that this use is not authorized by the owner, its agent or the law, and the
              information in this report is accurate. I am the owner or allowed to act for the owner.
            </span>
          </label>
        )}

        {error && <p className="auth-error" role="alert">{error}</p>}

        <div className="concern-submit">
          <button type="submit" className="button button-primary button-lg" disabled={busy}>
            {busy ? "Sending…" : "Send report"}
          </button>
          <span>
            By sending this report you agree that we may contact you about it. See our <Link href="/privacy">Privacy Policy</Link>.
          </span>
        </div>
      </form>
    </div>
  );
}
