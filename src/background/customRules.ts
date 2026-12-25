// Pure builders for the user's own custom block/allow rules, applied as
// dynamic declarativeNetRequest rules (see settings.ts, which calls
// applyCustomRules whenever customBlockedDomains/customAllowedDomains
// change). Reserved id ranges keep these from colliding with
// liveRedirectRules.ts's 900_000+ range.
import type { DeclarativeNetRequest } from "webextension-polyfill";
import { matchesDomainOrSubdomain } from "../shared/domainChain";
import { isPageHostname, isSiteHostname } from "../shared/siteHostname";
import { ENTERPRISE_PRIORITY, NEVER_BLOCK_PRIORITY, PAUSE_PRIORITY, QUICK_FIX_PRIORITY } from "../shared/rulePriorities";

export const CUSTOM_BLOCK_ID_START = 800_000;
export const CUSTOM_ALLOW_ID_START = 810_000;
export const PAUSE_RULE_ID = 815_000;
/** "Fix this site" step 3 (shared/siteFixes.ts). */
export const SITE_FIX_RULE_ID = 815_001;
/** Paused one-word hosts ("nas"), which requestDomains would read as a whole ending. */
export const PAUSE_ONE_WORD_RULE_ID = 815_002;
/** "Allow it here" rules, one per site (Settings.siteAllows). */
export const SITE_ALLOW_ID_START = 815_100;
export const MAX_SITE_ALLOW_RULES = 500;
export const MANAGED_BLOCK_ID_START = 820_000;
/** Rule ids reserved per list. Each rule carries up to DOMAINS_PER_RULE
 * domains, so a list holds up to 500,000 domains. */
export const MAX_CUSTOM_RULES_PER_LIST = 1000;
/** Domains per rule (condition.requestDomains). Until 0.11.143 every domain
 * was its own rule and a list silently stopped at 1,000 domains. */
export const DOMAINS_PER_RULE = 500;

// Bare hostname only, by the same check Settings and the message router use
// (isSiteHostname): this file had its own, narrower one until 0.11.410, so an
// IP address or a .рф site was saved but never applied. updateDynamicRules is
// one atomic call, so a single malformed entry (a stray space, a pasted full
// URL) must never reach it: that would throw and silently drop every other
// rule in the same batch, not just the bad one.

/**
 * ASCII-only after this: an internationalized domain typed as-is (e.g.
 * "münchen.de") would otherwise fail isSiteHostname outright and be
 * silently dropped, even though it's a perfectly real, valid domain --
 * `urlFilter` needs the same punycode form a real request's hostname is
 * always normalized to anyway. `URL`'s own host parser already does this
 * IDNA conversion (plus lowercasing) as a side effect of parsing; building
 * with a throwaway scheme and then checking nothing besides a bare host
 * came along for the ride (a path, port, credentials) keeps this from
 * silently *accepting* more than isSiteHostname already would have --
 * "https://b.com/path" or "example.com:8080" must still be rejected, the
 * same way they always were, not have their extra parts quietly stripped.
 */
function toAsciiHostname(input: string): string | null {
  try {
    const url = new URL(`http://${input}`);
    if (url.pathname !== "/" || url.port || url.username || url.password || url.search || url.hash) return null;
    // The parser reads "1.2.3" as the IP 1.2.0.3: only a full address counts.
    if (/^[\d.]+$/.test(url.hostname) && url.hostname !== input) return null;
    return url.hostname;
  } catch {
    return null;
  }
}

export function filterValidDomains(domains: string[]): string[] {
  const valid: string[] = [];
  for (const domain of domains) {
    const ascii = toAsciiHostname(domain);
    if (ascii && isSiteHostname(ascii)) valid.push(ascii);
    else console.warn(`Moat: skipping malformed custom-rule domain "${domain}"`);
  }
  return valid;
}

export const ALL_RESOURCE_TYPES: DeclarativeNetRequest.ResourceType[] = [
  "main_frame",
  "sub_frame",
  "stylesheet",
  "script",
  "image",
  "font",
  "object",
  "xmlhttprequest",
  "ping",
  "csp_report",
  "media",
  "websocket",
  "other",
];

/** Valid, de-duplicated domains packed into rules of up to DOMAINS_PER_RULE
 * each. requestDomains matches a domain and its subdomains, exactly like the
 * `||domain^` urlFilter these used to be. */
