import { describe, expect, it } from "vitest";
import { blocksPage, isSecurityRule, scorecard } from "./phishScore.mjs";

describe("phish scorecard", () => {
  const actions = { "phishing-urls-1/1": "block", "_dynamic/9": "redirect", "allow/2": "allow" };
  const actionOf = (set, id) => actions[`${set}/${id}`];
  it("counts block and warning redirects, not allow rules", () => {
    expect(blocksPage([{ rulesetId: "phishing-urls-1", ruleId: 1 }], actionOf)).toBe(true);
    expect(blocksPage([{ rulesetId: "_dynamic", ruleId: 9 }], actionOf)).toBe(true);
    expect(blocksPage([{ rulesetId: "allow", ruleId: 2 }], actionOf)).toBe(false);
    expect(blocksPage([], actionOf)).toBe(false);
  });
  it("tells the security lists from ad and tracker lists", () => {
    expect(isSecurityRule("ruleset_phishing-urls-2", 5)).toBe(true);
    expect(isSecurityRule("ruleset_scam-blocklist", 5)).toBe(true);
    expect(isSecurityRule("ruleset_ads-1", 5)).toBe(false);
    expect(isSecurityRule("_dynamic", 930_001)).toBe(true);
    expect(isSecurityRule("_dynamic", 935_000)).toBe(true);
    expect(isSecurityRule("_dynamic", 5)).toBe(false);
  });
  it("gives catch rate and names false alarms", () => {
    const s = scorecard(
      [{ url: "a", blocked: true }, { url: "b", blocked: false }, { url: "c", blocked: true }],
      [{ url: "https://ok.com/", security: false }, { url: "https://ad.com/", security: false }, { url: "https://bad.com/", security: true }]
    );
    expect(s).toEqual({ phish: 3, caught: 2, catchPct: 66.7, normal: 3, falseAlarms: 1, falseAlarmUrls: ["https://bad.com/"] });
  });
});
