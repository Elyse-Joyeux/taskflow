// Mirrors backend/src/policy.ts. The server makes the real decision; this only
// saves a round trip and keeps the sign-up screen from being retried right away.
export const MIN_AGE = 16;

export type BirthDate = { year: string; month: string; day: string };
export const EMPTY_BIRTH_DATE: BirthDate = { year: "", month: "", day: "" };

export function daysInMonth(year: string, month: string) {
  if (!month) return 31;
  return new Date(Date.UTC(Number(year) || 2000, Number(month), 0)).getUTCDate();
}

// YYYY-MM-DD, or "" until all three parts are chosen.
export function toIsoDate({ year, month, day }: BirthDate) {
  if (!year || !month || !day) return "";
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

export function ageOn(iso: string, today = new Date()) {
  const [year, month, day] = iso.split("-").map(Number);
  let age = today.getFullYear() - year;
  if (today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)) age -= 1;
  return age;
}

// After an under-age answer, sign-up stays closed in this browser for a day so
// the form can't simply be filled in again with a different year.
const BLOCK_KEY = "tf_age_block";
const BLOCK_MS = 24 * 60 * 60 * 1000;

export function signupBlocked() {
  if (typeof window === "undefined") return false;
  const until = Number(localStorage.getItem(BLOCK_KEY) ?? 0);
  if (until > Date.now()) return true;
  if (until) localStorage.removeItem(BLOCK_KEY);
  return false;
}

export function blockSignup() {
  localStorage.setItem(BLOCK_KEY, String(Date.now() + BLOCK_MS));
}
