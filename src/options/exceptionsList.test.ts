import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../types";
import { exceptionSites, siteNote } from "./exceptionsList";

const t = { states: { paused: "Paused", block: "Always blocked", allow: "Never blocked" }, hidden: (n: number) => `${n} hidden`, changed: "Changed" };

describe("exceptionSites", () => {
  it("lists a site fixed from Moat's icon, with its step", () => {
    const sites = exceptionSites({ ...DEFAULT_SETTINGS, siteFixes: { "shop.example": 2 }, disabledSites: ["paused.example"] }, () => null);
    expect(sites.find((s) => s.hostname === "shop.example")).toMatchObject({ state: "protected", fixed: 2 });
    expect(sites.find((s) => s.hostname === "paused.example")!.fixed).toBe(0);
  });

  it("lists hosts allowed on a site", () => {
    const [site] = exceptionSites({ ...DEFAULT_SETTINGS, siteAllows: { "shop.example": ["cdn.example"] } }, () => null);
    expect(site).toMatchObject({ hostname: "shop.example", allowed: ["cdn.example"] });
  });
});

describe("siteNote", () => {
  it("names the state first, then hidden parts, then any other change", () => {
    const sites = exceptionSites(
      {
        ...DEFAULT_SETTINGS,
        customBlockedDomains: ["bad.example"],
        customCosmeticRules: { "news.example": [".a", ".b"], "bad.example": [".c"] },
        siteFixes: { "shop.example": 1 },
      },
      () => null
    );
    const note = (h: string) => siteNote(sites.find((s) => s.hostname === h)!, t);
    expect(note("bad.example")).toBe("Always blocked");
    expect(note("news.example")).toBe("2 hidden");
    expect(note("shop.example")).toBe("Changed");
  });
});
