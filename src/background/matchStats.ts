// Per-tab static-rule breakdown, sourced from declarativeNetRequest's own
// match feedback rather than anything we infer ourselves -- real numbers,
// not estimates. getMatchedRules() is quota-limited (Chrome caps calls per
// interval; see MAX_GETMATCHEDRULES_CALLS_PER_INTERVAL), so this is only
// refreshed once per navigation (see refreshBreakdown's caller in index.ts),
// not per request. Chrome-only: Firefox's declarativeNetRequest feedback
// support lags, so getMatchedRules may simply not exist there -- the catch
// below just leaves the breakdown at zero in that case.
import browser from "webextension-polyfill";
import {
  countedMatches,
  summarizeMatchedRules,
  summarizeMatchesByGroup,
  type AdRules,
  type Breakdown,
  type UncountedRules,
} from "../shared/matchedRuleCategories";
import { summarizeCompanies, type RuleCompanies } from "../shared/matchedRuleCompanies";
import { clearTabFromMaps } from "./tabMapCleanup";
import { loadRulesetManifest } from "./rulesetManifestLoader";

export type { Breakdown };

const EMPTY: Breakdown = { ads: 0, trackers: 0, popups: 0 };
const EMPTY_COMPANIES: Record<string, number> = {};
const EMPTY_GROUPS: Record<string, number> = {};

let companiesCache: RuleCompanies | null = null;

async function loadCompanies(): Promise<RuleCompanies> {
  if (companiesCache) return companiesCache;
  const url = browser.runtime.getURL("rules/rule-companies.json");
  companiesCache = (await (await fetch(url)).json()) as RuleCompanies;
  return companiesCache;
}

let adRulesCache: AdRules | null = null;

async function loadAdRules(): Promise<AdRules> {
  if (adRulesCache) return adRulesCache;
  const url = browser.runtime.getURL("rules/ad-rules.json");
  adRulesCache = (await (await fetch(url)).json()) as AdRules;
  return adRulesCache;
}

let uncountedCache: UncountedRules | null = null;

async function loadUncounted(): Promise<UncountedRules> {
  if (uncountedCache) return uncountedCache;
  const url = browser.runtime.getURL("rules/uncounted-rules.json");
  uncountedCache = (await (await fetch(url)).json()) as UncountedRules;
  return uncountedCache;
}

// The single reference in the whole codebase to this Chrome-only DNR
// feedback global (Firefox doesn't implement it) -- kept in one function
// body, not at module scope, so it tree-shakes cleanly out of bundles that
// don't use it (the options page) and `web-ext lint` only ever flags this
// one line. The guard below and background/index.ts's company-breakdown
// handler both go through this rather than reaching for `chrome.` again.
// getMatchedRules allows 20 calls per 10 minutes outside a user gesture.
// Remember when calls were made, so optional reads (the late refresh) can
// leave room for the ones a person is waiting on (opening the popup).
const QUOTA_WINDOW_MS = 10 * 60 * 1000;
const callTimes: number[] = [];

/** getMatchedRules calls made in the last 10 minutes. */
export function recentMatchedRulesCalls(now = Date.now()): number {
  while (callTimes.length > 0 && now - callTimes[0]! > QUOTA_WINDOW_MS) callTimes.shift();
  return callTimes.length;
}

function matchedRulesApi(): typeof chrome.declarativeNetRequest.getMatchedRules | undefined {
  return chrome.declarativeNetRequest?.getMatchedRules;
}

/** One read of a tab's matches since `minTimeStamp`, for the block page
 * (blockedPage.ts), counted against the same quota. Chrome files a refused
 * page load under no tab (tabId -1), so those come back too. Null where
 * the API is missing (Firefox), the quota is nearly spent (`budget`), or
 * it fails. */
export async function readMatchedRules(
  tabId: number,
  minTimeStamp: number,
  budget: number
): Promise<{ rulesetId: string; ruleId: number; timeStamp: number }[] | null> {
  const getMatchedRules = matchedRulesApi();
  if (!getMatchedRules || recentMatchedRulesCalls() >= budget) return null;
  callTimes.push(Date.now());
  try {
    const { rulesMatchedInfo } = await getMatchedRules({ minTimeStamp });
    return rulesMatchedInfo
      .filter((info) => info.tabId === tabId || info.tabId === -1)
      .map((info) => ({ rulesetId: info.rule.rulesetId, ruleId: info.rule.ruleId, timeStamp: info.timeStamp }));
  } catch {
    return null;
  }
}

