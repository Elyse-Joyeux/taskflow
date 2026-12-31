"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { Check, Eye, EyeOff, Lock, TriangleAlert } from "lucide-react";

// Keep in sync with passwordProblem() in backend/src/index.ts.
export const PASSWORD_RULES = [
  { key: "length", label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { key: "letter", label: "Contains a letter", test: (p: string) => /[A-Za-z]/.test(p) },
  { key: "number", label: "Contains a number", test: (p: string) => /\d/.test(p) },
] as const;

export function passwordIsValid(password: string) {
  return PASSWORD_RULES.every((rule) => rule.test(password)) && new TextEncoder().encode(password).length <= 72;
}

function strength(password: string) {
  let score = PASSWORD_RULES.filter((rule) => rule.test(password)).length;
  if (password.length >= 12) score += 1;
  if (/[^A-Za-z0-9]/.test(password) && /[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  return Math.min(4, Math.max(0, score - 1));
}
const STRENGTH_LABEL = ["Too weak", "Weak", "Fair", "Good", "Strong"];

export default function PasswordField({
  label = "Password",
  value,
  onChange,
  autoComplete,
  placeholder,
  showRules = false,
  required = true,
  autoFocus = false,
  name = "password",
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  placeholder?: string;
  showRules?: boolean;
  required?: boolean;
  autoFocus?: boolean;
  name?: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const checkCaps = (e: KeyboardEvent<HTMLInputElement>) => setCapsLock(e.getModifierState?.("CapsLock") ?? false);
  const score = strength(value);

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field-control">
        <Lock size={17} className="field-icon" aria-hidden="true" />
        <input
          id={id}
          name={name}
          className="input"
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required={required}
          autoFocus={autoFocus}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={checkCaps}
          onKeyUp={checkCaps}
          aria-describedby={showRules ? `${id}-rules` : undefined}
        />
        <button
          type="button"
          className="field-toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      {capsLock && (
        <p className="field-hint warn"><TriangleAlert size={13} aria-hidden="true" /> Caps Lock is on</p>
      )}
      {showRules && (
        <div id={`${id}-rules`} className="pw-meter" aria-live="polite">
          <div className="pw-bars" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={value && i < Math.max(1, score) ? `on s${score}` : ""} />
            ))}
          </div>
          {value && <span className={`pw-label s${score}`}>{STRENGTH_LABEL[score]}</span>}
          <ul className="pw-rules">
            {PASSWORD_RULES.map((rule) => {
              const ok = rule.test(value);
              return (
                <li key={rule.key} className={ok ? "ok" : ""}>
                  <Check size={13} aria-hidden="true" /> {rule.label}
                  <span className="sr-only">{ok ? "(met)" : "(not met)"}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
