import { describe, expect, it } from "vitest";
import { median, perfVerdict, soakVerdict } from "./perfVerdict.mjs";

const budget = { memPct: 10, cpuPct: 5, workerAsleepGapPts: 10, soakWarmupMin: 30, soakGrowthPct: 15 };
const run = (memMB, cpuS = 70, workerAsleepPct = 100) => ({ memMB, cpuS, workerAsleepPct });

describe("perfVerdict", () => {
  it("passes when Moat is inside every budget", () => {
    expect(perfVerdict([run(3600, 72, 95)], [run(3500, 70)], budget)).toEqual([]);
  });

  it("compares medians, so one bad round doesn't fail it", () => {
    expect(perfVerdict([run(3600), run(9000), run(3500)], [run(3500), run(3500), run(3500)], budget)).toEqual([]);
  });

  it("names each broken budget", () => {
    expect(perfVerdict([run(4100, 80, 10)], [run(3500, 70)], budget)).toEqual([
      "memory 4100 MB is 17% over 3500 MB (budget 10%)",
      "CPU 80.0 s is 14% over 70.0 s (budget 5%)",
      "worker asleep 10% of the time vs 100% (budget 10 points less)",
    ]);
  });
});

describe("median", () => {
  it("handles odd and even counts", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });
});

describe("soakVerdict", () => {
  const s = (min, memMB) => ({ min, memMB });
  it("ignores growth during warm-up", () => {
    expect(soakVerdict([s(0, 1000), s(30, 3000), s(240, 3300)], budget)).toEqual([]);
  });
  it("flags steady growth after warm-up", () => {
    expect(soakVerdict([s(0, 1000), s(30, 3000), s(240, 4000)], budget)).toEqual([
      "memory grew 33% (3000 -> 4000 MB) after warm-up (budget 15%)",
    ]);
  });
  it("says when the run is too short", () => {
    expect(soakVerdict([s(0, 1000), s(10, 1100)], budget)).toEqual(["soak too short to judge"]);
  });
});