const breakdownByTab = new Map<number, Breakdown>();
const companiesByTab = new Map<number, Record<string, number>>();
const groupsByTab = new Map<number, Record<string, number>>();
// When each tab's current page committed. getMatchedRules({ tabId }) alone
// returns the tab's matches from the last few minutes, previous pages
// included (an ad-heavy site's late requests showed up on the example.com
// that replaced it), so the refresh asks only for matches since this.
const pageStartByTab = new Map<number, number>();

export function getBreakdown(tabId: number): Breakdown {
  return breakdownByTab.get(tabId) ?? EMPTY;
}

/** Optional "by company" detail for the popup's collapsed-by-default
 * disclosure -- see src/shared/matchedRuleCompanies.ts. Most blocked
 * requests have no entry (TrackerDB only covers a fraction of the bundled
 * domains), so this is additive, never a replacement for getBreakdown. */
export function getCompanyBreakdown(tabId: number): Record<string, number> {
  return companiesByTab.get(tabId) ?? EMPTY_COMPANIES;
}

/** Same match data as getBreakdown, kept per filter-list group (e.g. "ads",
 * "cookie-notices") instead of collapsed into the 3-bucket breakdown --
 * what the Settings "Filter Lists" tab's "matched n times on this page"
 * line reads. */
export function getGroupBreakdown(tabId: number): Record<string, number> {
  return groupsByTab.get(tabId) ?? EMPTY_GROUPS;
}

/** Whether declarativeNetRequest match feedback exists at all -- false on
 * Firefox, where the whole Ads/Trackers/Popups breakdown (and the company
 * detail derived from it) stays at zero. Exported so callers outside this
 * module don't each reach for the Chrome-only global themselves. */
export function isMatchedRulesSupported(): boolean {
  return Boolean(matchedRulesApi());
}

function clearTab(tabId: number): void {
  clearTabFromMaps(tabId, breakdownByTab, companiesByTab, groupsByTab, pageStartByTab);
}

/** Called when a tab's top frame commits a new page. pageStart is the
 * commit's own timestamp (webNavigation details.timeStamp). */
export function resetBreakdown(tabId: number, pageStart?: number): void {
  clearTab(tabId);
  if (pageStart !== undefined) pageStartByTab.set(tabId, pageStart);
}
export const forgetTab = clearTab;

export async function refreshBreakdown(tabId: number): Promise<Breakdown> {
  try {
    // getMatchedRules is a Chrome-only, callback/promise-hybrid DNR feedback
    // API the webextension-polyfill doesn't wrap -- undefined on Firefox,
    // where this whole path no-ops. The block is also wrapped in try/catch,
    // so a call that throws fails the same safe way.
    const getMatchedRules = matchedRulesApi();
    if (!getMatchedRules) return getBreakdown(tabId);

    const minTimeStamp = pageStartByTab.get(tabId);
    callTimes.push(Date.now());
    const [manifest, companies, uncounted, adRules, { rulesMatchedInfo }] = await Promise.all([
      loadRulesetManifest(),
      loadCompanies(),
      loadUncounted(),
      loadAdRules(),
      getMatchedRules(minTimeStamp === undefined ? { tabId } : { tabId, minTimeStamp }),
    ]);
    const matches = countedMatches(
      uncounted,
      rulesMatchedInfo.map((info) => ({
        rulesetId: info.rule.rulesetId,
        ruleId: info.rule.ruleId,
      }))
    );
    const breakdown = summarizeMatchedRules(manifest, matches, adRules);
    breakdownByTab.set(tabId, breakdown);
    companiesByTab.set(tabId, summarizeCompanies(companies, matches));
    groupsByTab.set(tabId, summarizeMatchesByGroup(manifest, matches));


    return breakdown;
  } catch {
    // Tab closed mid-call, permission not granted, or the per-interval
    // quota was hit -- keep whatever was there before.
    return getBreakdown(tabId);
  }
}

