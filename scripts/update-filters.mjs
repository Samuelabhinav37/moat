// Copies prebuilt AdGuard DNR rulesets out of node_modules into rules/dnr/.
// Re-run whenever @adguard/dnr-rulesets is updated (npm run filters:update).
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, cpSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { chunkBySize } from "./lib/chunkBySize.mjs";
import { resolveRedirectResource } from "./lib/redirectResources.mjs";
import { extractRuleDomain, lookupCompany } from "./lib/ruleCompany.mjs";
import { dropAdServerAllows } from "./lib/dropAdServerAllows.mjs";
import { buildCompanyInfo } from "./lib/companyInfo.mjs";
import { pruneRedundantRules } from "./lib/pruneRedundantRules.mjs";
import { consolidateSiblingRules } from "./lib/consolidateSiblingRules.mjs";
import { buildServerSideAnalyticsRules } from "./lib/serverSideAnalyticsRules.mjs";
import { buildCircumventionServiceRules } from "./lib/circumventionServiceRules.mjs";
import { buildRetryLoopStubRules, retryLoopStubResources } from "./lib/retryLoopStubRules.mjs";
import { buildPopunderNetworkRules } from "./lib/popunderNetworkRules.mjs";
import { dropSiteBreakingHeaderRules } from "./lib/siteBreakingHeaderRules.mjs";
import { buildScamBlocklistRules } from "./lib/scamBlocklistRules.mjs";
import { buildPeterLoweRules } from "./lib/peterLoweRules.mjs";
import { buildOisdRules, OISD_MIN_DOMAINS, OISD_URL, parseOisdList } from "./lib/oisdRules.mjs";
import { buildCompatAllowRules } from "./lib/compatAllowRules.mjs";
import { buildLoopbackRules } from "./lib/loopbackRules.mjs";
import { buildTrackerCookieRules } from "./lib/trackerCookieRules.mjs";
import { buildPbTrackerRules } from "./lib/pbTrackerRules.mjs";
import { buildLinkSkipRules, withoutSharedLinkBlocks } from "./lib/linkRules.mjs";
import { AD_PAGES_GROUP, buildAdPageRules, isAdPageSource } from "./lib/adPageRules.mjs";
import { buildCookieblockRules } from "./lib/cookieblockRules.mjs";
import { GPC_SITE_FIXES } from "../src/shared/gpcSiteFixes.ts";
import { plainBlockedDomains, isBlockedByDomainChain } from "./lib/blockedDomains.mjs";
import { fetchWithRetry } from "./lib/fetchWithRetry.mjs";
import { parsePopupSites, popupSiteSources } from "./lib/popupSites.mjs";
import { loadPsl } from "./lib/publicSuffixList.mjs";
import { loadPopularSites, dropPopularSites, dropPopularSiteRules } from "./lib/popularSites.mjs";
import { SECURITY_PRIORITY_OFFSET } from "../src/shared/rulePriorities.ts";
import { writeLiveFilterSourceProvenance, readPreviousLiveFilterSourceProvenance } from "./lib/liveFilterSourceProvenance.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const sourceDir = join(
  root,
  "node_modules/@adguard/dnr-rulesets/dist/filters/chromium-mv3/declarative"
);
const outDir = join(root, "rules/dnr");
const redirectResourcesSourceDir = join(
  root,
  "node_modules/@adguard/scriptlets/dist/redirect-files"
);
const redirectResourcesOutDir = join(root, "rules/redirect-resources");
const trackerDbPath = join(root, "node_modules/@ghostery/trackerdb/dist/trackerdb.json");
const trackerDb = existsSync(trackerDbPath) ? JSON.parse(readFileSync(trackerDbPath, "utf8")) : null;

// See scripts/lib/liveFilterSourceProvenance.mjs's own header: a SHA-256 +
// basic stats record for each third-party source fetched live below,
// written to a TRACKED file (unlike rules/dnr/ itself) so a reviewer of the
// weekly filter-refresh PR can at least see THAT one of these changed, even
// though the actual expanded rule content stays out of git.
const liveFilterSources = [];

// The Tranco top 10,000: the danger lists below never block one of these
// as a whole site (scripts/lib/popularSites.mjs).
const psl = await loadPsl();
const popularSites = await loadPopularSites(psl);
function logPopularDrops(name, dropped) {
  if (dropped.length > 0) console.log(`  ${name}: left out ${dropped.length} popular site(s): ${dropped.join(", ")}`);
}

// AdGuard filter IDs. See https://filters.adtidy.org/extension/chromium-mv3/filters.json
// `category` groups these for the Filter Lists settings tab: "ads" (ads/trackers/redirects),
// "security" (known-malicious domains, not just ads), "annoyance" (widgets/banners/notices).
// `name` is what the Filter Lists settings tab actually displays -- kept as
// a plain functional description (what the list blocks), not the upstream
// list's own brand/product name, even though `id` below is AdGuard's filter
// id and used to fetch their compiled data. Attribution to AdGuard/uBlock
// Origin/EasyList still lives in full in README.md's "Licensing note" (a
// GPL-3.0 term, not optional) and in this file's own header comment -- this
// is just what a user sees in the product itself.
const RULESETS = [
  // Ads / redirects
  { id: 2, slug: "ads", name: "Ads filter", category: "ads", enabled: true },
  { id: 3, slug: "trackers", name: "Tracking protection filter", category: "ads", enabled: true },
  { id: 17, slug: "url-tracking", name: "URL-tracking filter", category: "ads", enabled: true },
  { id: 19, slug: "popups", name: "Popup filter", category: "ads", enabled: true },
  // Security -- known-malicious domains, not just ads.
  { id: 208, slug: "malicious-urls", name: "Online Malicious URL Blocklist", category: "security", enabled: true },
  { id: 255, slug: "phishing-urls", name: "Phishing URL Blocklist", category: "security", enabled: true },
  { id: 256, slug: "scam", name: "Scam Blocklist", category: "security", enabled: true },
  { id: 257, slug: "badware", name: "Malware & badware filter", category: "security", enabled: true },
  // Additional privacy / annoyance coverage.
  { id: 4, slug: "social-widgets", name: "Social-media widgets filter", category: "annoyance", enabled: true },
  { id: 18, slug: "cookie-notices", name: "Cookie-notice filter", category: "annoyance", enabled: true },
  // Upstream's own description (filters.adtidy.org/extension/chromium-mv3/filters.json,
  // filter 21): "Blocks irritating elements that do not fall under popular
  // categories of annoyances, such as website promotional offers and
  // restrictions on copying and text selection." "Other annoyances" alone
  // doesn't say what that actually covers -- naming the two concrete things
  // it blocks in the Filter Lists tab does.
  { id: 21, slug: "annoyances", name: "Promo banners & anti-copy scripts filter", category: "annoyance", enabled: true },
];

