import { describe, expect, it } from "vitest";
import {
  BUNDLED_NON_SECURITY_MAX_PRIORITY,
  ENTERPRISE_PRIORITY,
  LOOKALIKE_PRIORITY,
  NEVER_BLOCK_PRIORITY,
  PAUSE_PRIORITY,
  QUICK_FIX_PRIORITY,
  SECURITY_PRIORITY_OFFSET,
  USER_PROCEED_PRIORITY,
} from "./rulePriorities";

// AdGuard's converter gives its own rules at most this priority; the bundled
// security lists are shifted up by SECURITY_PRIORITY_OFFSET from there.
const ADGUARD_MAX_PRIORITY = 1_100_201;

describe("priority bands", () => {
  it("keep the order the header comment promises", () => {
    const bands = [
      ["bundled ads and trackers", ADGUARD_MAX_PRIORITY],
      ["bundled max", BUNDLED_NON_SECURITY_MAX_PRIORITY],
      ["lookalike warning", LOOKALIKE_PRIORITY],
      ["never block", NEVER_BLOCK_PRIORITY],
      ["pause", PAUSE_PRIORITY],
      ["lowest bundled security", SECURITY_PRIORITY_OFFSET + 1],
      ["highest bundled security", SECURITY_PRIORITY_OFFSET + ADGUARD_MAX_PRIORITY],
      ["open anyway", USER_PROCEED_PRIORITY],
      ["enterprise", ENTERPRISE_PRIORITY],
    ] as const;
    bands.slice(1).forEach(([name, priority], i) => {
      const [belowName, below] = bands[i]!;
      expect(priority, `${name} above ${belowName}`).toBeGreaterThan(below);
    });
  });

  it("let a quick fix reach the top of the bundled band but not the lookalike warning", () => {
    expect(QUICK_FIX_PRIORITY).toBeGreaterThan(ADGUARD_MAX_PRIORITY);
    expect(QUICK_FIX_PRIORITY).toBeLessThanOrEqual(BUNDLED_NON_SECURITY_MAX_PRIORITY);
    expect(QUICK_FIX_PRIORITY).toBeLessThan(LOOKALIKE_PRIORITY);
  });
});
