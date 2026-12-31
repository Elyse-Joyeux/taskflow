import { describe, expect, it } from "vitest";
import { ageProblem, MIN_AGE } from "./policy.js";

const today = new Date(Date.UTC(2026, 11, 31));

describe("ageProblem", () => {
  it("accepts someone who turned the minimum age today", () => {
    expect(ageProblem(`${2026 - MIN_AGE}-12-31`, today)).toBeNull();
  });

  it("rejects someone whose birthday is tomorrow", () => {
    const dayBefore = new Date(Date.UTC(2026, 11, 30));
    expect(ageProblem(`${2026 - MIN_AGE}-12-31`, dayBefore)?.underAge).toBe(true);
  });

  it("rejects missing, impossible and future dates without calling them under age", () => {
    for (const value of [undefined, "", "31/12/2000", "2001-02-29", "2027-01-01", "1890-01-01"]) {
      const result = ageProblem(value, today);
      expect(result).not.toBeNull();
      expect(result?.underAge).toBe(false);
    }
  });

  it("flags children as under age", () => {
    expect(ageProblem("2015-06-01", today)).toEqual({ error: `You need to be ${MIN_AGE} or older to use Braidwork.`, underAge: true });
  });
});
