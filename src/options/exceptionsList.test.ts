import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../types";
import { exceptionSites, matchesFilter } from "./exceptionsList";

describe("exceptions list", () => {
  it("lists a site fixed from Moat's icon, with its step", () => {
    const sites = exceptionSites({ ...DEFAULT_SETTINGS, siteFixes: { "shop.example": 2 }, disabledSites: ["paused.example"] }, () => null);
    const fixed = sites.find((s) => s.hostname === "shop.example")!;
    expect(fixed).toMatchObject({ state: "protected", fixed: 2 });
    expect(matchesFilter(fixed, "hidden")).toBe(true);
    expect(sites.find((s) => s.hostname === "paused.example")!.fixed).toBe(0);
  });
});

describe("exceptions list allows", () => {
  it("lists hosts allowed on a site", () => {
    const [site] = exceptionSites({ ...DEFAULT_SETTINGS, siteAllows: { "shop.example": ["cdn.example"] } }, () => null);
    expect(site).toMatchObject({ hostname: "shop.example", allowed: ["cdn.example"] });
    expect(matchesFilter(site!, "hidden")).toBe(true);
  });
});