if (!existsSync(sourceDir)) {
  console.error(
    `Ruleset source not found at ${sourceDir}. Run "npm install" first.`
  );
  process.exit(1);
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
rmSync(redirectResourcesOutDir, { recursive: true, force: true });
mkdirSync(redirectResourcesOutDir, { recursive: true });

const availableRedirectResources = existsSync(redirectResourcesSourceDir)
  ? new Set(readdirSync(redirectResourcesSourceDir))
  : new Set();
const neededRedirectResources = new Set();
let droppedRedirectRules = 0;

// Rulesets whose "block this whole domain" rules also feed the background
// safety net that closes popup/redirect tabs (see background/popupGuard.ts).
// Kept separate from the DNR rulesets themselves, which only Chrome/Firefox's
// network layer reads.
const REDIRECT_DOMAIN_SOURCES = new Set(["popups", "url-tracking"]);
const domainAnchor = /^\|\|([a-z0-9.-]+)\^?\$?$/;
const redirectDomains = new Set();

const manifestEntries = [];
// rulesetId (the same string used as manifestEntries[].id, which is what
// declarativeNetRequest.getMatchedRules() returns as MatchedRuleInfo.rule.rulesetId
// at runtime) -> ruleId -> company name, for the popup's optional "by company"
// breakdown (see src/background/matchStats.ts). Sourced from Ghostery's
// TrackerDB (@ghostery/trackerdb's dist/trackerdb.json, CC-BY-NC-SA-4.0 --
// see README's Licensing note), correlated by domain at build time so no
// runtime domain matching or third-party engine is needed.
const ruleCompanies = {};

for (const ruleset of RULESETS) {
  const srcPath = join(
    sourceDir,
    `ruleset_${ruleset.id}`,
    `ruleset_${ruleset.id}.json`
  );
  // Header rules that break bot checks and Google sign-in (see
  // scripts/lib/siteBreakingHeaderRules.mjs) come out before anything else.
  const { kept: rawRules, changed: breakingHeaderRules } = dropSiteBreakingHeaderRules(JSON.parse(readFileSync(srcPath, "utf8")));
  if (breakingHeaderRules > 0) console.log(`  ${ruleset.slug}: removed ${breakingHeaderRules} site-breaking Permissions-Policy rule(s)`);

  const cleaned = [];
  for (const rule of rawRules) {
    // Rules that redirect to a bundled no-op resource (extensionPath) need a
    // matching file shipped as a web-accessible resource. @adguard/scriptlets
    // ships exactly the resource files AdGuard's own rules reference, so
    // resolve against that instead of dropping the whole slice -- only drop
    // a rule if the specific resource it points at genuinely isn't shipped.
    if (rule.action?.type === "redirect" && rule.action.redirect?.extensionPath) {
      const resource = resolveRedirectResource(rule.action.redirect.extensionPath, availableRedirectResources);
      if (!resource) {
        droppedRedirectRules += 1;
        continue;
      }
      neededRedirectResources.add(resource);
    }
    // Only {id, priority, action, condition} are part of the DNR rule
    // schema. AdGuard's ruleset id 1 in particular carries a multi-MB
    // debug-only metadata blob that Chrome/Firefox don't expect.
    cleaned.push({
      id: rule.id,
      priority: rule.priority,
      action: rule.action,
      condition: rule.condition,
    });

    if (REDIRECT_DOMAIN_SOURCES.has(ruleset.slug) && rule.action?.type === "block") {
      const resourceTypes = rule.condition?.resourceTypes;
      const coversMainFrame = !resourceTypes || resourceTypes.includes("main_frame");
      const match = coversMainFrame ? domainAnchor.exec(rule.condition?.urlFilter ?? "") : null;
      if (match) redirectDomains.add(match[1]);
    }
  }

  // Drop rules already fully redundant within this same ruleset -- a rule
  // blocking "sub.example.com" blocks nothing an existing "example.com"
  // rule (same resourceTypes) doesn't already cover, since declarativeNetRequest's
  // "||" domain anchor matches every subdomain on its own. Verified as a
  // real, zero-risk (no change in what's actually blocked) reduction via
  // scripts/analysis/consolidation-audit.mjs; see
  // docs/research/dnr-rule-consolidation-audit.md and pruneRedundantRules.mjs's
  // own header for why this is scoped to non-security rulesets only --
  // "security" rulesets block arbitrary hosted bad content, and the
  // *domain-ownership* reasoning this prune relies on for ads/trackers
  // doesn't apply the same way there (it doesn't create new blocking scope
  // the way the riskier sibling-subdomain consolidation would, so this
  // exclusion is about staying consistent with that reasoning, not a
  // required safety boundary the way it is for Finding 2).
  let redundantDropped = 0;
  let siblingsConsolidated = 0;
  if (ruleset.category !== "security") {
    // Strict blocking (0.11.352): no allow rule may open an ad server.
    const strict = dropAdServerAllows(cleaned);
    if (strict.dropped.length > 0) console.log(`${ruleset.slug}: dropped ${strict.dropped.length} allows that opened ad servers`);
    cleaned.length = 0;
    for (const rule of strict.kept) cleaned.push(rule); // one by one: a spread of 100k+ rules overflows the stack
    for (const rule of strict.kept) {
      if (!rule.action?.redirect?.extensionPath) continue;
      const resource = resolveRedirectResource(rule.action.redirect.extensionPath, availableRedirectResources);
      if (resource) neededRedirectResources.add(resource);
    }
    const pruned = pruneRedundantRules(cleaned);
    redundantDropped = pruned.droppedCount;
    cleaned.length = 0;
    for (const rule of pruned.kept) cleaned.push(rule); // one by one: a spread of 100k+ rules overflows the stack

    // Finding 2 from docs/research/dnr-rule-consolidation-audit.md, applied
    // only to the small, hand-reviewed allowlist in
    // consolidateSiblingRules.mjs -- see that file's own header for why
    // the other 31 domains scripts/analysis/consolidation-candidates-
    // reviewed.mjs found were deliberately excluded (most are companies'
    // own consumer-facing sites, not pure tracking infrastructure).
    const consolidated = consolidateSiblingRules(cleaned);
    siblingsConsolidated = consolidated.consolidatedCount;
    cleaned.length = 0;
    for (const rule of consolidated.kept) cleaned.push(rule); // one by one: a spread of 100k+ rules overflows the stack
  } else {
    const guarded = dropPopularSiteRules(cleaned, popularSites);
    logPopularDrops(ruleset.slug, guarded.dropped);
    cleaned.length = 0;
    for (const rule of guarded.kept) cleaned.push(rule); // one by one: a spread of 100k+ rules overflows the stack
  }

  // Firefox's linter (the same one AMO's automated review runs) refuses to
  // parse any non-binary file over 5MB, which the base/tracking rulesets
  // blow past on their own. Split into same-sized-budget chunks so every
  // file it has to look at stays under that ceiling.
  const MAX_CHUNK_BYTES = 4.5 * 1024 * 1024;
  const chunks = chunkBySize(cleaned, MAX_CHUNK_BYTES);

  chunks.forEach((chunkRules, index) => {
    const suffix = chunks.length > 1 ? `-${index + 1}` : "";
    const outFile = `ruleset_${ruleset.slug}${suffix}.json`;
    const rulesetId = `ruleset_${ruleset.slug}${suffix}`;
    writeFileSync(join(outDir, outFile), JSON.stringify(chunkRules));

    // "security" rulesets (malicious-urls, phishing-urls, scam, badware)
    // block arbitrary bad *content* wherever it's hosted -- often a phishing
    // page parked on a free platform (github.io, weebly.com, etc.). Domain-
    // chain-walking those up to the platform's own registrable domain would
    // misattribute the block to the platform itself (confirmed live: 6,303
    // malicious-urls rules and 4,344 phishing-urls rules would otherwise
    // land on "GitHub, Inc." and "Weebly"). Only ad/tracking rulesets, where
    // the blocked domain genuinely is the tracker's own infrastructure, are
    // eligible for company attribution.
    if (trackerDb && ruleset.category !== "security") {
      for (const rule of chunkRules) {
        const domain = extractRuleDomain(rule.condition?.urlFilter);
        const company = domain ? lookupCompany(domain, trackerDb) : null;
        if (!company) continue;
        (ruleCompanies[rulesetId] ??= {})[rule.id] = company;
      }
    }

    manifestEntries.push({
      id: rulesetId,
      group: ruleset.slug,
      category: ruleset.category,
      name: chunks.length > 1 ? `${ruleset.name} (${index + 1}/${chunks.length})` : ruleset.name,
      enabled: ruleset.enabled,
      file: outFile,
      ruleCount: chunkRules.length,
    });
  });

  console.log(
    `${ruleset.name}: ${cleaned.length}/${rawRules.length} rules kept across ${chunks.length} file(s)` +
      (redundantDropped > 0 ? ` (${redundantDropped} already-redundant rule(s) pruned)` : "") +
      (siblingsConsolidated > 0 ? ` (${siblingsConsolidated} sibling rule(s) consolidated to an apex rule)` : "")
  );
}

// Our own rule, not sourced from AdGuard: attach the Global Privacy Control
// signal to every outgoing request. As of 2026 several US states treat GPC
// as a legally binding opt-out, so this has real effect beyond the header
// itself (see also navigator.globalPrivacyControl in mainWorldGuard.ts).
const ownPrivacyRules = [
  {
    id: 1,
    priority: 1,
    action: {
      type: "modifyHeaders",
      requestHeaders: [{ header: "Sec-GPC", operation: "set", value: "1" }],
    },
    condition: {
      resourceTypes: [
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
        "webtransport",
        "webbundle",
        "other",
      ],
      // Sites where GPC breaks checkout or booking (src/shared/gpcSiteFixes.ts):
      // neither their own requests nor anything their pages load.
      excludedRequestDomains: GPC_SITE_FIXES,
      excludedInitiatorDomains: GPC_SITE_FIXES,
    },
  },
  // There used to be a rule 2 here that removed the Referer header from
  // every cross-site sub-resource request. It broke more than it protected:
  // CAPTCHA and sign-in widgets (reCAPTCHA, hCaptcha, Arkose on Microsoft
  // sign-up, Google Sign-In, Stripe, PayPal) use the embedding site's
  // Referer to check the site key or allowed origin, so their checks failed
  // or got harder. Chrome and Firefox already cut cross-site referrers down
  // to the origin by default (strict-origin-when-cross-origin), so the
  // removal only hid the site's own domain, which those requests carry in
  // Origin anyway. Removed in 0.11.189; do not bring it back.
  // Allow rules for bot-defense sensors, CAPTCHA widgets and Google Sign-In
  // that bundled lists block -- see scripts/lib/compatAllowRules.mjs.
  ...buildCompatAllowRules(100),
  // Localhost and 127.0.0.1 left alone: terminal sign-in callbacks and local
  // dev servers -- see scripts/lib/loopbackRules.mjs.
  ...buildLoopbackRules(200),
];
writeFileSync(join(outDir, "ruleset_privacy-headers.json"), JSON.stringify(ownPrivacyRules));
manifestEntries.push({
  id: "ruleset_privacy-headers",
  group: "privacy-headers",
  // Not a user-toggleable filter list -- the Filter Lists UI skips anything
  // in the "core" category, since turning this off has no meaningful
  // "less filtering" effect for the user, it just stops sending GPC/
  // (earlier versions also stripped cross-site referrers).
  category: "core",
  name: "Moat: Global Privacy Control + sign-in and CAPTCHA allowances",
  enabled: true,
  file: "ruleset_privacy-headers.json",
  ruleCount: ownPrivacyRules.length,
});

// Tracker cookies: Privacy Badger's cookie-blocked domains load without their
// cookies (scripts/lib/trackerCookieRules.mjs, data from
// scripts/vendor-privacy-badger.mjs, which runs first in filters:update).
// Its own "tracker-cookies" group, on in every preset, so it follows Moat's
// on/off and a site's pause like any list. The hosts it covers also go to
// tracker-cookie-hosts.json, for the guard against cookies set by script
// (src/background/cookieClobber.ts).
// Read from the committed copy: this script empties rules/dnr/ first.
const privacyBadger = JSON.parse(readFileSync(join(root, "rules", "privacy-badger.json"), "utf8"));
const trackerCookies = buildTrackerCookieRules(privacyBadger, psl);
writeFileSync(join(outDir, "ruleset_tracker-cookies.json"), JSON.stringify(trackerCookies.rules));
manifestEntries.push({
  id: "ruleset_tracker-cookies",
  group: "tracker-cookies",
  // Listed under Tracking by its label (src/options/filterListLabels.ts);
  // "ads" is the category the tracker lists use too.
  category: "ads",
  name: "Tracker cookies (Privacy Badger)",
  enabled: true,
  file: "ruleset_tracker-cookies.json",
  ruleCount: trackerCookies.rules.length,
});
writeFileSync(
  join(outDir, "tracker-cookie-hosts.json"),
  JSON.stringify({ hosts: trackerCookies.hosts, keep: trackerCookies.keep, entities: trackerCookies.entities })
);
console.log(`tracker cookies: ${trackerCookies.hosts.length} hosts stripped of cookies in ${trackerCookies.rules.length} rules`);

// Our own rules, not sourced from AdGuard: domain-scoped tracking-param
// stripping for gaps identified against ClearURLs
// (docs/research/clearurls-gap-audit.md, Finding 3) that AdGuard's bundled
// URL Tracking filter doesn't cover on these specific high-traffic
// first-party domains. Kept in a first-party file rather than hand-edited
// into ruleset_url-tracking.json above, which is regenerated wholesale from
// AdGuard's source every run -- same reasoning as ruleset_privacy-headers.json.
// Google's `ie` and `dpr` are deliberately excluded from this list: unlike
// the rest, they aren't obviously tracking-only by name alone, and the audit
// flagged that ClearURLs stripping them isn't enough justification on its
// own without independent confirmation.
function domainRemoveParamsRule(id, urlFilter, removeParams) {
  return {
    id,
    priority: 1,
    action: { type: "redirect", redirect: { transform: { queryTransform: { removeParams } } } },
    condition: { urlFilter, resourceTypes: ["main_frame", "sub_frame"] },
  };
}

const ownUrlTrackingRules = [
  domainRemoveParamsRule(1, "||google.*/search", [
    "esrc", "uact", "cd", "cad", "atyp", "vet", "_u", "je", "dcr", "sei",
    "usg", "sxsrf", "rlz", "ictx", "cshid",
  ]),
  domainRemoveParamsRule(2, "||facebook.com^", [
    "eid", "comment_tracking", "dti", "app", "video_source", "ftentidentifier",
    "pageid", "padding", "ls_ref", "action_history", "referral_code",
    "referral_story_type", "eav", "sfnsn", "idorvanity", "wtsid", "rdr",
    "paipv", "_nc_x", "_rdr",
  ]),
  domainRemoveParamsRule(3, "||amazon.*", [
    "spIA", "ms3_c", "qualifier", "_encoding", "aaxitk", "hsa_cr_id", "rnid",
    "content-id", "social_share", "starsLeft", "skipTwisterOG",
  ]),
  domainRemoveParamsRule(4, "||bing.com^", ["sp", "qs", "qp"]),
  domainRemoveParamsRule(5, "||twitter.com^", ["cn"]),
  domainRemoveParamsRule(6, "||x.com^", ["cn"]),
  domainRemoveParamsRule(7, "||reddit.com^", ["rdt"]),
  domainRemoveParamsRule(8, "||twitch.tv^", ["tt_medium", "tt_content"]),
  domainRemoveParamsRule(9, "||youtube.com^", ["kw"]),
];
writeFileSync(join(outDir, "ruleset_url-tracking-extra.json"), JSON.stringify(ownUrlTrackingRules));
// Same group as the AdGuard URL Tracking filter above so this merges into
// that one Filter Lists toggle (see summarizeFilterLists) instead of adding
// a second, redundant-looking row for what's conceptually the same feature.
manifestEntries.push({
  id: "ruleset_url-tracking-extra",
  group: "url-tracking",
  category: "ads",
  name: "Moat: URL Tracking filter (ClearURLs gap fixes)",
  enabled: true,
  file: "ruleset_url-tracking-extra.json",
  ruleCount: ownUrlTrackingRules.length,
});

// Wrapped links whose destination is written plainly go straight there, and
// Google's click pings are blocked (scripts/lib/linkRules.mjs). Same group:
// it's the "Tracking in links" switch.
const linkSkipRules = buildLinkSkipRules();
writeFileSync(join(outDir, "ruleset_link-skip.json"), JSON.stringify(linkSkipRules));
manifestEntries.push({
  id: "ruleset_link-skip",
  group: "url-tracking",
  category: "ads",
  name: "Moat: URL Tracking filter (wrapped links)",
  enabled: true,
  file: "ruleset_link-skip.json",
  ruleCount: linkSkipRules.length,
});

// Our own rules, not sourced from AdGuard: plain block rules for a handful
// of error-reporting and social ad/conversion endpoints the bundled lists
// verifiably miss (docs/research/competitive-gap-audit.md, section 3f).
// Each was checked against the shipped rulesets:
//   - Bugsnag notify/sessions and the Sentry ingest hosts have no
//     domain-anchored rule at all; sentry-cdn.com and bugsnag.com are only
//     blocked behind an `adblock-tester.com` initiator, i.e. a test-page
//     rule that never fires on a real site.
//   - an.facebook.com (Audience Network) is only touched by a param-strip
//     redirect on ||facebook.com^, which neither blocks nor matches the
//     subdomain.
//   - ads.pinterest.com is nominally caught by AdGuard's generic `://ads.`
//     rule, but that rule excludes the `image` and `xmlhttprequest` types --
//     exactly how the Pinterest tag phones home.
// Scoped to the telemetry hostnames, not the vendors' own dashboards
// (app.bugsnag.com, sentry.io), so using those products is unaffected.
// `main_frame` is deliberately left out of resourceTypes: a direct
// navigation to one of these hosts should still resolve, not hit a block.
// Kept in a first-party file for the same reason as the two rulesets above
// -- ruleset_trackers-*.json is regenerated wholesale from AdGuard each run.
function trackerBlockRule(id, urlFilter) {
  return {
    id,
    priority: 1,
    action: { type: "block" },
    condition: {
      urlFilter,
      resourceTypes: [
        "sub_frame", "script", "image", "xmlhttprequest",
        "ping", "media", "websocket", "other",
      ],
    },
  };
}

const ownTrackerRules = [
  trackerBlockRule(1, "||notify.bugsnag.com^"),
  trackerBlockRule(2, "||sessions.bugsnag.com^"),
  // ||ingest.sentry.io^ matches the oNNNNN.ingest[.region].sentry.io hosts
  // real DSNs use -- `||` anchors the (sub)domain, not just the exact label.
  trackerBlockRule(3, "||ingest.sentry.io^"),
  trackerBlockRule(4, "||ingest.us.sentry.io^"),
  trackerBlockRule(5, "||ingest.de.sentry.io^"),
  // Sentry's SDK loaders only: sentry.io's own app files and images come
  // from s1.sentry-cdn.com, and blocking the whole domain broke sentry.io.
  trackerBlockRule(6, "||js.sentry-cdn.com^"),
  trackerBlockRule(9, "||browser.sentry-cdn.com^"),
  trackerBlockRule(7, "||an.facebook.com^"),
  trackerBlockRule(8, "||ads.pinterest.com^"),
];

// Our own rules, not sourced from AdGuard: server-side/proxied Google
// Analytics detection. See scripts/lib/serverSideAnalyticsRules.mjs for the
// full rationale (SST-Guard arXiv:2604.27497, CNAME-uncloaking evasion) and
// the regex patterns themselves, which are independently tested there.
const ownServerSideAnalyticsRules = buildServerSideAnalyticsRules();

// Our own rules, not sourced from AdGuard: anti-adblock-circumvention
// service vendors (AdDefend, AdThrive) -- see
// scripts/lib/circumventionServiceRules.mjs for the full rationale (the
// build-time audit that found neither already network-blocked) and
// rules/circumvention-services.json for the curated domain list itself.
const ownCircumventionServiceRules = buildCircumventionServiceRules();

// The three lists above are all first-party, all scoped to the "trackers"
// group, and each generator owns its own small, independently-tested 1-based
// id range -- shipped as one combined file/manifest entry instead of three,
// re-numbered (never re-ordered) so ids stay unique *within this one file*,
// which is all DNR requires. Deliberately not merged into ruleset_trackers-*
// above: those are regenerated wholesale from AdGuard's source every run, so
// splicing Moat's own rules into the same file would mean either losing them
// on the next regeneration or hand-maintaining an insert step against
// content this script doesn't control the shape of. Merging these three
// first-party lists with each other has none of that risk -- every id in
// the combined file is one this script assigns itself.
function withIdOffset(rules, offset) {
  return rules.map((rule) => ({ ...rule, id: rule.id + offset }));
}
const ownTrackerExtraRules = [
  ...ownTrackerRules,
  ...withIdOffset(ownServerSideAnalyticsRules, ownTrackerRules.length),
  ...withIdOffset(ownCircumventionServiceRules, ownTrackerRules.length + ownServerSideAnalyticsRules.length),
];
writeFileSync(join(outDir, "ruleset_trackers-extra.json"), JSON.stringify(ownTrackerExtraRules));
// Same group as the AdGuard Tracking Protection filter above so it folds
// into that one Filter Lists row (see summarizeFilterLists) and the popup's
// "trackers" bucket (see matchedRuleCategories.ts), rather than adding a
// separate row for what is conceptually the same list.
manifestEntries.push({
  id: "ruleset_trackers-extra",
  group: "trackers",
  category: "ads",
  name: "Moat: Tracking Protection filter (coverage-gap fixes)",
  enabled: true,
  file: "ruleset_trackers-extra.json",
  ruleCount: ownTrackerExtraRules.length,
});

// Our own rules, in the "ads" group so they follow the Ads toggle: stand-in
// replies for requests a page retries in a tight loop when blocked outright
// (scripts/lib/retryLoopStubRules.mjs lists each one and where it was
// measured).
const ownRetryLoopStubRules = buildRetryLoopStubRules();
for (const resource of retryLoopStubResources()) neededRedirectResources.add(resource);
// Plus pop-under networks that dodge blocking on fresh random domains
// (scripts/lib/popunderNetworkRules.mjs says what each one matches and why).
const ownAdsExtraRules = [...ownRetryLoopStubRules, ...withIdOffset(buildPopunderNetworkRules(), ownRetryLoopStubRules.length)];
writeFileSync(join(outDir, "ruleset_ads-extra.json"), JSON.stringify(ownAdsExtraRules));
manifestEntries.push({
  id: "ruleset_ads-extra",
  group: "ads",
  category: "ads",
  name: "Moat: Ads filter (retry-loop and pop-under fixes)",
  enabled: true,
  file: "ruleset_ads-extra.json",
  ruleCount: ownAdsExtraRules.length,
});

// Third-party, not sourced from AdGuard: HaGeZi's "Fake" list (GPL-3.0 --
// github.com/hagezi/dns-blocklists), fake shops, fake streaming sites,
// subscription traps and similar scams, updated several times a day --
// redundant multi-vendor coverage for exactly the category the
// unlimitedadblocker.pro incident fell into (a domain too new to have
// reached AdGuard's own Scam Blocklist yet). Registered under the existing
// "scam" group, not a new toggle -- same reasoning as folding
// ownTrackerExtraRules into "trackers" above: another source for a category
// the user already has a toggle for, not a new decision to surface.
//
// Replaced jarelllama/Scam-Blocklist (scams_light) in 0.11.246: that list
// stopped updating in March 2025 and still blocked 18 sites in the Tranco
// top 10,000 (surveymonkey.com, rei.com, hotmart.com) on every request
// type. HaGeZi Fake had none in the top 50,000 when checked on 2026-10-07.
//
// Fetched here (not a separate scripts/vendor-*.mjs step like
// cname-list/consent-rules) because, unlike those, this data is needed
// *during* this script's own manifest-building, and update-filters.mjs
// wipes rules/dnr/ wholesale at the top of this file -- a separate
// pre-running vendor script's output would just get deleted before this
// point ever ran.
//
// The "onlydomains" variant lists each domain once without its
// subdomains; the ||domain^ rules scamBlocklistRules.mjs builds cover the
// subdomains anyway.
const SCAM_BLOCKLIST_URL =
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/fake-onlydomains.txt";
const scamBlocklistResponse = await fetchWithRetry(SCAM_BLOCKLIST_URL);
if (!scamBlocklistResponse.ok) {
  throw new Error(
    `Failed to fetch HaGeZi Fake: ${scamBlocklistResponse.status} ${scamBlocklistResponse.statusText}`
  );
}
const scamBlocklistText = await scamBlocklistResponse.text();
// Same bare-hostname shape customRules.ts's HOSTNAME_PATTERN already
// enforces for user-typed domains -- this is remote content, held to the
// same bar before it ever becomes a urlFilter.
const SCAM_DOMAIN_PATTERN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const { kept: scamBlocklistDomains, dropped: scamPopularDropped } = dropPopularSites([
  ...new Set(
    scamBlocklistText
      .split("\n")
      .map((line) => line.trim().toLowerCase())
      .filter((line) => line.length > 0 && !line.startsWith("#") && SCAM_DOMAIN_PATTERN.test(line))
  ),
].sort(), popularSites);
logPopularDrops("scam-blocklist", scamPopularDropped);
// A real refresh should land in the same order of magnitude as what this
// was written against (~17,000) -- a near-empty parse means the source
// changed format under us, not that scam domains dried up.
if (scamBlocklistDomains.length < 5000) {
  throw new Error(
    `HaGeZi Fake parsed to only ${scamBlocklistDomains.length} domains -- refusing to ` +
      "ship a suspiciously small list; the source's format may have changed."
  );
}
writeFileSync(join(outDir, "scam-blocklist-domains.json"), JSON.stringify(scamBlocklistDomains));
liveFilterSources.push({
  name: "hageziFake",
  url: SCAM_BLOCKLIST_URL,
  text: scamBlocklistText,
  itemCount: scamBlocklistDomains.length,
});
const ownScamBlocklistRules = buildScamBlocklistRules(scamBlocklistDomains);
// Same 4.5MB ceiling as the main RULESETS loop above (Firefox's linter
// refuses to parse any non-binary file over 5MB) -- that constant is scoped
// to the loop it's declared in, so restated here rather than hoisted just
// for this one extra use.
const scamBlocklistChunks = chunkBySize(ownScamBlocklistRules, 4.5 * 1024 * 1024);
scamBlocklistChunks.forEach((chunkRules, index) => {
  const suffix = scamBlocklistChunks.length > 1 ? `-${index + 1}` : "";
  const file = `ruleset_scam-blocklist${suffix}.json`;
  writeFileSync(join(outDir, file), JSON.stringify(chunkRules));
  manifestEntries.push({
    id: `ruleset_scam-blocklist${suffix}`,
    group: "scam",
    category: "security",
    name:
      scamBlocklistChunks.length > 1
        ? `Moat: Scam-domain blocklist (${index + 1}/${scamBlocklistChunks.length})`
        : "Moat: Scam-domain blocklist",
    enabled: true,
    file,
    ruleCount: chunkRules.length,
  });
});

// Third-party, not sourced from AdGuard: Peter Lowe's Ad and tracking server
// list (pgl.yoyo.org, CC-BY-SA -- see NOTICE.md), a small (~3,500-domain),
// hand-curated ad-server list running continuously since 2003. Folded into
// the existing "trackers" group/toggle, same reasoning as
// ownTrackerExtraRules and the HaGeZi Fake fold-in above: another
// independent source for a category the user already has a toggle for.
// The `mimetype=plaintext` query param returns one bare hostname per line,
// no comments/formatting -- reuses the same SCAM_DOMAIN_PATTERN bare-
// hostname check as the HaGeZi Fake fetch above (the pattern itself
// isn't scam-specific, it's just the general "is this a plausible hostname"
// gate remote content is held to before it becomes a urlFilter).
const PETER_LOWE_URL =
  "https://pgl.yoyo.org/adservers/serverlist.php?hostformat=nohtml&showintro=0&mimetype=plaintext";
const peterLoweResponse = await fetchWithRetry(PETER_LOWE_URL);
if (!peterLoweResponse.ok) {
  throw new Error(
    `Failed to fetch Peter Lowe's Ad and tracking server list: ${peterLoweResponse.status} ${peterLoweResponse.statusText}`
  );
}
const peterLoweText = await peterLoweResponse.text();
const peterLoweDomains = [
  ...new Set(
    peterLoweText
      .split("\n")
      .map((line) => line.trim().toLowerCase())
      .filter((line) => line.length > 0 && !line.startsWith("#") && SCAM_DOMAIN_PATTERN.test(line))
  ),
].sort();
// Written against ~3,550 domains -- a near-empty parse means the source
// changed format under us, not that ad servers dried up.
if (peterLoweDomains.length < 1000) {
  throw new Error(
    `Peter Lowe's Ad and tracking server list parsed to only ${peterLoweDomains.length} domains -- refusing to ` +
      "ship a suspiciously small list; the source's format may have changed."
  );
}
writeFileSync(join(outDir, "peter-lowe-domains.json"), JSON.stringify(peterLoweDomains));
liveFilterSources.push({ name: "peterLowe", url: PETER_LOWE_URL, text: peterLoweText, itemCount: peterLoweDomains.length });
const { kept: peterLoweRules, consolidatedCount: peterLoweConsolidated } = consolidateSiblingRules(
  buildPeterLoweRules(peterLoweDomains)
);
if (peterLoweConsolidated > 0) {
  console.log(`Peter Lowe's list: ${peterLoweConsolidated} sibling rule(s) consolidated to an apex rule`);
}
const peterLoweChunks = chunkBySize(peterLoweRules, 4.5 * 1024 * 1024);
peterLoweChunks.forEach((chunkRules, index) => {
  const suffix = peterLoweChunks.length > 1 ? `-${index + 1}` : "";
  const file = `ruleset_peter-lowe${suffix}.json`;
  writeFileSync(join(outDir, file), JSON.stringify(chunkRules));
  manifestEntries.push({
    id: `ruleset_peter-lowe${suffix}`,
    group: "trackers",
    category: "ads",
    name:
      peterLoweChunks.length > 1
        ? `Moat: Tracking Protection filter (Peter Lowe's list, ${index + 1}/${peterLoweChunks.length})`
        : "Moat: Tracking Protection filter (Peter Lowe's list)",
    enabled: true,
    file,
    ruleCount: chunkRules.length,
  });
});

// Third-party, not sourced from AdGuard: oisd "small" (oisd.nl, MIT --
// see NOTICE.md), a community-maintained aggregate of dozens of independent
// ad/tracker/malware source lists -- broader redundant coverage than any
// single source Moat already ships. Deliberately the "small" variant, not
// "big" (~247,000 domains, checked directly against the live feed -- more
// than Moat's entire current rule count on its own, for thin marginal
// coverage)
// nor "nsfw"/"full" (small already excludes NSFW by design, matching the
// rest of this project's filter choices). Registered as its own Filter
// Lists toggle rather than folded into "trackers" like Peter Lowe's list
// above: at ~56,000 domains, aggressive-by-design community aggregates
// occasionally overblock a real site, and a user who hits that should be
// able to turn this one source off without losing core tracker blocking --
// see scripts/lib/oisdRules.mjs's header for the same reasoning restated
// next to the rule builder itself.
//
// oisd ships as an Adblock Plus filter list, not a bare-domain list. Rather
// than a general ABP-syntax-to-DNR compiler (real risk: exception rules,
// regex rules, and cosmetic rules all need different handling, and getting
// any of that wrong risks either silently under-blocking or, worse,
// mis-compiling an exception into a block), this only extracts lines that
// are *exactly* a plain domain-anchored block rule (`||domain^`, no
// modifiers) and drops everything else untouched -- conservative in
// coverage (some oisd rules are skipped) but never wrong in what it does
// keep. Verified directly against a live fetch that oisd "small" is, in
// fact, 100% plain `||domain^` lines end to end (no `@@` exceptions, no
// regex/cosmetic rules) -- the parse floor below re-checks that assumption
// on every run rather than trusting it stays true forever.
const oisdResponse = await fetchWithRetry(OISD_URL);
if (!oisdResponse.ok) {
  throw new Error(`Failed to fetch oisd small: ${oisdResponse.status} ${oisdResponse.statusText}`);
}
const oisdText = await oisdResponse.text();
const oisdDomains = parseOisdList(oisdText);
// Written against ~56,000 domains (the "small" variant's own "Entries:"
// header at fetch time) -- a near-empty parse means either the source
// changed format (e.g. started using modifiers/exceptions this parser
// deliberately doesn't handle) or genuinely shrank; either way this should
// never ship silently.
if (oisdDomains.length < OISD_MIN_DOMAINS) {
  throw new Error(
    `oisd small parsed to only ${oisdDomains.length} domains -- refusing to ship a suspiciously small list; ` +
      "the source's format may have changed (see scripts/update-filters.mjs's oisd section)."
  );
}
writeFileSync(join(outDir, "oisd-domains.json"), JSON.stringify(oisdDomains));
liveFilterSources.push({ name: "oisd", url: OISD_URL, text: oisdText, itemCount: oisdDomains.length });

// oisd is on in every preset, and about 70% of it repeats domains the `ads`
// group (also on in every preset) already blocks outright. Shipping those
// twice pushed the Standard preset, the fresh-install default, past
// Chrome's ~330,000 static-rule limit, so Chrome dropped the tracker lists
// on every new install (fixed 0.11.130). Only `ads` is pruned against:
// it's never off in a preset, so turning another group off can't silently
// take oisd coverage with it. Neither blocks top-level navigation
// (main_frame) since 0.11.279 (scripts/lib/linkRules.mjs), so pruning
// changes nothing that's blocked.
const adsBlockedDomains = new Set(
  manifestEntries
    .filter((entry) => entry.group === "ads")
    .flatMap((entry) => [...plainBlockedDomains(JSON.parse(readFileSync(join(outDir, entry.file), "utf8")))])
);
const oisdUniqueDomains = oisdDomains.filter((domain) => !isBlockedByDomainChain(domain, adsBlockedDomains));
console.log(
  `oisd: ${oisdDomains.length - oisdUniqueDomains.length} of ${oisdDomains.length} domains already blocked by the ads group, pruned`
);
// oisd mixes ad servers with analytics and other trackers, and packing
// merges its domains into rules that each list thousands of hosts, so the
// popup can't tell per match which kind it stopped. It counted every oisd
// block as an ad: GitHub's own analytics (collector.github.com) showed as
// 130 ads. Domains TrackerDB files as trackers (analytics, social,
// customer interaction...) go in their own ruleset, counted as trackers;
// the rest (ad servers, and the unknown domains that are mostly ad junk)
// stay counted as ads. Same "oisd" group, so one switch still covers both.
const OISD_AD_CATEGORIES = new Set(["advertising", "pornvertising", "hosting"]);
function trackerDbCategory(domain) {
  if (!trackerDb) return null;
  const labels = domain.split(".");
  for (let i = 0; i < labels.length - 1; i++) {
    const pattern = trackerDb.domains[labels.slice(i).join(".")];
    if (pattern) return trackerDb.patterns[pattern]?.category ?? null;
  }
  return null;
}
const isOisdTracker = (domain) => {
  const category = trackerDbCategory(domain);
  return category !== null && !OISD_AD_CATEGORIES.has(category);
};
const oisdParts = [
  { suffix: "", countAs: "ads", domains: oisdUniqueDomains.filter((domain) => !isOisdTracker(domain)) },
  { suffix: "-trackers", countAs: "trackers", domains: oisdUniqueDomains.filter(isOisdTracker) },
];
console.log(`oisd: ${oisdParts[1].domains.length} domains counted as trackers (TrackerDB), the rest as ads`);
const oisdChunkList = oisdParts.flatMap(({ suffix, countAs, domains }) => {
  const { kept, consolidatedCount } = consolidateSiblingRules(buildOisdRules(domains));
  if (consolidatedCount > 0) console.log(`oisd${suffix}: ${consolidatedCount} sibling rule(s) consolidated to an apex rule`);
  const chunks = chunkBySize(kept, 4.5 * 1024 * 1024);
  return chunks.map((rules, index) => ({ rules, countAs, suffix: `${suffix}${chunks.length > 1 ? `-${index + 1}` : ""}` }));
});
oisdChunkList.forEach(({ rules: chunkRules, countAs, suffix }, index) => {
  const file = `ruleset_oisd${suffix}.json`;
  manifestEntries.push({
    id: `ruleset_oisd${suffix}`,
    group: "oisd",
    category: "ads",
    name: `Community blocklist (oisd) (${index + 1}/${oisdChunkList.length})`,
    enabled: true,
    file,
    ruleCount: chunkRules.length,
    ...(countAs === "trackers" ? { countAs } : {}),
  });
  writeFileSync(join(outDir, file), JSON.stringify(chunkRules));
});

// Privacy Badger's crawler-found trackers that the lists above don't already
// block (scripts/lib/pbTrackerRules.mjs). In the "trackers" group, so the
// Trackers switch covers them too. Checked against every group on in the
// default preset (ads, trackers, oisd) so no domain is blocked twice.
const pbAlreadyBlocked = new Set(
  manifestEntries
    .filter((entry) => ["ads", "trackers", "oisd"].includes(entry.group))
    .flatMap((entry) => [...plainBlockedDomains(JSON.parse(readFileSync(join(outDir, entry.file), "utf8")), { allowResourceTypes: true, allowThirdParty: true })])
);
const pbTrackers = buildPbTrackerRules(privacyBadger, {
  alreadyBlocked: pbAlreadyBlocked,
  psl,
  companyOf: (domain) => (trackerDb ? lookupCompany(domain, trackerDb) : null),
});
writeFileSync(join(outDir, "ruleset_pb-trackers.json"), JSON.stringify(pbTrackers.rules));
manifestEntries.push({
  id: "ruleset_pb-trackers",
  group: "trackers",
  category: "ads",
  name: "Moat: Tracking Protection filter (Privacy Badger)",
  enabled: true,
  file: "ruleset_pb-trackers.json",
  ruleCount: pbTrackers.rules.length,
});
for (const [id, company] of pbTrackers.companies) (ruleCompanies["ruleset_pb-trackers"] ??= {})[id] = company;
console.log(
  `Privacy Badger trackers: ${pbTrackers.domains.length} domains in ${pbTrackers.rules.length} rules; left out ` +
    Object.entries(pbTrackers.skipped).map(([why, list]) => `${list.length} ${why}`).join(", ")
);

// Hosts the tracker lists block outright (cookieblock below picks from them).
// The same-company exemption that used these was removed in 0.11.351: Moat
// blocks a tracker on its own company's sites too (strict blocking plan).
const rulesOf = (groups) => manifestEntries.filter((entry) => groups.includes(entry.group)).map((entry) => JSON.parse(readFileSync(join(outDir, entry.file), "utf8")));
const trackerHosts = new Set(rulesOf(["trackers"]).flatMap((rules) => [...plainBlockedDomains(rules, { allowResourceTypes: true, allowThirdParty: true })]));

// What sites need loads without cookies instead of being blocked
// (scripts/lib/cookieblockRules.mjs). In the "tracker-cookies" group: with
// cookie stripping off, these stay blocked.
const oisdTrackerRules = manifestEntries.filter((entry) => entry.id === "ruleset_oisd-trackers").map((entry) => JSON.parse(readFileSync(join(outDir, entry.file), "utf8")));
const cookieblockCandidates = new Set([...trackerHosts, ...oisdTrackerRules.flatMap((rules) => [...plainBlockedDomains(rules, { allowResourceTypes: true, allowThirdParty: true })])]);
// Hosts an ad rule names; oisd's tracker part isn't ads.
const cookieblockAdHosts = new Set(
  manifestEntries
    .filter((entry) => entry.group === "ads" || (entry.group === "oisd" && entry.id !== "ruleset_oisd-trackers"))
    .map((entry) => JSON.parse(readFileSync(join(outDir, entry.file), "utf8")))
    .flatMap((rules) => rules.filter((rule) => rule.action.type === "block").flatMap((rule) => [...(rule.condition.requestDomains ?? []), extractRuleDomain(rule.condition.urlFilter)].filter(Boolean)))
);
const cookieblock = buildCookieblockRules(cookieblockCandidates, cookieblockAdHosts, trackerDbCategory);
writeFileSync(join(outDir, "ruleset_cookieblock.json"), JSON.stringify(cookieblock.rules));
manifestEntries.push({
  id: "ruleset_cookieblock",
  group: "tracker-cookies",
  category: "ads",
  name: "Moat: load what sites need without cookies",
  enabled: true,
  file: "ruleset_cookieblock.json",
  ruleCount: cookieblock.rules.length,
});
console.log(`Cookieblock: ${cookieblock.named.length} fraud-check and PayPal domains, ${cookieblock.parts.length} hosts for page parts, load without cookies`);

// Opt-in page blocks for the ad and tracker domains (scripts/lib/adPageRules.mjs).
// Off at install and until switched on: filterPresets.ts's OFF_UNTIL_ASKED.
const adPageRules = buildAdPageRules(
  manifestEntries.filter(isAdPageSource).map((entry) => JSON.parse(readFileSync(join(outDir, entry.file), "utf8")))
);
writeFileSync(join(outDir, `ruleset_${AD_PAGES_GROUP}.json`), JSON.stringify(adPageRules));
manifestEntries.push({
  id: `ruleset_${AD_PAGES_GROUP}`,
  group: AD_PAGES_GROUP,
  category: "ads",
  name: "Ad and tracker sites (pages)",
  enabled: false,
  file: `ruleset_${AD_PAGES_GROUP}.json`,
  ruleCount: adPageRules.length,
  countAs: "ads",
});
console.log(`Ad and tracker sites as pages: ${adPageRules.reduce((n, rule) => n + rule.condition.requestDomains.length, 0)} domains in ${adPageRules.length} rules`);

// Move every security ruleset into its own priority band, above a paused
// site's allowAllRequests rule and the user's "Never block" rules (see
// src/shared/rulePriorities.ts). Pausing a site or allowing it then beats
// every ad/tracker rule, while known phishing/malware/scam domains stay
// blocked. Adding one offset to every rule keeps each list's own internal
// ordering (its exceptions still beat its blocks). validate-rules.mjs checks
// the bands.
//
// The same pass drops whole-site blocks of link hosts every customer of an
// email or link service shares (scripts/lib/linkRules.mjs).
let shiftedSecurityRules = 0;
let sharedLinkBlocksDropped = 0;
for (const entry of manifestEntries.filter((e) => e.category === "security")) {
  const path = join(outDir, entry.file);
  const all = JSON.parse(readFileSync(path, "utf8"));
  const kept = all.map(withoutSharedLinkBlocks);
  sharedLinkBlocksDropped += kept.filter((rule, i) => rule !== all[i]).length;
  const rules = kept.filter(Boolean);
  entry.ruleCount = rules.length;
  for (const rule of rules) rule.priority = (rule.priority ?? 1) + SECURITY_PRIORITY_OFFSET;
  shiftedSecurityRules += rules.length;
  writeFileSync(path, JSON.stringify(rules));
}
console.log(`Security rulesets: ${shiftedSecurityRules} rules moved into the security priority band`);
console.log(`Security rulesets: ${sharedLinkBlocksDropped} whole-site block(s) of shared link hosts left out`);

writeFileSync(
  join(outDir, "manifest.json"),
  JSON.stringify(manifestEntries, null, 2)
);

// The tracker and ad lists' plainly blocked domains, per group. A build input
// for scripts/build-ad-rules.mjs only: since 0.11.283 it isn't shipped, and
// CNAME uncloaking reads the same domains from the rulesets themselves
// (src/background/cnameDestinations.ts, src/shared/blockedDomains.ts).
const UNCLOAK_GROUPS = ["trackers", "ads"];
const uncloakDomains = Object.fromEntries(
  UNCLOAK_GROUPS.map((group) => {
    const domains = new Set();
    for (const entry of manifestEntries.filter((e) => e.group === group)) {
      const rules = JSON.parse(readFileSync(join(outDir, entry.file), "utf8"));
      for (const domain of plainBlockedDomains(rules, { allowResourceTypes: true })) domains.add(domain);
    }
    return [group, [...domains].sort()];
  })
);
writeFileSync(join(outDir, "uncloak-domains.json"), JSON.stringify(uncloakDomains));
console.log(
  `uncloak-domains.json: ${UNCLOAK_GROUPS.map((group) => `${uncloakDomains[group].length} ${group}`).join(", ")} domains`
);
// Rules that match a request without stopping it: allow exceptions,
// header edits (AdGuard's Permissions-Policy hardening and our own Sec-GPC
// match every page load), and $removeparam URL cleaning. getMatchedRules()
// reports them like any block, so the popup's "blocked" count would include
// them (6 "blocked" on example.com, which loads nothing). Listed per ruleset
// so src/background/matchStats.ts can drop them before counting. Block rules
// and extensionPath redirects (an ad script swapped for a stub) still count.
const uncountedRules = {};
for (const entry of manifestEntries) {
  const rules = JSON.parse(readFileSync(join(outDir, entry.file), "utf8"));
  const ids = rules
    .filter((rule) => !(rule.action.type === "block" || rule.action.redirect?.extensionPath))
    .map((rule) => rule.id);
  if (ids.length > 0) uncountedRules[entry.id] = ids;
}
writeFileSync(join(outDir, "uncounted-rules.json"), JSON.stringify(uncountedRules));
console.log(
  `uncounted-rules.json: ${Object.values(uncountedRules).reduce((sum, ids) => sum + ids.length, 0)} non-blocking rules`
);

// Hand-curated additions, same convention as ad-networks.json/seo-spam-domains.json/
// circumvention-services.json -- domains confirmed (not guessed) to redirect
// to something worth closing (a popup/scam page) that AdGuard's own popups/
// url-tracking filters don't happen to catch yet. Merged in here so a manual
// finding survives every future `filters:update` regeneration instead of
// being silently overwritten the next time this script runs.
const knownPopupScamDomains = JSON.parse(
  readFileSync(join(root, "rules", "known-popup-scam-domains.json"), "utf8")
);
for (const domain of knownPopupScamDomains) redirectDomains.add(domain);

const redirectDomainsJson = JSON.stringify([...redirectDomains].sort());
writeFileSync(join(outDir, "redirect-domains.json"), redirectDomainsJson);

// Also written to a *tracked* path (unlike rules/dnr/, which is gitignored
// build output): the background worker polls this file straight off
// raw.githubusercontent.com (see background/liveUpdates.ts), so whatever's
// committed here is live within ~a day for every installed copy of the
// extension, without needing a new store release. Publishing a refresh is
// just: run this script, commit live/redirect-domains.json, push -- no
// scheduled/unattended automation writes to the repo on its own.
const liveDir = join(root, "live");
mkdirSync(liveDir, { recursive: true });
writeFileSync(join(liveDir, "redirect-domains.json"), redirectDomainsJson);

writeFileSync(join(outDir, "rule-companies.json"), JSON.stringify(ruleCompanies));

// Sites the page pop-up guard runs on (scripts/lib/popupSites.mjs). A yearly
// uBO file that doesn't exist yet (early January) is skipped.
const popupSiteTexts = [];
for (const url of popupSiteSources()) {
  const response = await fetchWithRetry(url);
  if (response.status === 404 && /filters-d{4}.txt$/.test(url)) continue;
  if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  popupSiteTexts.push(await response.text());
}
const popupSites = parsePopupSites(popupSiteTexts);
// About 12,000 in 2026-11: far fewer means a source changed format.
if (popupSites.length < 4000) throw new Error(`Only ${popupSites.length} pop-up sites parsed; check the sources' format`);
writeFileSync(join(outDir, "popup-sites.json"), JSON.stringify(popupSites));
console.log(`popup-sites.json: ${popupSites.length} sites the pop-up guard runs on`);

// company-name -> { description, url } for the companies actually attributed
// above, for the Settings "Trackers" tab (src/options/trackerView.ts). Fetched
// lazily by the options page, never bundled into the popup.
const attributedCompanyNames = new Set();
for (const byRuleId of Object.values(ruleCompanies)) {
  for (const name of Object.values(byRuleId)) attributedCompanyNames.add(name);
}
const companyInfo = trackerDb ? buildCompanyInfo(attributedCompanyNames, trackerDb) : {};
writeFileSync(join(outDir, "company-info.json"), JSON.stringify(companyInfo));

// Copy only the resource files $redirect rules actually reference (not
// every file @adguard/scriptlets ships) into a tracked-shaped build output,
// mirrored by scripts/build.mjs into web-accessible-resources/redirects/ so
// the extensionPath values already baked into the rules above resolve as-is.
for (const name of neededRedirectResources) {
  cpSync(join(redirectResourcesSourceDir, name), join(redirectResourcesOutDir, name));
}

const total = manifestEntries.reduce((sum, r) => sum + r.ruleCount, 0);
console.log(`\nWrote ${manifestEntries.length} rulesets, ${total} total rules -> rules/dnr/`);
console.log(`Extracted ${redirectDomains.size} known ad-redirect domains -> rules/dnr/redirect-domains.json and live/redirect-domains.json`);
console.log(
  `Kept ${neededRedirectResources.size} $redirect resource file(s) -> rules/redirect-resources/` +
    (droppedRedirectRules > 0
      ? ` (${droppedRedirectRules} $redirect rule(s) still dropped -- referenced resource(s) not shipped by @adguard/scriptlets)`
      : "")
);
const attributedRuleCount = Object.values(ruleCompanies).reduce((sum, m) => sum + Object.keys(m).length, 0);
console.log(
  trackerDb
    ? `Attributed ${attributedRuleCount} rules to a company via TrackerDB -> rules/dnr/rule-companies.json`
    : "TrackerDB not found (npm install @ghostery/trackerdb) -- skipped company attribution"
);
if (trackerDb) {
  console.log(
    `Described ${Object.keys(companyInfo).length}/${attributedCompanyNames.size} attributed companies -> rules/dnr/company-info.json`
  );
}

// Read the previously-committed record BEFORE overwriting it, so a hash
// that differs from last time can actually be reported as "CHANGED" --
// writeLiveFilterSourceProvenance computes each source's hash internally,
// so the new one is read back afterward rather than recomputed here.
const previousProvenance = readPreviousLiveFilterSourceProvenance(root);
const provenancePath = writeLiveFilterSourceProvenance(root, liveFilterSources);
const newProvenance = readPreviousLiveFilterSourceProvenance(root);
for (const source of liveFilterSources) {
  const previousHash = previousProvenance?.sources?.[source.name]?.sha256;
  const newHash = newProvenance.sources[source.name].sha256;
  const status = previousHash === undefined ? "first run" : previousHash === newHash ? "unchanged" : "CHANGED";
  console.log(`Live filter source '${source.name}': ${source.itemCount} entries, ${status} -> ${provenancePath}`);
}
