import { describe, expect, it, vi } from "vitest";

// liveUpdates.ts imports the polyfill at module scope; these tests call only
// pure functions that never touch it.
vi.mock("webextension-polyfill", () => ({ default: {} }));

import {
  FRESH_INSTALL_DELAY_MIN,
  FRESH_INSTALL_JITTER_MIN,
  firstFetchDelayMinutes,
  MIN_REFETCH_INTERVAL_MS,
  manifestSequenceAllowed,
  sha256Hex,
  shouldSkipRefetch,
} from "./liveUpdates";

const HOUR = 60 * 60 * 1000;

describe("shouldSkipRefetch", () => {
  it("does not skip when there is no prior status", () => {
    expect(shouldSkipRefetch(null, Date.now())).toBe(false);
  });

  it("does not skip when the last fetch failed, however recent", () => {
    expect(shouldSkipRefetch({ ok: false, timestamp: Date.now() - 60_000 }, Date.now())).toBe(false);
  });

  it("skips just after a good fetch, but never the next hourly check", () => {
    const now = 1_000_000_000_000;
    expect(shouldSkipRefetch({ ok: true, timestamp: now - 10 * 60_000 }, now)).toBe(true);
    expect(shouldSkipRefetch({ ok: true, timestamp: now - HOUR }, now)).toBe(false);
    expect(MIN_REFETCH_INTERVAL_MS).toBeLessThan(HOUR);
  });
});

describe("sha256Hex", () => {
  it("matches the known SHA-256 of an empty JSON array (the quick-fixes payload)", async () => {
    const bytes = new TextEncoder().encode("[]").buffer;
    expect(await sha256Hex(bytes)).toBe(
      "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
    );
  });

  it("is 64 lowercase hex chars and changes with the input", async () => {
    const a = await sha256Hex(new TextEncoder().encode('["a.com"]').buffer);
    const b = await sha256Hex(new TextEncoder().encode('["b.com"]').buffer);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toBe(b);
  });
});


describe("manifestSequenceAllowed", () => {
  it("accepts the first manifest, sequenced or not", () => {
    expect(manifestSequenceAllowed(null, null)).toBe(true);
    expect(manifestSequenceAllowed(1_791_000_000, null)).toBe(true);
  });

  it("accepts the same or a newer sequence", () => {
    expect(manifestSequenceAllowed(1_791_000_000, 1_791_000_000)).toBe(true);
    expect(manifestSequenceAllowed(1_791_000_500, 1_791_000_000)).toBe(true);
  });

  it("refuses an older signed manifest replayed by the host", () => {
    expect(manifestSequenceAllowed(1_790_000_000, 1_791_000_000)).toBe(false);
  });

  it("refuses an unsequenced manifest once a sequenced one was applied", () => {
    expect(manifestSequenceAllowed(null, 1_791_000_000)).toBe(false);
  });
});

describe("firstFetchDelayMinutes", () => {
  it("fetches a fresh install's daily lists within a few minutes", () => {
    expect(firstFetchDelayMinutes(false, 0)).toBe(FRESH_INSTALL_DELAY_MIN);
    expect(firstFetchDelayMinutes(false, 0.999)).toBeLessThan(FRESH_INSTALL_DELAY_MIN + FRESH_INSTALL_JITTER_MIN);
    expect(FRESH_INSTALL_DELAY_MIN + FRESH_INSTALL_JITTER_MIN).toBeLessThanOrEqual(5);
  });
  it("spreads a copy that already has lists over the hour", () => {
    expect(firstFetchDelayMinutes(true, 0)).toBe(5);
    expect(firstFetchDelayMinutes(true, 1)).toBe(60);
  });
});
