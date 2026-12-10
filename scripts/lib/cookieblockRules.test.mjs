import { describe, expect, it } from "vitest";
import { buildCookieblockRules, COOKIEBLOCK_ALLOW_PRIORITY, COOKIEBLOCK_STRIP_PRIORITY } from "./cookieblockRules.mjs";
import { QUICK_FIX_PRIORITY } from "../../src/shared/rulePriorities.ts";
const SAME_COMPANY_PRIORITY = QUICK_FIX_PRIORITY - 1;

const categories = {
  "sentry-cdn.com": "utilities", "sentry.io": "utilities", "akamaihd.net": "hosting", "intercom.io": "customer_interaction",
  "jwplayer.com": "audio_video_player", "google-analytics.com": "site_analytics", "plausible.io": "utilities",
};
const categoryOf = (host) => {
  const labels = host.split(".");
  for (let i = 0; i < labels.length - 1; i++) if (categories[labels.slice(i).join(".")]) return categories[labels.slice(i).join(".")];
  return null;
};

describe("buildCookieblockRules", () => {
  it("names fraud checks and PayPal, for every request type", () => {
    const { named, rules } = buildCookieblockRules(["beacon.riskified.com"], new Set(), categoryOf);
    expect(named).toEqual(expect.arrayContaining(["paypal.com", "paypalobjects.com", "riskified.com", "signifyd.com"]));
    expect(rules[0].condition.resourceTypes).toEqual(expect.arrayContaining(["xmlhttprequest", "ping", "image", "script"]));
  });

  it("takes page parts with a needed purpose, but only scripts, frames, styles, fonts and media", () => {
    const { parts, rules } = buildCookieblockRules(
      ["browser.sentry-cdn.com", "a.akamaihd.net", "widget.intercom.io", "cdn.jwplayer.com", "www.google-analytics.com", "beacon.riskified.com"],
      new Set(),
      categoryOf
    );
    expect(parts).toEqual(["a.akamaihd.net", "browser.sentry-cdn.com", "cdn.jwplayer.com", "widget.intercom.io"]);
    const types = rules[2].condition.resourceTypes;
    expect(types).toContain("script");
    expect(types).not.toContain("xmlhttprequest");
    expect(types).not.toContain("ping");
    expect(types).not.toContain("image");
  });

  it("leaves ad hosts, telemetry endpoints and analytics products blocked", () => {
    const { parts } = buildCookieblockRules(
      ["ads.akamaihd.net", "x.akamaihd.net", "y.akamaihd.net", "ingest.sentry.io", "stats.intercom.io", "plausible.io", "track2.akamaihd.net", "mkt51.akamaihd.net", "adbmetrics.akamaihd.net", "trackerapi.intercom.io"],
      new Set(["x.akamaihd.net"]),
      categoryOf
    );
    expect(parts).toEqual(["y.akamaihd.net"]);
  });

  it("allows, then strips cookies one priority higher, below the old same-company band", () => {
    const { rules } = buildCookieblockRules(["a.akamaihd.net"], new Set(), categoryOf, 7);
    expect(rules.map((r) => [r.id, r.action.type, r.priority])).toEqual([
      [7, "allow", COOKIEBLOCK_ALLOW_PRIORITY],
      [8, "modifyHeaders", COOKIEBLOCK_STRIP_PRIORITY],
      [9, "allow", COOKIEBLOCK_ALLOW_PRIORITY],
      [10, "modifyHeaders", COOKIEBLOCK_STRIP_PRIORITY],
    ]);
    expect(COOKIEBLOCK_STRIP_PRIORITY).toBe(COOKIEBLOCK_ALLOW_PRIORITY + 1);
    expect(COOKIEBLOCK_STRIP_PRIORITY).toBeLessThan(SAME_COMPANY_PRIORITY);
    for (const rule of rules) {
      expect(rule.condition.domainType).toBe("thirdParty");
      expect(rule.condition.resourceTypes).not.toContain("main_frame");
    }
  });
});
