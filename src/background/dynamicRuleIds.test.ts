// Every writer of dynamic rules removes its own whole id range before adding
// (removeRuleIds: allXRuleIds()), so two ranges that overlap would quietly
// delete each other's rules: a live list update could wipe your "Never
// block" sites, or the other way round. Nothing else checks this.
import { describe, expect, it, vi } from "vitest";

vi.mock("webextension-polyfill", () => ({ default: {} }));

const custom = await import("./customRules");
const { allQuickFixRuleIds } = await import("./quickFixRules");
const { allCnameDohBlockRuleIds } = await import("./cnameUncloakDoh");
const { allLiveDynamicRuleIds } = await import("./liveRedirectRules");
const { allLiveSecurityRuleIds } = await import("./liveSecurityRules");
const { allAthenaPolicyRuleIds } = await import("./athenaPolicyRules");
const { SITE_EXCEPTION_ID_START } = await import("./siteExceptionRules");
const { LOOKALIKE_RULE_ID } = await import("../shared/liveLookalikes");
const { LIVE_AD_ID_START, MAX_LIVE_AD_RULES } = await import("../shared/liveAds");

const owners: Record<string, number[]> = {
  "custom block": custom.allCustomBlockRuleIds(),
  "custom allow": custom.allCustomAllowRuleIds(),
  pause: [custom.PAUSE_RULE_ID],
  "site fix": [custom.SITE_FIX_RULE_ID],
  "site allow": custom.allSiteAllowRuleIds(),
  "managed block": custom.allManagedBlockRuleIds(),
  "live redirects": allLiveDynamicRuleIds(),
  "live security": allLiveSecurityRuleIds(),
  lookalikes: [LOOKALIKE_RULE_ID],
  "live ads": Array.from({ length: MAX_LIVE_AD_RULES }, (_, i) => LIVE_AD_ID_START + i),
  "site exceptions": [SITE_EXCEPTION_ID_START],
  "quick fixes": allQuickFixRuleIds(),
  athena: allAthenaPolicyRuleIds(),
  "cname doh": allCnameDohBlockRuleIds(),
};

describe("dynamic rule ids", () => {
  it("give every writer its own range", () => {
    const ownerOf = new Map<number, string>();
    const clashes: string[] = [];
    for (const [owner, ids] of Object.entries(owners)) {
      expect(ids.length, owner).toBeGreaterThan(0);
      for (const id of ids) {
        expect(Number.isInteger(id) && id >= 1, `${owner} id ${id}`).toBe(true);
        const other = ownerOf.get(id);
        if (other && other !== owner) clashes.push(`${id}: ${other} and ${owner}`);
        ownerOf.set(id, owner);
      }
    }
    expect(clashes).toEqual([]);
  });
});
