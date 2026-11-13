import { describe, expect, it } from "vitest";
import { toSent, unsent, validateTroubleBatch } from "./troubleSignal";
import type { TroubleEntry } from "./troubleState";

const entry = (patch: Partial<TroubleEntry> = {}): TroubleEntry => ({ site: "shop.com", signal: "pause", at: 1000, v: "0.11.321", blocked: ["cdn.example"], ...patch });
const batch = (entries: unknown[]) => ({ v: 1, moatVersion: "0.11.321", browser: "Chrome 157", entries });

describe("trouble batches", () => {
  it("sends only the listed fields, never the time or version of each moment", () => {
    expect(toSent(entry({ slow: true, step: 2 }))).toEqual({ site: "shop.com", signal: "pause", step: 2, slow: true, blocked: ["cdn.example"] });
  });

  it("accepts a well-formed batch", () => {
    const result = validateTroubleBatch(batch([toSent(entry()), toSent(entry({ signal: "hide", selector: "#ad", blocked: [] }))]));
    expect(result.ok).toBe(true);
  });

  it("refuses addresses, unknown signals and oversized batches", () => {
    expect(validateTroubleBatch(batch([{ ...toSent(entry()), site: "https://shop.com/cart" }])).ok).toBe(false);
    expect(validateTroubleBatch(batch([{ ...toSent(entry()), blocked: ["cdn.example/path"] }])).ok).toBe(false);
    expect(validateTroubleBatch(batch([{ ...toSent(entry()), signal: "visit" }])).ok).toBe(false);
    expect(validateTroubleBatch(batch(Array.from({ length: 51 }, () => toSent(entry())))).ok).toBe(false);
    expect(validateTroubleBatch(batch([])).ok).toBe(false);
  });

  it("drops fields it doesn't know", () => {
    const result = validateTroubleBatch(batch([{ ...toSent(entry()), url: "https://shop.com/secret" }]));
    expect(result.ok && result.batch.entries[0]).not.toHaveProperty("url");
  });
});

describe("unsent", () => {
  it("sends what's new since the last send", () => {
    const log = [entry({ at: 10 }), entry({ at: 20 }), entry({ at: 30 })];
    expect(unsent(log, 20, 100).map((e) => e.at)).toEqual([30]);
  });

  it("on the first send, only the last half hour", () => {
    const now = 10 * 3_600_000;
    const log = [entry({ at: now - 3_600_000 }), entry({ at: now - 60_000 })];
    expect(unsent(log, undefined, now).map((e) => e.at)).toEqual([now - 60_000]);
  });
});