function packedRules(
  domains: readonly string[],
  idStart: number,
  priority: number,
  action: "block" | "allow"
): DeclarativeNetRequest.Rule[] {
  const unique = [...new Set(domains)];
  const rules: DeclarativeNetRequest.Rule[] = [];
  for (let i = 0; i < unique.length && rules.length < MAX_CUSTOM_RULES_PER_LIST; i += DOMAINS_PER_RULE) {
    rules.push({
      id: idStart + rules.length,
      priority,
      action: { type: action },
      condition: { requestDomains: unique.slice(i, i + DOMAINS_PER_RULE), resourceTypes: ALL_RESOURCE_TYPES },
    });
  }
  return rules;
}

/** Blocks a whole site outright -- unlike the redirect safety net (main_frame only), this covers every resource type. */
export function buildCustomBlockRules(domains: string[]): DeclarativeNetRequest.Rule[] {
  return packedRules(filterValidDomains(domains), CUSTOM_BLOCK_ID_START, 1, "block");
}

/**
 * True if candidate and any entry in blocked sit in the same domain tree --
 * either direction. `matchesDomainOrSubdomain(candidate, blocked)` alone only
 * catches candidate being the blocked domain or a subdomain of it; it misses
 * candidate being the *parent* of a blocked domain (managed block
 * "ads.example.com", user allow "example.com") -- since `||example.com^`
 * matches every subdomain too, that allow rule would silently reopen the
 * managed block it doesn't even mention. Checking both directions closes
 * that gap. A real, confirmed bug in the first version of this fix, found by
 * an independent audit pass -- see this commit's own message.
 */
function overlapsAnyDomain(candidate: string, others: readonly string[]): boolean {
  return matchesDomainOrSubdomain(candidate, others) || others.some((other) => matchesDomainOrSubdomain(other, [candidate]));
}

/**
 * Exceptions -- unblocks a domain the bundled ad/tracker/annoyance lists or
 * a custom block rule would otherwise catch. Runs at NEVER_BLOCK_PRIORITY
 * (shared/rulePriorities.ts): above every bundled non-security rule, below
 * the security lists, so it can't reopen a known phishing/malware domain.
 * Until 0.11.133 it used priority 2, and 84,208 bundled rules (AdGuard
 * `$important` rules and most of the security lists) quietly outranked it.
 *
 * `neverAllow` is the enterprise-managed block list (managedPolicyMerge.ts's
 * managedCustomBlockedDomains) -- see that file's comment on why it's
 * "always additive, lock or not": nothing about it is a lock a user could
 * toggle, so nothing here may let a user's own allow entry quietly outrank
 * it just by also being a higher-priority DNR rule. Matched in both
 * directions (overlapsAnyDomain) -- a subdomain of a managed-blocked domain,
 * or a *parent* of one, in Allowed Sites doesn't reopen it either. A user's
 * own customBlockedDomains entries are deliberately NOT filtered out this
 * way -- allowing your own earlier block entry is this list's documented,
 * intended use.
 */
export function buildCustomAllowRules(domains: string[], neverAllow: readonly string[] = []): DeclarativeNetRequest.Rule[] {
  const blocked = filterValidDomains([...neverAllow]);
  const allowed = filterValidDomains(domains).filter((domain) => !overlapsAnyDomain(domain, blocked));
  return packedRules(allowed, CUSTOM_ALLOW_ID_START, NEVER_BLOCK_PRIORITY, "allow");
}

export function allCustomBlockRuleIds(): number[] {
  return Array.from({ length: MAX_CUSTOM_RULES_PER_LIST }, (_, i) => CUSTOM_BLOCK_ID_START + i);
}

export function allCustomAllowRuleIds(): number[] {
  return Array.from({ length: MAX_CUSTOM_RULES_PER_LIST }, (_, i) => CUSTOM_ALLOW_ID_START + i);
}

/**
 * The one rule that makes pausing a site real: every request a paused site's
 * page (or an iframe of it) makes is allowed, at a priority above every
 * bundled ad/tracker/annoyance rule and below the security lists (see
 * shared/rulePriorities.ts). Until 0.11.132 pausing only switched off the
 * content scripts, and network blocking carried on regardless.
 *
 * One rule for every paused site, via requestDomains (which also covers
 * subdomains, like matchesDomainOrSubdomain in the content scripts), so
 * there's no per-site cap. Null when nothing is paused.
 */
