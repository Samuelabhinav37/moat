// Load without cookies instead of blocking: Privacy Badger's yellowlist idea
// (EFF, GPL-3.0) applied to what sites need to work. Field review 2026-11:
// most wrong blocks were services TrackerDB files as utilities (Sentry,
// LaunchDarkly), hosting (Akamai), customer interaction (chat, PayPal) and
// video players, plus checkout fraud checks. The owner chose on 2026-11-12
// to cookieblock fraud checks and PayPal too, instead of blocking them.
//
// Two tiers. Fraud checks and PayPal load fully. A purpose host loads only
// what a page waits on (scripts, frames, styles, fonts, media); its beacons
// (pings, pixels, XHR) stay blocked, and so do hosts named like telemetry
// or ad tech, since TrackerDB files some analytics under these purposes and
// blocking a beacon breaks nothing.
//
// Each tier is two rules: an allow above the bundled block lists, and a cookie strip one
// above it (Chrome applies a modifyHeaders rule only when it outranks the
// allow that matched). Both stay below the quick fixes, the same-company
// allow (a company's own sites keep its cookies), Never block, a pause and
// the security lists. Left blocked: hosts an ad rule names and hosts named
// like ad servers; a site's own hosts (third-party only); the page itself.
import { isBlockedByDomainChain } from "./blockedDomains.mjs";
import { QUICK_FIX_PRIORITY } from "../../src/shared/rulePriorities.ts";
// The band the removed same-company exemption used (0.11.351), kept so these priorities don't move.
const SAME_COMPANY_PRIORITY = QUICK_FIX_PRIORITY - 1;

export const COOKIEBLOCK_ALLOW_PRIORITY = SAME_COMPANY_PRIORITY - 2;
export const COOKIEBLOCK_STRIP_PRIORITY = SAME_COMPANY_PRIORITY - 1;

/** TrackerDB categories that load without cookies. */
export const COOKIEBLOCK_PURPOSES = new Set(["utilities", "hosting", "customer_interaction", "audio_video_player"]);

/** Domains (and their subdomains) that load without cookies whatever the
 * lists say: checkout fraud checks and PayPal. */
export const COOKIEBLOCK_DOMAINS = [
  "riskified.com", "signifyd.com", "forter.com", "sift.com", "siftscience.com", "kount.net", "kaptcha.com",
  "iovation.com", "incognia.com", "nsureapi.com", "sardine.ai", "seon.io", "seondf.com",
  "paypal.com", "paypalobjects.com",
];

const AD_HOST = /(^|[.-])ads?d*([.-]|$)|adservice|advertising|adserver|doubleclick/;

// Host labels of telemetry endpoints (stats.x, telemetry.x, collect.x...).
const TELEMETRY_HOST =
  /(^|[.-])(\w*metrics?|\w*stats?|\w*analytics|\w*telemetry|\w*track\w*|trk|collect(or|ed)?|logs?|logger|loggw|nlog|cxlog|pixel|beacon|counter|events?|event-reporter|spade|insights?|monitor|openmonitor|errors?|perr|reports?|omni|omnis|oms?|ingest|intake|browser-intake|feedback|dgcollector|eum|xp|trap|act|mkt\d*|mktg|marketing|partnermktg|response|updates|cdp|sst|sgtm|dt|ztevents|wcl|wlg|wrc|px|dmp)([.-]|\d|$)/;

// Ad tech, identity and tag-manager hosts TrackerDB files under these
// purposes (checked by hand against the 2026-11 list).
const AD_TECH_HOST =
  /xchange|predictad|pagefair|xplusone|ru4\.com|utiq|callrail|litix|monorail|tiktokv|vendemore|ensighten|tagcommander|commander1|adlog|adservrs|svtrd|smrtlnks|webspectator|leadforce|leadhit|levexis|mstrlytcs|optmstr|optnmstr|blockmetrics|immanalytics|petametrics|we-stats|yadro|callmeasurement|clickcease|uniqodo|getconversion|plausible|usefathom|smartlook|optimizely|evergage|exponea|peerius|richrelevance|celtra|distiltag|sitetag|tag\.getdrip/;

/** What a page waits on; the rest are beacons. */
const PAGE_PART_TYPES = ["sub_frame", "stylesheet", "script", "font", "object", "media"];

const RESOURCE_TYPES = [
  "sub_frame", "stylesheet", "script", "image", "font", "object",
  "xmlhttprequest", "ping", "csp_report", "media", "websocket", "other",
];

const STRIP_COOKIES = {
  type: "modifyHeaders",
  requestHeaders: [{ header: "cookie", operation: "remove" }],
  responseHeaders: [{ header: "set-cookie", operation: "remove" }],
};

/**
 * @param {Iterable<string>} trackerHosts hosts the tracker lists block outright.
 * @param {Set<string>} adHosts hosts the ad lists name in a rule.
 * @param {(host: string) => string | null} categoryOf TrackerDB category of a host.
 * @param {number} firstId
 * @returns {{ rules: object[], named: string[], parts: string[] }}
 */
export function buildCookieblockRules(trackerHosts, adHosts, categoryOf, firstId = 1) {
  const named = new Set(COOKIEBLOCK_DOMAINS);
  const parts = new Set();
  for (const host of trackerHosts) {
    if (isBlockedByDomainChain(host, named)) continue;
    if (AD_HOST.test(host) || TELEMETRY_HOST.test(host) || AD_TECH_HOST.test(host) || isBlockedByDomainChain(host, adHosts)) continue;
    if (COOKIEBLOCK_PURPOSES.has(categoryOf(host))) parts.add(host);
  }
  const tiers = [
    { requestDomains: [...named].sort(), resourceTypes: RESOURCE_TYPES },
    { requestDomains: [...parts].sort(), resourceTypes: PAGE_PART_TYPES },
  ].filter((tier) => tier.requestDomains.length > 0);
  const rules = tiers.flatMap((tier, i) => {
    const condition = { ...tier, domainType: "thirdParty" };
    return [
      { id: firstId + 2 * i, priority: COOKIEBLOCK_ALLOW_PRIORITY, action: { type: "allow" }, condition },
      { id: firstId + 2 * i + 1, priority: COOKIEBLOCK_STRIP_PRIORITY, action: STRIP_COOKIES, condition: { ...condition } },
    ];
  });
  return { named: tiers[0].requestDomains, parts: [...parts].sort(), rules };
}
