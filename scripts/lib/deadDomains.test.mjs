import { describe, expect, it } from "vitest";
import { answersTrustworthy, dropDead, nextDeadState } from "./deadDomains.mjs";

describe("dead-domain pruning", () => {
  it("keeps the first day a host was seen dead, forgets it once alive, holds it through a failed lookup", () => {
    const answers = new Map([["a.example", "dead"], ["b.example", "dead"], ["c.example", "alive"], ["d.example", "unknown"], ["e.example", "unknown"]]);
    const before = { "a.example": "2026-12-01", "c.example": "2026-12-01", "d.example": "2026-12-02" };
    expect(nextDeadState(before, answers, "2026-12-19")).toEqual({ "a.example": "2026-12-01", "b.example": "2026-12-19", "d.example": "2026-12-02" });
  });
  it("drops only hosts dead for 14 days or more", () => {
    const state = { "old.example": "2026-12-05", "new.example": "2026-12-06" };
    expect(dropDead(["old.example", "new.example", "live.example"], state, "2026-12-19")).toEqual(["new.example", "live.example"]);
  });
  it("ignores a run that looks like a broken resolver", () => {
    const many = (answer, n) => Array.from({ length: n }, (_, i) => [`h${answer}${i}.example`, answer]);
    expect(answersTrustworthy(new Map([...many("alive", 50), ...many("dead", 45), ...many("unknown", 5)]))).toBe(true);
    expect(answersTrustworthy(new Map([...many("alive", 5), ...many("dead", 95)]))).toBe(false);
    expect(answersTrustworthy(new Map([...many("alive", 50), ...many("unknown", 50)]))).toBe(false);
  });
});
