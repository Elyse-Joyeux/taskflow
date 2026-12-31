// The date shown at the top of /terms. Change it when the terms change, and
// every account is asked to accept the new version the next time it opens the app.
export const TERMS_VERSION = "2026-12-31";

// Minimum age from the Terms of Service.
export const MIN_AGE = 16;

export type AgeProblem = { error: string; underAge: boolean };

// Checks a YYYY-MM-DD date of birth against MIN_AGE. Returns null when the person
// is old enough. Callers only record that the check passed; the date is not stored.
export function ageProblem(value: unknown, today = new Date()): AgeProblem | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? "").trim());
  if (!match) return { error: "Enter your date of birth", underAge: false };
  const [year, month, day] = match.slice(1).map(Number);
  const birth = new Date(Date.UTC(year, month - 1, day));
  const valid = birth.getUTCFullYear() === year && birth.getUTCMonth() === month - 1 && birth.getUTCDate() === day;
  const now = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  if (!valid || birth > now) return { error: "Enter a real date of birth", underAge: false };

  let age = now.getUTCFullYear() - year;
  const beforeBirthday = now.getUTCMonth() < month - 1 || (now.getUTCMonth() === month - 1 && now.getUTCDate() < day);
  if (beforeBirthday) age -= 1;
  if (age > 120) return { error: "Enter a real date of birth", underAge: false };
  if (age < MIN_AGE) return { error: `You need to be ${MIN_AGE} or older to use Braidwork.`, underAge: true };
  return null;
}
