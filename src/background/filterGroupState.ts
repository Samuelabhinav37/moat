// Pure logic pulled out of filterGroups.ts (which imports
// webextension-polyfill and throws on import outside a real extension
// context) so it's testable without a browser environment.
import type { Settings } from "../types";
import { isGroupOn } from "../shared/filterPresets.ts";

/** Master switch off -> every toggleable list off; otherwise each list's own override, defaulting to on (see isGroupOn). */
export function effectiveFilterGroupState(
  masterEnabled: boolean,
  filterGroups: Settings["filterGroups"],
  groups: string[]
): Record<string, boolean> {
  return Object.fromEntries(groups.map((group) => [group, masterEnabled && isGroupOn(filterGroups, group)]));
}

export interface FilterListInfo {
  group: string;
  category: string;
  ruleCount: number;
}

/** Which lists matter most when the browser can't hold every list the
 * user turned on (Chrome lends each extension rules from a pool every
 * extension shares, and guarantees only 30,000; Firefox allows 30,000).
 * Most important first:
 *  - Scam and badware first: small, and Moat is there to keep people off
 *    dangerous sites as much as to hide ads. Until 0.11.410 ads came first,
 *    so turning a list back on with the pool full dropped the security
 *    lists instead (user test finding 2).
 *  - The bundled malware and phishing lists next, ahead of ads, unless the
 *    daily security lists already hold the same kind of domains
 *    (`coveredByDailyLists`). Those arrive as dynamic rules, which don't use
 *    this budget (liveSecurityRules.ts keeps them on for any list the user
 *    turned on, even when its bundled ruleset doesn't fit), so dropping the
 *    bundled copy then drops no protection, and it waits until after oisd.
 *  - Ads, trackers, pop-ups, link tracking, oisd.
 *  - Annoyance lists last.
 * Groups not named here follow, security before ads before annoyance. */
const ALWAYS_FIRST = ["privacy-headers", "scam", "badware"];
/** Bundled security lists the daily lists can stand in for (shared/liveSecurity.ts). */
export const DEFERRABLE_SECURITY = ["malicious-urls", "phishing-urls"] as const;
const AFTER_ADS = ["ads", "trackers", "tracker-cookies", "popups", "url-tracking", "oisd"];
const LAST = ["cookie-notices", "annoyances", "social-widgets"];
const CATEGORY_RANK: Record<string, number> = { security: 0, ads: 1, annoyance: 2 };

function importance(coveredByDailyLists: ReadonlySet<string>): string[] {
  const deferred = DEFERRABLE_SECURITY.filter((group) => coveredByDailyLists.has(group));
  const first = DEFERRABLE_SECURITY.filter((group) => !coveredByDailyLists.has(group));
  return [...ALWAYS_FIRST, ...first, ...AFTER_ADS, ...deferred, ...LAST];
}

/** The groups a user wants on, most important first. Only reorders. */
export function orderGroupsByImportance(wantOn: FilterListInfo[], coveredByDailyLists: ReadonlySet<string> = new Set()): string[] {
  const order = importance(coveredByDailyLists);
  const rank = (list: FilterListInfo): number => {
    const i = order.indexOf(list.group);
    return i !== -1 ? i : order.length + (CATEGORY_RANK[list.category] ?? 1);
  };
  return [...wantOn].sort((a, b) => rank(a) - rank(b)).map((list) => list.group);
}

/** What fits in `limit` rules: take the lists most important first and skip
 * any that doesn't fit, so one big list can't push out several smaller
 * ones. The same choice filterGroups.ts makes against the real browser;
 * scripts/validate-rules.mjs uses this to check the Firefox default. */
export function fillByImportance(
  wantOn: FilterListInfo[],
  limit: number,
  coveredByDailyLists: ReadonlySet<string> = new Set()
): { kept: string[]; dropped: string[] } {
  const byGroup = new Map(wantOn.map((list) => [list.group, list]));
  const kept: string[] = [];
  const dropped: string[] = [];
  let used = 0;
  for (const group of orderGroupsByImportance(wantOn, coveredByDailyLists)) {
    const rules = byGroup.get(group)!.ruleCount;
    if (used + rules <= limit) {
      kept.push(group);
      used += rules;
    } else {
      dropped.push(group);
    }
  }
  return { kept, dropped };
}

/** How many static rules a set of filter-group choices really turns on,
 * counting every ruleset in the manifest -- including a group the choices
 * don't mention, which effectiveFilterGroupState treats as on. That gap is
 * how oisd ended up on in every preset, uncounted, until 0.11.130.
 * scripts/validate-rules.mjs uses this to fail the build when the
 * fresh-install preset no longer fits Chrome's static-rule limit. */
export function enabledRuleCount(
  entries: ReadonlyArray<{ group: string; ruleCount: number }>,
  filterGroups: Settings["filterGroups"]
): number {
  const state = effectiveFilterGroupState(
    true,
    filterGroups,
    entries.map((entry) => entry.group)
  );
  return entries.filter((entry) => state[entry.group]).reduce((sum, entry) => sum + entry.ruleCount, 0);
}
