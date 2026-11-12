import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, type Settings } from "../types";
import { siteFixLevel, sitesFixedTo } from "./siteFixes";
import { effectiveValue } from "./perSiteOverrides";
import { buildSiteFixRule } from "../background/customRules";
import { QUICK_FIX_PRIORITY, LOOKALIKE_PRIORITY } from "./rulePriorities";

const settings = (patch: Partial<Settings>): Settings => ({ ...DEFAULT_SETTINGS, ...patch });

describe("site fixes", () => {
  it("reads a site's step from itself or its nearest parent", () => {
    const s = settings({ siteFixes: { "example.com": 1, "app.example.com": 3 } });
    expect(siteFixLevel(s, "app.example.com")).toBe(3);
    expect(siteFixLevel(s, "www.example.com")).toBe(1);
    expect(siteFixLevel(s, "other.com")).toBe(0);
    expect(sitesFixedTo(s, 2)).toEqual(["app.example.com"]);
  });

  it("turns page protections off from step 2, unless the site has its own choice", () => {
    const s = settings({ fingerprintResistance: true, cookieBannerAutoReject: true, siteFixes: { "a.com": 1, "b.com": 2 } });
    expect(effectiveValue(s, "a.com", "fingerprintResistance")).toBe(true);
    expect(effectiveValue(s, "b.com", "fingerprintResistance")).toBe(false);
    expect(effectiveValue(s, "b.com", "cookieBannerAutoReject")).toBe(false);
    const own = { ...s, perSiteOverrides: { "b.com": { fingerprintResistance: true } } };
    expect(effectiveValue(own, "b.com", "fingerprintResistance")).toBe(true);
  });

  it("step 3 lets the site's pages load everything, below the lookalike warning", () => {
    expect(buildSiteFixRule([])).toBeNull();
    const rule = buildSiteFixRule(["shop.example", "not a host"])!;
    expect(rule.action.type).toBe("allowAllRequests");
    expect(rule.condition.requestDomains).toEqual(["shop.example"]);
    expect(rule.priority).toBeGreaterThan(QUICK_FIX_PRIORITY);
    expect(rule.priority).toBeLessThan(LOOKALIKE_PRIORITY);
  });
});