export function buildPauseRule(disabledSites: string[]): DeclarativeNetRequest.Rule | null {
  const sites = [...new Set(filterValidDomains(disabledSites.filter((site) => !isOneWord(site))))];
  if (sites.length === 0) return null;
  return {
    id: PAUSE_RULE_ID,
    priority: PAUSE_PRIORITY,
    action: { type: "allowAllRequests" },
    condition: { requestDomains: sites, resourceTypes: ["main_frame", "sub_frame"] },
  };
}

function isOneWord(host: string): boolean {
  return isPageHostname(host) && !isSiteHostname(host);
}

/** Chrome caps a rule's regex at about 2 KB compiled. */
const MAX_ONE_WORD_PAUSES = 20;

/** The same for one-word hosts. requestDomains: ["ai"] would pause every .ai
 * site, so these match the exact host. Null when none is paused. */
export function buildOneWordPauseRule(disabledSites: string[]): DeclarativeNetRequest.Rule | null {
  const hosts = [...new Set(disabledSites.filter(isOneWord))].slice(0, MAX_ONE_WORD_PAUSES);
  if (hosts.length === 0) return null;
  return {
    id: PAUSE_ONE_WORD_RULE_ID,
    priority: PAUSE_PRIORITY,
    action: { type: "allowAllRequests" },
    condition: { regexFilter: `^https?://(${hosts.join("|")})[:/]`, resourceTypes: ["main_frame", "sub_frame"] },
  };
}

/** "Fix this site" step 3: the site's pages load everything, like a pause
 * for requests only. Just above the quick fixes and the cookie and
 * cookieblock allowances, below the lookalike warning, Never block, a
 * pause and the security lists. Null when no site is at that step. */
export function buildSiteFixRule(sites: string[]): DeclarativeNetRequest.Rule | null {
  const valid = [...new Set(filterValidDomains(sites))];
  if (valid.length === 0) return null;
  return {
    id: SITE_FIX_RULE_ID,
    priority: QUICK_FIX_PRIORITY + 1,
    action: { type: "allowAllRequests" },
    condition: { requestDomains: valid, resourceTypes: ["main_frame", "sub_frame"] },
  };
}

/** An organisation's managed block list (managedPolicyMerge.ts), at the
 * enterprise priority so neither a paused site nor a user's "Never block"
 * entry can reopen it. They're still merged into customBlockedDomains too,
 * so the Settings page lists them as before. */
export function buildManagedBlockRules(domains: readonly string[]): DeclarativeNetRequest.Rule[] {
  return packedRules(filterValidDomains([...domains]), MANAGED_BLOCK_ID_START, ENTERPRISE_PRIORITY, "block");
}

export function allManagedBlockRuleIds(): number[] {
  return Array.from({ length: MAX_CUSTOM_RULES_PER_LIST }, (_, i) => MANAGED_BLOCK_ID_START + i);
}

/** "Allow it here" (popup, shared/troubleSuspects.ts): each site's chosen
 * hosts load on that site's pages only. Same band as Fix this site step 3:
 * below the lookalike warning, Never block, a pause and the security lists. */
export function buildSiteAllowRules(siteAllows: Record<string, string[]>): DeclarativeNetRequest.Rule[] {
  return Object.entries(siteAllows)
    .map(([site, hosts]): [string[], string[]] => [[...filterValidDomains([site])], [...new Set(filterValidDomains(hosts))]])
    .filter(([site, hosts]) => site.length === 1 && hosts.length > 0)
    .slice(0, MAX_SITE_ALLOW_RULES)
    .map(([site, hosts], i) => ({
      id: SITE_ALLOW_ID_START + i,
      priority: QUICK_FIX_PRIORITY + 1,
      action: { type: "allow" as const },
      condition: { requestDomains: hosts, initiatorDomains: site },
    }));
}

export function allSiteAllowRuleIds(): number[] {
  return Array.from({ length: MAX_SITE_ALLOW_RULES }, (_, i) => SITE_ALLOW_ID_START + i);
}
