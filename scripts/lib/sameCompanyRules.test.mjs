import { describe, expect, it } from "vitest";
import { buildSameCompanyRules, SAME_COMPANY_PRIORITY } from "./sameCompanyRules.mjs";
import { QUICK_FIX_PRIORITY } from "../../src/shared/rulePriorities.ts";

// Enough of a public suffix list for registrableDomain().
const psl = { rules: new Set(["com", "net"]), exceptions: new Set() };
const entities = [
  ["google.com", "google-analytics.com", "youtube.com"],
  ["bing.com", "bing.net", "msn.com"],
];

describe("buildSameCompanyRules", () => {
  const rules = buildSameCompanyRules(
    ["www.google-analytics.com", "bat.bing.net", "ads.bing.net", "adservice.google.com", "pixel.bing.net", "smetrics.msn.com", "tracker.example.net"],
    new Set(["pixel.bing.net"]),
    entities,
    psl
  );

  const allowedOn = (host) => rules.find((rule) => rule.condition.requestDomains.includes(host))?.condition.initiatorDomains;

  it("allows a company's trackers on its own sites, one rule per company", () => {
    expect(rules).toHaveLength(2);
    for (const rule of rules) expect(rule.action).toEqual({ type: "allow" });
    expect(allowedOn("www.google-analytics.com")).toEqual(["google-analytics.com", "google.com", "youtube.com"]);
    expect(allowedOn("bat.bing.net")).toEqual(["bing.com", "bing.net", "msn.com"]);
  });

  it("keeps first-party trackers blocked on their own site (third-party requests only)", () => {
    for (const rule of rules) expect(rule.condition.domainType).toBe("thirdParty");
    expect(allowedOn("smetrics.msn.com")).toEqual(["bing.com", "bing.net", "msn.com"]);
  });

  it("leaves out ad hosts and trackers no company owns", () => {
    for (const host of ["ads.bing.net", "adservice.google.com", "pixel.bing.net", "tracker.example.net"]) expect(allowedOn(host)).toBeUndefined();
  });

  it("never covers the page itself, and stays below quick fixes", () => {
    for (const rule of rules) expect(rule.condition.resourceTypes).not.toContain("main_frame");
    expect(SAME_COMPANY_PRIORITY).toBeLessThan(QUICK_FIX_PRIORITY);
    expect(SAME_COMPANY_PRIORITY).toBeGreaterThan(1_100_201);
  });
});
