// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { buildGauge, buildTiles, busiestWeekday, change, niceMax } from "./dashboardView";

const t = (_key: string, fallback: string) => fallback;

describe("dashboard numbers", () => {
  it("rounds the chart's top line up", () => {
    expect(niceMax(1704)).toBe(2000);
    expect(niceMax(39)).toBe(50);
    expect(niceMax(0)).toBe(4);
    expect(niceMax(100)).toBe(100);
  });

  it("compares only when there was an earlier figure", () => {
    expect(change(4046, 2190)).toBe(85);
    expect(change(50, 100)).toBe(-50);
    expect(change(5, undefined)).toBeNull();
    expect(change(5, 0)).toBeNull();
  });

  it("names the weekday with the most on average", () => {
    // Ends Sunday 2024-01-14, so index 3 of 7 is a Thursday (4).
    expect(busiestWeekday([0, 0, 0, 9, 1, 0, 0], new Date(2024, 0, 14))).toBe(4);
    expect(busiestWeekday([0, 0, 0], new Date(2024, 0, 14))).toBeNull();
  });
});

describe("buildTiles", () => {
  it("shows a neutral change, a calm zero, and reports the picked tile", () => {
    let picked = -1;
    const open = () => {};
    const row = buildTiles(
      document,
      [
        { name: "Blocked", days: [10, 20], before: 15, open, openLabel: "Open" },
        { name: "Dangerous pages", days: [0, 0], before: 2, calm: "Nothing stopped", open, openLabel: "Open" },
      ],
      0,
      2,
      t,
      (i) => (picked = i)
    );
    const tiles = row.querySelectorAll(".db-tile");
    expect(tiles[0]!.querySelector(".db-num")?.textContent).toBe("30");
    expect(tiles[0]!.querySelector(".db-badge")?.textContent).toBe("↑ 100%");
    expect(tiles[1]!.querySelector(".db-foot")?.textContent).toBe("Nothing stopped");
    row.querySelectorAll<HTMLButtonElement>(".db-pick")[1]!.click();
    expect(picked).toBe(1);
  });
});

describe("buildGauge", () => {
  it("shares all 26 bars out by count and totals the parts", () => {
    const gauge = buildGauge(document, [{ label: "Ads", count: 3 }, { label: "Analytics", count: 1 }], "trackers");
    const owners = [...gauge.querySelectorAll("line")].map((l) => l.getAttribute("class"));
    expect(owners.filter((c) => c === "db-g1")).toHaveLength(20);
    expect(owners.filter((c) => c === "db-g2")).toHaveLength(6);
    expect(gauge.querySelector(".db-g-num")?.textContent).toBe("4");
  });
});
