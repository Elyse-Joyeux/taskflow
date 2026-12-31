"use client";

import { daysInMonth, type BirthDate } from "@/lib/age";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Three selects rather than a date input: easier to reach a birth year on a
// phone, and the same on every browser.
export default function BirthDateField({
  value,
  onChange,
  id = "dob",
  hint = "Used once to check your age. We don’t keep it.",
}: {
  value: BirthDate;
  onChange: (value: BirthDate) => void;
  id?: string;
  hint?: string;
}) {
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 121 }, (_, i) => String(thisYear - i));
  const maxDay = daysInMonth(value.year, value.month);
  const set = (part: Partial<BirthDate>) => {
    const next = { ...value, ...part };
    if (Number(next.day) > daysInMonth(next.year, next.month)) next.day = "";
    onChange(next);
  };

  return (
    <fieldset className="field dob-field" aria-describedby={`${id}-hint`}>
      <legend>Date of birth</legend>
      <div className="dob-row">
        <label className="sr-only" htmlFor={`${id}-month`}>Month</label>
        <select id={`${id}-month`} className="input" autoComplete="bday-month" value={value.month} onChange={(e) => set({ month: e.target.value })}>
          <option value="">Month</option>
          {MONTHS.map((name, i) => <option key={name} value={String(i + 1)}>{name}</option>)}
        </select>
        <label className="sr-only" htmlFor={`${id}-day`}>Day</label>
        <select id={`${id}-day`} className="input" autoComplete="bday-day" value={value.day} onChange={(e) => set({ day: e.target.value })}>
          <option value="">Day</option>
          {Array.from({ length: maxDay }, (_, i) => <option key={i} value={String(i + 1)}>{i + 1}</option>)}
        </select>
        <label className="sr-only" htmlFor={`${id}-year`}>Year</label>
        <select id={`${id}-year`} className="input" autoComplete="bday-year" value={value.year} onChange={(e) => set({ year: e.target.value })}>
          <option value="">Year</option>
          {years.map((year) => <option key={year} value={year}>{year}</option>)}
        </select>
      </div>
      <p className="field-hint" id={`${id}-hint`}>{hint}</p>
    </fieldset>
  );
}
