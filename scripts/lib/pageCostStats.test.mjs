import { describe, expect, it } from "vitest";
import { diffInterval, median, quantile } from "./pageCostStats.mjs";

describe("pageCostStats", () => {
  it("takes medians and quantiles, ignoring missing values", () => {
    expect(median([3, 1, 2, NaN])).toBe(2);
    expect(quantile([0, 10], 0.75)).toBe(7.5);
    expect(median([])).toBeNaN();
  });
  it("calls a clear gap real and noise not", () => {
    const a = [100, 102, 98, 101, 99, 103, 97, 100];
    const slow = diffInterval(a, a.map((x) => x + 50));
    expect(slow.diff).toBe(50);
    expect(slow.low).toBeGreaterThan(0);
    const same = diffInterval(a, [...a].reverse());
    expect(same.low).toBeLessThanOrEqual(0);
    expect(same.high).toBeGreaterThanOrEqual(0);
  });
});
