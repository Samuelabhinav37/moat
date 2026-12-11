export interface Settings {
  /** Hostnames where protection is fully paused. */
  disabledSites: string[];
  /** When a timed pause ends, as epoch milliseconds, keyed by a hostname in
   * disabledSites. A paused site with no entry here stays paused until
   * resumed. background/pauseExpiry.ts ends each one on time. */
  pausedUntil: Record<string, number>;
  /** When and where each site in disabledSites was paused, so Exceptions can
   * say "From the popup, 3 days ago". Sites paused before this was recorded
   * simply have no entry. */
  pauseInfo: Record<string, PauseInfo>;
  /** Master on/off switch. */
  enabled: boolean;
  /**
   * Browser-wide toggles via the `privacy` API, applied via
   * background/privacySettings.ts. Off by default: unlike everything else
   * in this extension, these change behavior outside of what's on-screen,
   * so they need an explicit opt-in rather than being silently on.
   */
  webrtcLeakProtection: boolean;
  blockThirdPartyCookies: boolean;
  /**
   * Firefox-only engine-level settings, not something Moat implements
   * itself -- see background/privacySettings.ts. `resistFingerprinting`
   * (letterboxing, font-list restriction, timer-precision clamping) and
   * `firstPartyIsolate` (Total-Cookie-Protection-style storage
   * partitioning) are both real `browser.privacy.websites` BrowserSettings
   * Mozilla ships, and both do things a content-script/DNR-based extension
   * fundamentally cannot replicate on its own (see the Tor Browser research
   * behind the fingerprint-seed fix elsewhere in this file). `undefined` on
   * Chrome, which doesn't expose this API surface to extensions at all --
   * applyPrivacySettings() already no-ops safely there, same as every other
   * feature-detected `privacy.*` setting. Off by default, same reasoning as
   * webrtcLeakProtection/blockThirdPartyCookies above: a real behavior
   * change outside what's on-screen, and resistFingerprinting specifically
   * carries the same real "can occasionally change what a page observes"
   * cost Moat's own fingerprintResistance has.
   */
  firefoxResistFingerprinting: boolean;
  firefoxFirstPartyIsolate: boolean;
  /**
   * Canvas/AudioContext/WebGL noise + navigator property bucketing. Off by
   * default: unlike blocking, this can occasionally change what a page
   * observes (e.g. a canvas-based CAPTCHA), so it needs an explicit opt-in.
   */
  fingerprintResistance: boolean;
  /** Generated once per install (see background/settings.ts), empty until then. */
  fingerprintSeed: string;
  /**
   * On by default (as of the fingerprint-scoping fix below): bridge.ts uses
   * a seed from browser.storage.session instead of fingerprintSeed above --
   * fresh each browser restart, closer to Brave's model -- since a
   * fingerprint that never changes can itself become a durable identifier.
   * Kept as a real, user-visible toggle rather than removed outright: an
   * install-permanent seed is a deliberate choice for someone who's decided
   * the stability is worth it, not something to take away silently. Only
   * has an effect when fingerprintResistance is also on. Whichever seed is
   * in play is also scoped per top-level site before it ever reaches a page
   * -- see background/settings.ts's scopeFingerprintSeedToSite() -- so
   * turning this off no longer means "one identical fingerprint everywhere
   * forever," only "one seed per site instead of one seed per site per
   * session."
   */
  fingerprintRotatePerSession: boolean;
  /**
   * Per-filter-list overrides, keyed by the group slug in rules/rulesets.json
   * (e.g. "ads", "trackers", "cookie-notices"). Only stores what the user
   * actually changed -- a group with no entry here keeps whatever `enabled`
   * state it shipped with, so we never have to reconcile all 18 rulesets on
   * every startup, only the ones someone touched.
   */
  filterGroups: Record<string, boolean>;
  /** Extra domains to block outright, beyond the bundled filter lists. */
  customBlockedDomains: string[];
  /** Exceptions -- never block these, even if a filter list or custom block rule would. */
  customAllowedDomains: string[];
  /** Element-picker picks that should persist -- hostname -> CSS selectors to hide there. */
  customCosmeticRules: Record<string, string[]>;
  /** Same shape as customCosmeticRules, but grayed out (filter: grayscale)
   * instead of hidden -- for elements picked to tone down, not remove. */
  customGrayscaleRules: Record<string, string[]>;
  /**
   * Best-effort dimming of in-stream video ads on YouTube (they share the
   * same player as real content, so they can't be blocked outright) --
   * see content/youtubeAdDimmer.ts. On by default: verified live against a
   * real ad (2026-08-23) using two independent DOM signals. Still a
   * heuristic tied to YouTube's current markup, not a guaranteed mechanism,
   * so it stays a real toggle rather than being unconditional.
   */
  grayscaleUnblockableAds: boolean;
  /**
   * Continuously scans Instagram and YouTube feeds for the literal
   * "Sponsored"/"Ad"/"Paid partnership" label as new posts render (infinite
   * scroll), and hides the whole post -- catches sponsored content whose
   * class names are randomized specifically to defeat fixed selectors. Off
   * by default: a text-label match, not a fixed rule, so it carries a
   * small false-positive risk a fixed selector doesn't -- opt in if you
   * want feeds fully cleaned rather than just what static rules catch.
   */
  aggressiveFeedAdRemoval: boolean;
  /**
   * Auto-clicks the "reject"/"decline" path on cookie-consent banners
   * using a small interpreter for Consent-O-Matic's declarative rule
   * format (inert JSON describing which selector to click, never
   * arbitrary injected JS) -- see content/consentRejector.ts. On by
   * default since it only ever picks the "reject" path. It still clicks
   * things on a page on your behalf, so it has its own switch.
   */
  cookieBannerAutoReject: boolean;
  /**
   * Firefox-only real CNAME uncloaking via browser.dns.resolve() -- see
   * background/cnameUncloak.ts. Chrome has no equivalent API at all, a
   * hard platform gap, not a toggle Moat can offer there. Off by default:
   * it's a per-candidate-request DNS resolution, a different (if small)
   * cost/trust profile than everything else here.
   */
  cnameUncloaking: boolean;
  /**
   * Mirrors settings (excluding fingerprintSeed) to browser.storage.sync so
   * a fresh install can seed itself from an existing synced copy -- see
   * settings.ts's seedFromSyncIfEmpty(). Off by default: this sends your
   * custom rules/filter choices through your browser's own sync account,
   * a real behavior change outside what's on-screen. Last-write-wins, no
   * live cross-device merge -- not a real-time sync engine.
   */
  syncEnabled: boolean;
  /** Light or dark pages. "system" follows the device. Each page also keeps
   * a copy in localStorage so it can paint in the right theme before
   * storage answers (see ui/theme.ts). */
  theme: "system" | "light" | "dark";
  /**
   * Checks password field values against HIBP's Pwned Passwords k-anonymity
   * API (only a 5-character SHA-1 prefix ever leaves the device -- see
   * content/leakedPasswordCheck.ts) on blur/submit, and shows a non-blocking
   * inline warning if a match is found. Off by default: this is a network
   * request containing a hash derived from what the user typed, a materially
   * different trust boundary than anything else in this extension, even
   * though HIBP's own k-anonymity design means the full password/hash is
   * never transmitted.
   */
  leakedPasswordCheck: boolean;
  /**
   * Sets the browser's own camera/microphone/location content-setting
   * default to "block" for every origin (see background/permissionGuard.ts)
   * so a site can't ambush you with the native permission prompt the
   * instant it loads. Off by default, independently toggleable per kind:
   * this is a real behavior change (camera/mic/location genuinely stop
   * working on a site until explicitly allowed), not just a cosmetic
   * blocking rule.
   */
  permissionGuardCamera: boolean;
  permissionGuardMicrophone: boolean;
  permissionGuardLocation: boolean;
  /**
   * Hides Google/Bing/DuckDuckGo organic search results whose link domain
   * matches a curated low-quality/content-farm list (see
   * content/searchSlopFilter.ts, rules/seo-spam-domains.json) behind a
   * "show" toggle. Off by default: this is a curated-domain match, not a
   * verified "this is AI slop" signal, so it carries real false-positive
   * risk a fixed ad-network list doesn't -- deliberately conservative, not
   * exhaustive.
   */
  hideSeoSpamResults: boolean;
  /**
   * Per-hostname overrides for a small subset of settings (see
   * shared/perSiteOverrides.ts's OVERRIDABLE_KEYS), keyed by hostname. A
   * hostname with no entry, or a key missing from its entry, falls back to
   * the matching global setting above -- this is additive/quiet by design,
   * never a second source of truth for settings this map doesn't cover.
   */
  perSiteOverrides: Record<string, Partial<Pick<Settings, OverridableSettingKey>>>;
  /** How far "Fix this site" has gone on each hostname (shared/siteFixes.ts):
   * 1 pop-ups allowed, 2 page protections off too, 3 requests allowed too. */
  siteFixes: Record<string, 1 | 2 | 3>;
  /** Hosts allowed on one site from the popup's "Allow it here"
   * (shared/troubleSuspects.ts): site hostname -> hosts. */
  siteAllows: Record<string, string[]>;
}

/** Settings a per-site override can apply to -- see shared/perSiteOverrides.ts. */
export type OverridableSettingKey =
  | "fingerprintResistance"
  | "cookieBannerAutoReject"
  | "aggressiveFeedAdRemoval"
  | "hideSeoSpamResults";

/** Where a pause came from: Moat's icon, the Sites table, the Exceptions
 * add box, or the "Report a mistake" page. */
export type PauseSource = "popup" | "sites" | "exceptions" | "report";
export const PAUSE_SOURCES: readonly PauseSource[] = ["popup", "sites", "exceptions", "report"];

export interface PauseInfo {
  /** When the pause started (epoch ms). */
  at: number;
  from?: PauseSource;
}

export const DEFAULT_SETTINGS: Settings = {
  disabledSites: [],
  pausedUntil: {},
  siteFixes: {},
  siteAllows: {},
  pauseInfo: {},
  enabled: true,
  webrtcLeakProtection: false,
  blockThirdPartyCookies: false,
  firefoxResistFingerprinting: false,
  firefoxFirstPartyIsolate: false,
  fingerprintResistance: false,
  fingerprintSeed: "",
  fingerprintRotatePerSession: true,
  filterGroups: {},
  customBlockedDomains: [],
  customAllowedDomains: [],
  customCosmeticRules: {},
  customGrayscaleRules: {},
  grayscaleUnblockableAds: true,
  aggressiveFeedAdRemoval: true,
  cookieBannerAutoReject: true,
  cnameUncloaking: false,
  syncEnabled: false,
  theme: "system",
  leakedPasswordCheck: false,
  permissionGuardCamera: false,
  permissionGuardMicrophone: false,
  permissionGuardLocation: false,
  hideSeoSpamResults: false,
  perSiteOverrides: {},
};

export const STORAGE_KEY = "settings";

// storage.local key holding the sanitised live cosmetic-fix map
// ({ hostname: [selector, ...] }). Written by background/liveUpdates.ts,
// read by content/cosmeticFilter.ts. Here (not in either module) so a
// content script doesn't have to import a background module for it.
export const LIVE_COSMETIC_FIXES_KEY = "liveCosmeticFixes";

// storage.local key holding the last validated live redirect-domain list.
// Written by liveUpdates.ts, re-read by popupGuard.ts on every service-worker
// start so the tab safety net's live slice survives a cold start even when the
// freshness guard skips that day's network fetch. (The dynamic DNR block rules
// this list also produces are already durable across restarts.)
export const LIVE_REDIRECT_DOMAINS_KEY = "liveRedirectDomains";

// storage.local key holding the sanitised YouTube-scoped quick-fix selector
// map ({ hostname: [selector, ...] }, same shape as LIVE_COSMETIC_FIXES_KEY).
// Written by background/liveUpdates.ts on its own, much shorter-period alarm
// -- YouTube's ad-slot markup churns faster than the general channel's daily
// cadence can track -- and merged in by background/cosmeticInject.ts the same
// way as the general live-fix map.
export const LIVE_YOUTUBE_QUICK_FIXES_KEY = "liveYoutubeQuickFixes";

export type GuardBlockKind = "window-open" | "synthetic-click";

export interface BlockedMessage {
  type: "blocked";
  kind: GuardBlockKind;
  url: string | null;
  clicked?: boolean;
}

/** Background to a tab's top frame: show "Pop-up blocked" with Allow. */
export interface PopupNoticeMessage {
  type: "popup-notice";
  url: string | null;
}

/** The notice's Allow: allow pop-ups on this site, open the one stopped. */
export interface AllowPopupsMessage {
  type: "allow-popups";
  url: string | null;
}

export interface GetStatusMessage {
  type: "get-status";
}

export interface StatusResponse {
  hostname: string;
  siteDisabled: boolean;
  enabled: boolean;
  blockedOnTab: number;
  /** Blocks in blockedOnTab not yet covered by `breakdown`: the total comes
   * from a quota-free live count, the split from getMatchedRules, which
   * Chrome rate-limits (see background/liveBlocks.ts). 0 when they agree. */
  unsorted: number;
  /** Real counts from declarativeNetRequest's own match feedback (Chrome
   * only -- see background/matchStats.ts) plus the popup/redirect firewall's
   * real-time catches, folded into "popups". */
  breakdown: { ads: number; trackers: number; popups: number };
  /** Optional "by company" detail for the same tab (company name -> count),
   * sourced from Ghostery's TrackerDB -- see shared/matchedRuleCompanies.ts.
   * Most blocked requests have no entry; empty object when none apply. */
  companyBreakdown: Record<string, number>;
  /** Filter-list groups the browser's shared DNR rule budget forced off
   * even though settings ask for them on (see background/filterGroups.ts's
   * drop-priority retry). Empty in the normal case. The popup shows a
   * one-line notice when non-empty; the full detail + per-list badges are
   * on the options page. */
  droppedFilterGroups: string[];
  /** Which permission-guard kinds are currently blocking by default -- the
   * popup uses this to only show its "Allow camera/mic/location here"
   * actions for a kind that's actually on (see background/permissionGuard.ts). */
  permissionGuard: { camera: boolean; microphone: boolean; location: boolean };
}

export interface ToggleSiteMessage {
  type: "toggle-site";
  hostname: string;
  disabled: boolean;
  /** Pause only until this time (epoch ms). Omitted: until resumed. */
  until?: number;
  /** Where the pause came from, recorded in Settings.pauseInfo. */
  from?: PauseSource;
}

/** "Fix this site" in the popup (shared/siteFixes.ts). Answers with the
 * new step: 1-3, or 4 when it paused the site. */
export interface FixSiteMessage {
  type: "fix-site";
  hostname: string;
}

export interface UndoSiteFixMessage {
  type: "undo-site-fix";
  hostname: string;
}

/** The blocked host most likely to have broken this site's page, from the
 * trouble log (shared/troubleSuspects.ts). Answers with { host, company? } or null. */
export interface GetTroubleSuspectMessage {
  type: "get-trouble-suspect";
  hostname: string;
}

/** "Allow it here": host loads on hostname's pages, nowhere else. */
export interface AllowOnSiteMessage {
  type: "allow-on-site";
  hostname: string;
  host: string;
}

/** Sent by the popup's per-site "Customize for this site" panel -- see
 * shared/perSiteOverrides.ts. `value: null` clears the override for that
 * hostname/key, reverting to the global setting. */
export interface SetPerSiteOverrideMessage {
  type: "set-per-site-override";
  hostname: string;
  key: OverridableSettingKey;
  value: boolean | null;
}

/** Sent by the popup's "Allow camera/mic/location on this site" action --
 * see background/permissionGuard.ts's allowPermissionGuardOrigin(). */
export interface AllowPermissionGuardOriginMessage {
  type: "allow-permission-guard-origin";
  hostname: string;
  kind: "camera" | "microphone" | "location";
}

/** Sent by the Settings page's "Trackers" tab -- which has no page of its
 * own -- to get the company breakdown for whatever normal tab the user last
 * had open (see background/lastNormalTab.ts). */
export interface GetCompanyBreakdownMessage {
  type: "get-company-breakdown";
}

export interface CompanyBreakdownResponse {
  /** Hostname of the remembered tab, or "" if there isn't one yet. */
  hostname: string;
  /** company name -> blocked-request count, same shape as StatusResponse's. */
  companyBreakdown: Record<string, number>;
  /** False where declarativeNetRequest.getMatchedRules is unavailable
   * (Firefox), so the page can explain the empty list rather than implying
   * "no trackers". */
  supported: boolean;
}

/** Sent by elementPicker.ts (content script) -- kept as an explicit message rather than
 * importing the full settings module into that content script's bundle. */
export interface SaveCosmeticRuleMessage {
  type: "save-cosmetic-rule";
  hostname: string;
  selector: string;
}

/** Same idea as SaveCosmeticRuleMessage, for the picker's "Gray out" mode. */
export interface SaveGrayscaleRuleMessage {
  type: "save-grayscale-rule";
  hostname: string;
  selector: string;
}

/** One declarativeNetRequest.onRuleMatchedDebug match, kept for the
 * diagnostic logger page (src/logger/). This event only fires for
 * extensions loaded unpacked (Chrome dev mode), never a Web Store install --
 * see background/ruleLogger.ts. */
export interface LoggedMatch {
  timestamp: number;
  url: string;
  method: string;
  /** chrome.declarativeNetRequest.RequestDetails.type, e.g. "script"/"image"/"xmlhttprequest". */
  type: string;
  ruleId: number;
  rulesetId: string;
}

export interface GetLogEntriesMessage {
  type: "get-log-entries";
}

export interface GetReportContextMessage {
  type: "get-report-context";
  /** The tab the report is about, for the addresses Moat blocked there. */
  tabId?: number;
}

export interface ExportSettingsMessage {
  type: "export-settings";
}

export interface ImportSettingsMessage {
  type: "import-settings";
  payload: unknown;
}

export interface ImportSettingsResponse {
  ok: boolean;
}

export interface GetUiNoticesMessage {
  type: "get-ui-notices";
}

export interface DismissUpdateNoticeMessage {
  type: "dismiss-update-notice";
}

export interface DismissOnboardingMessage {
  type: "dismiss-onboarding";
}

/** Deliberately hostname-only, not the full URL -- avoids leaking a page's
 * tracking/session query-string params into a public GitHub issue body. */
export interface ReportContextResponse {
  hostname: string;
  /** Human-readable names of filter groups currently enabled globally (not
   * per-request match data, which is Chrome-only via getMatchedRules -- this
   * stays cheap and identical on both browsers). */
  enabledFilterGroups: string[];
  /** Hosts Moat blocked on that tab's current page, most-blocked first, at
   * most 30. Empty where Moat can't watch requests or no tab was given. */
  blockedHosts: string[];
}

/** One heuristic's per-page-load state for the Diagnostics page (DR-16):
 * whether it's on at all, whether it has anything to do on this hostname
 * (see shared/heuristicScope.ts's heuristicAppliesTo), and how many times it
 * actually fired since the current page loaded. `fired` is null rather than
 * a zeroed object when it hasn't fired at all this page load, so the UI can
 * tell "hasn't fired yet" apart from "fired, 0 is a real count" (never a
 * real state, but keeps the type honest about what "no data" looks like). */
export interface DiagnosticsHeuristicRow {
  id: UsageSignal;
  on: boolean;
  appliesHere: boolean;
  fired: { count: number; lastFiredAt: number } | null;
}

export interface LogEntriesResponse {
  /** False when chrome.declarativeNetRequest.onRuleMatchedDebug doesn't
   * exist -- a Web Store/production build, Firefox, or Chrome without dev
   * mode -- so the logger page can show a clear reason instead of an empty
   * list. Scoped to the rule-matches table only (DR-17) -- the heuristics
   * rows below work on every build regardless of this flag. */
  supported: boolean;
  hostname: string;
  /** Requests blocked on the tab's current page, on every build. */
  blocked?: number;
  entries: LoggedMatch[];
  heuristics: DiagnosticsHeuristicRow[];
}

/** Sent by warning.ts on load -- only ever reachable at all when an org's
 * Athena-pushed policy named the domain that redirected here, so this is
 * never exercised on a normal install. */
export interface GetAthenaBlockReasonMessage {
  type: "get-athena-block-reason";
}

export interface AthenaBlockReasonResponse {
  /** Null if the sending tab has no recorded reason -- e.g. warning.html
   * opened directly rather than via an actual policy redirect. The page
   * shows a generic message rather than guessing a hostname in that case. */
  hostname: string | null;
}

/** Sent by Moat's block page: "Open anyway" for the site this tab was
 * stopped on (see background/proceedRules.ts). Carries no address: the
 * worker uses the one it recorded. */
export interface OpenBlockedPageMessage {
  type: "open-blocked-page";
}

export interface ReportAthenaOverrideMessage {
  type: "report-athena-override";
  reason: string;
}

/** What background/cosmeticIndex.ts's cosmeticSliceFor() returns for one
 * hostname -- the bundled cosmetic rules that apply up front. Consumed
 * worker-side by background/cosmeticInject.ts, which merges the user's own
 * custom / element-picker / live-fix selectors and injects the lot as a
 * user-origin stylesheet on webNavigation.onCommitted (there's no
 * get-cosmetic-slice message any more -- the page thread does no <style>
 * work). hostname, not URL: selectors match same-or-parent-domain and
 * nothing downstream needs the path or query. */
export interface CosmeticSliceResponse {
  /** Bundled per-domain (and parent-domain) element-hiding selectors for
   * this hostname, minus its exceptions. */
  domainSelectors: string[];
  /** Bundled CSS-injection rules (generic + per-domain, e.g. AdGuard `#$#`),
   * each its own `[selector, declaration]` pair, minus exceptions. */
  injectRules: Array<[selector: string, declaration: string]>;
  /** The always-on generic slice: generic selectors with no anchoring
   * class/id token, minus exceptions. */
  genericHigh: string[];
  /** Whether the token-anchored generic index is non-empty. */
  hasTokenIndex: boolean;
}

/** Sent repeatedly by content/cosmeticSurveyor.ts as new class/id tokens
 * appear in the DOM: the hashes of those tokens, answered with the bundled
 * generic selectors filed under them (minus this hostname's exceptions). */
export interface GetCosmeticGenericsMessage {
  type: "get-cosmetic-generics";
  hostname: string;
  /** tokenHash() values -- short base-36 strings. Capped at the boundary. */
  hashes: string[];
}

export interface CosmeticGenericsResponse {
  selectors: string[];
}

/** One procedural (extended-selector) cosmetic rule -- the ones a plain
 * <style> can't express. Built from the filter lists by
 * scripts/lib/parseProceduralSelector.mjs, evaluated against the live DOM by
 * src/content/proceduralCosmetic.ts. Compact keys: it ships in
 * cosmetics-meta.json and crosses the message boundary per navigation. */
export type ProceduralTask =
  | ["has-text", string] // substring, or "/regex/flags"
  | ["min-text-length", number]
  | ["upward", number] // n parentElement hops
  | ["upward-sel", string] // closest(selector)
  | ["matches-css", "" | "before" | "after", string] // pseudo, "prop: valueOrRegex"
  | ["xpath", string];

export interface ProceduralRule {
  /** Plain-CSS prefix, run through querySelectorAll first ("" = none, e.g. a
   * bare :xpath()). */
  s: string;
  /** Task chain, applied left to right to narrow / walk the element set. */
  t: ProceduralTask[];
  /** Present + truthy => remove the matched element rather than hide it. */
  r?: 1;
  /** The original selector text -- present only when some #@# exception
   * names it (the build strips it from every other rule to save space). */
  x?: string;
}

export interface GetProceduralRulesMessage {
  type: "get-procedural-rules";
  hostname: string;
}

export interface ProceduralRulesResponse {
  rules: ProceduralRule[];
}

/** bridge.ts asks the background worker for a fingerprint seed rather than
 * generating one itself -- see background/settings.ts's
 * getOrCreateFingerprintSeed/getOrCreateSessionFingerprintSeed. The
 * generate-if-absent logic needs a single shared realm to serialize
 * against; a content script is instantiated fresh per tab/frame, so two
 * tabs calling it directly (each with their own copy of that module's
 * in-memory queue) could each mint a different seed. Routing through the
 * one background worker, which every tab's request funnels through, is
 * what actually makes "one seed per browser session" hold. */
export interface GetFingerprintSeedMessage {
  type: "get-fingerprint-seed";
  session: boolean;
}

export interface FingerprintSeedResponse {
  seed: string;
  /** The requesting frame's CSP headers allow blob: workers (frameCsp.ts). */
  blobWorkers: boolean;
}

/** The fields options.ts's own toggles/lists/presets patch. Same
 * cross-realm reasoning as GetFingerprintSeedMessage above: options.html is
 * its own extension page, a separate realm from the background worker, and
 * used to call setSettings() directly -- if the options page and something
 * else (a popup toggle, an element-picker save, a managed-policy sync) both
 * mutate settings around the same moment, each realm's mutateSettings queue
 * only serializes against itself, so whichever "current settings" snapshot
 * a slower writer read first becomes stale, and its write silently
 * overwrites the other's already-applied change. Routing through the
 * background worker (which every mutation elsewhere already goes through)
 * fixes that. The field list here is deliberately not "any Partial<Settings>
 * patch" -- background/index.ts's handler drops any key not in this list, so
 * a message of this shape can only ever touch fields options.ts's UI
 * actually exposes, never e.g. fingerprintSeed (generated, not user-set) or
 * disabledSites/customCosmeticRules/customGrayscaleRules (each already has
 * its own narrower, purpose-built message). */
export const SETTINGS_PATCH_ALLOWED_FIELDS = [
  "enabled",
  "blockThirdPartyCookies",
  "webrtcLeakProtection",
  "firefoxResistFingerprinting",
  "firefoxFirstPartyIsolate",
  "fingerprintResistance",
  "fingerprintRotatePerSession",
  "grayscaleUnblockableAds",
  "aggressiveFeedAdRemoval",
  "cookieBannerAutoReject",
  "cnameUncloaking",
  "leakedPasswordCheck",
  "permissionGuardCamera",
  "permissionGuardMicrophone",
  "permissionGuardLocation",
  "hideSeoSpamResults",
  "syncEnabled",
  "theme",
  "filterGroups",
  "customBlockedDomains",
  "customAllowedDomains",
] as const satisfies readonly (keyof Settings)[];

export type SettingsPatchField = (typeof SETTINGS_PATCH_ALLOWED_FIELDS)[number];

export interface SetSettingsPatchMessage {
  type: "set-settings-patch";
  patch: Partial<Pick<Settings, SettingsPatchField>>;
}

/** options.ts's own equivalents of removeCustomCosmeticRule/
 * removeGrayscaleRule -- same cross-realm reasoning, and symmetric with the
 * existing SaveCosmeticRuleMessage/SaveGrayscaleRuleMessage for adding one. */
export interface RemoveCosmeticRuleMessage {
  type: "remove-cosmetic-rule";
  hostname: string;
  selector: string;
}

export interface RemoveGrayscaleRuleMessage {
  type: "remove-grayscale-rule";
  hostname: string;
  selector: string;
}

export type CustomDomainListField = "customBlockedDomains" | "customAllowedDomains";

export interface AddCustomDomainMessage {
  type: "add-custom-domain";
  field: CustomDomainListField;
  hostname: string;
}

/** ok: false whenever background/index.ts's own boundary validation
 * (isValidMessageString's length cap, chiefly) rejects the hostname --
 * previously the handler returned `undefined` either way, so a rejected
 * add looked identical to a successful one: the input cleared and the list
 * re-rendered as if it had worked, with the domain silently never added. */
export interface AddCustomDomainResponse {
  ok: boolean;
}

export interface RemoveCustomDomainMessage {
  type: "remove-custom-domain";
  field: CustomDomainListField;
  hostname: string;
}

/** From the Custom Rules tab's migration-import feature (shared/
 * filterListImport.ts parses a pasted/uploaded uBlock Origin or AdGuard
 * filter-list export into this shape client-side; the background handler
 * re-validates it independently before merging -- see background/index.ts's
 * "import-custom-rules" case and background/settings.ts's
 * importCustomRules). */
export interface ImportCustomRulesMessage {
  type: "import-custom-rules";
  blockedDomains: string[];
  allowedDomains: string[];
  cosmeticRules: Record<string, string[]>;
}

export interface ImportCustomRulesResponse {
  addedBlockedDomains: number;
  addedAllowedDomains: number;
  addedCosmeticRules: number;
}

/**
 * Protections with a real, verified per-hostname signal at their actual
 * enforcement point -- see background/usageStats.ts and the surface-redesign
 * plan's per-protection achievability table. Deliberately excludes
 * blockThirdPartyCookies/webrtcLeakProtection (browser.privacy global
 * toggles, no per-request feedback) and the permission-guard trio
 * (chrome.contentSettings global per-origin defaults, no "a prompt was
 * suppressed" event) -- those settings rows ship with no evidence line
 * rather than a fabricated one.
 */
export type UsageSignal =
  | "fingerprint"
  | "cookieBannerReject"
  | "feedAdRemoval"
  | "grayscaleAds"
  | "cnameUncloak"
  | "leakedPasswordCheck"
  | "searchSlop";

/** Sent by a content script the moment one of the UsageSignal protections
 * above actually did something on the current page -- see the call sites in
 * bridge.ts/consentRejector.ts/feedAdScanner.ts/youtubeAdDimmer.ts/
 * leakedPasswordCheck.ts/searchSlopFilterEntry.ts. cnameUncloak.ts/
 * cnameUncloakChrome.ts record directly (background-side already). */
export interface RecordUsageSignalMessage {
  type: "record-usage-signal";
  signal: UsageSignal;
  hostname: string;
  /** Defaults to 1 -- only searchSlop reports a real batch size (the number
   * of results hidden in one pass). */
  count?: number;
}

/** One protection's real, locally-derived evidence -- see options.ts's
 * Protection-tab drawer and UsageSignal's own comment for what's excluded
 * and why. */
export interface UsageSignalSummary {
  todayCount: number;
  todayHostnameCount: number;
  weekHostnameCount: number;
  /** Per-day hostname count over the trailing 7 days, oldest to today --
   * feeds the drawer's 7-bar chart. */
  sevenDayBars: number[];
}

/** background/usageStats.ts's getUsageSummary() return shape -- read directly
 * by options.ts (a storage.local read behaves identically from any
 * extension context, same convention as getEffectiveSettings/
 * getFilterGroupStatus elsewhere in this file's callers), not via a
 * message. Only tab-scoped data that lives in the background worker's own
 * in-memory state (e.g. FilterListMatchesResponse below) needs a message. */
export interface BlockKinds {
  ads: number;
  trackers: number;
  popups: number;
}

export interface UsageSummaryResponse {
  today: { total: number; hostnameCount: number };
  /** Null until at least 8 days of history exist (need last week's same
   * weekday, not just "some earlier day"). */
  lastWeekSameWeekday: { total: number } | null;
  /** Total blocked per day, oldest to today -- 7 entries. */
  sparkline: number[];
  /** This week's blocks by kind. Recorded from 0.11.154 on, and only where
   * the kind is known, so these can add up to less than the total. */
  weekKinds: BlockKinds;
  bySignal: Partial<Record<UsageSignal, UsageSignalSummary>>;
  companiesThisWeek: Array<{ company: string; count: number; hostnameCount: number }>;
  /** Distinct companies per day, oldest to today -- 7 entries. Real data
   * only supports a 7-*day* trend (14-day retention), not the design mock's
   * illustrative "last 7 weeks". */
  companiesTrend: number[];
  /** Blocks by kind per day, oldest to today -- 7 entries (zeros before
   * kinds were recorded). */
  dailyKinds: BlockKinds[];
  /** The 7 days before this week, for "vs last week" and the Last week
   * chart. Null until 8 days of history exist. `daily` and `dailyKinds`
   * run oldest first, like sparkline and dailyKinds above. */
  previousWeek: { total: number; kinds: BlockKinds; companies: number; daily: number[]; dailyKinds: BlockKinds[]; danger: number } | null;
  /** Days the "week" fields cover, ending today: 7 by default, 14 or 30 when
   * Settings asks (see summarize). From 0.11.322. */
  range: number;
  /** Dangerous pages stopped per day over the range, oldest first. */
  dailyDanger: number[];
  /** Each day's sites by kind (up to 30, most blocks first), oldest first. From 0.11.336. */
  dailySites: Array<Array<{ hostname: string; kinds: BlockKinds }>>;
  /** Each day's dangerous pages stopped, by site, oldest first. From 0.11.336. */
  dailyDangerSites: string[][];
  /** Today's blocks by kind per local hour, 24 entries. From 0.11.336. */
  todayHours: BlockKinds[];
  /** Distinct sites with a block this week. */
  weekSiteCount: number;
  /** Sites with the most blocks this week (from 0.11.204 on), most first. */
  /** `kinds` is null for blocks recorded before 0.11.238 kept them per
   * site; `companies` are the tracker companies seen there, most first. */
  topSites: Array<{ hostname: string; count: number; kinds?: BlockKinds | null; companies?: string[] }>;
  /** Tracker blocks this week by TrackerDB purpose ("advertising", "site_analytics", ...). */
  purposes: Record<string, number>;
  /** Whole pages Moat refused to load this week, newest first. */
  pageStops: Array<{ hostname: string; time: number; list?: string; kind?: "danger" | "ads" | "custom" | "policy" | "unknown" | "lookalike" }>;
  /** Up to 8 sites each company was blocked on this week, most blocks first. */
  companySites: Record<string, string[]>;
  /** Distinct sites where at least one tracker company was blocked this week. */
  trackerSiteCount: number;
}

/** Sent by options.ts's Filter Lists tab -- same "no page of its own, ask
 * about the last normal tab" pattern as GetCompanyBreakdownMessage. */
export interface GetFilterListMatchesMessage {
  type: "get-filter-list-matches";
}

export interface FilterListMatchesResponse {
  hostname: string;
  /** Filter-list group (see shared/rulesetManifest.ts) -> match count on
   * that tab. */
  matchesByGroup: Record<string, number>;
  /** False on Firefox, same reasoning as CompanyBreakdownResponse.supported. */
  supported: boolean;
}

/** Sent by options.ts's Filter Lists tab "Check for updates" link -- bypasses
 * liveUpdates.ts's daily freshness guard for this one explicit user action. */
export interface CheckForLiveUpdatesMessage {
  type: "check-for-live-updates";
}

/** Sent by options.ts's Custom Rules tab "Pick an element" button --
 * options.html is its own tab, not necessarily the one the user wants to
 * pick an element on, so it asks the background worker (which already
 * tracks the last normal tab for the Trackers tab's own
 * GetCompanyBreakdownMessage) to focus that tab and start the picker there,
 * the same inject-on-demand fallback popup.ts's own "Block an element…"
 * button already uses when a tab has no content script listening yet. */
export interface StartElementPickerMessage {
  type: "start-element-picker";
}

export interface StartElementPickerResponse {
  /** False when there's no remembered normal tab, or the picker couldn't be
   * reached/injected there (a chrome://, Web Store, or similarly restricted
   * page) -- options.ts shows a brief inline note rather than doing nothing
   * silently. */
  ok: boolean;
}

/** Sent by content/cosmeticFilter.ts after checking which of this
 * hostname's own saved element-picker selectors actually matched something
 * in the live DOM -- see background/customRuleStats.ts. Only ever names
 * selectors that matched; a selector that matched nothing this pass is
 * simply omitted; it isn't reported as a miss. */
export interface RecordCustomRuleMatchMessage {
  type: "record-custom-rule-match";
  hideHits: Array<{ hostname: string; selector: string }>;
  grayscaleHits: Array<{ hostname: string; selector: string }>;
}

/** background/customRuleStats.ts's getCustomRuleStats() return shape -- also
 * read directly by options.ts, same reasoning as UsageSummaryResponse above.
 * Keyed the same way that module stores entries: `${"hide"|"gray"}:${hostname}:${selector}`. */
export interface CustomRuleStat {
  hitCount: number;
  lastMatchedAt: number | null;
  createdAt: number;
}

export type RuntimeMessage =
  | BlockedMessage
  | GetStatusMessage
  | ToggleSiteMessage
  | FixSiteMessage
  | AllowPopupsMessage
  | UndoSiteFixMessage
  | GetTroubleSuspectMessage
  | AllowOnSiteMessage
  | SetPerSiteOverrideMessage
  | AllowPermissionGuardOriginMessage
  | GetCompanyBreakdownMessage
  | SaveCosmeticRuleMessage
  | SaveGrayscaleRuleMessage
  | GetLogEntriesMessage
  | GetReportContextMessage
  | ExportSettingsMessage
  | ImportSettingsMessage
  | GetUiNoticesMessage
  | DismissUpdateNoticeMessage
  | DismissOnboardingMessage
  | GetAthenaBlockReasonMessage
  | ReportAthenaOverrideMessage
  | OpenBlockedPageMessage
  | GetCosmeticGenericsMessage
  | GetProceduralRulesMessage
  | GetFingerprintSeedMessage
  | SetSettingsPatchMessage
  | RemoveCosmeticRuleMessage
  | RemoveGrayscaleRuleMessage
  | AddCustomDomainMessage
  | RemoveCustomDomainMessage
  | ImportCustomRulesMessage
  | RecordUsageSignalMessage
  | GetFilterListMatchesMessage
  | RecordCustomRuleMatchMessage
  | StartElementPickerMessage
  | CheckForLiveUpdatesMessage;

/** How bridge.ts (isolated world) reaches the fingerprint guard (MAIN world,
 * no extension APIs). At document_start, before any page script exists,
 * bridge.ts dispatches one synchronous MessageEvent of this type on
 * `document` carrying one MessagePort. The guard keeps the first port it
 * sees. Everything after that goes over the private port, so page scripts
 * never see the config (or the fingerprint seed in it). A
 * window.postMessage was readable by any page script listening for
 * "message". */
export const GUARD_CONNECT_EVENT = "moat-guard-connect";

/** The popup guard (mainWorldGuard.ts) is registered at runtime so paused
 * sites never get it, and Chrome runs registered scripts after the
 * manifest's bridge.js. So the guard hands over its own port instead: a
 * cancelable MessageEvent of this type on `document`, carrying one
 * MessagePort, as soon as it loads. bridge.ts keeps the first one and
 * cancels the event, which tells the guard synchronously that it arrived.
 * If it wasn't cancelled (the bridge loaded second), the guard sends it
 * again on BRIDGE_READY_EVENT, which bridge.ts dispatches once when it
 * loads. All of it happens at document_start, before any page script. The
 * bridge drops the port unless Moat is on for the page, so on a paused
 * page, where there is no guard, a page script's own hello gets nothing. */
export const POPUP_GUARD_HELLO_EVENT = "moat-popup-guard-hello";
export const BRIDGE_READY_EVENT = "moat-bridge-ready";

/** bridge.ts -> mainWorldGuard.ts. */
export interface PopupGuardConfig {
  disabled: boolean;
}

/** bridge.ts -> fingerprintGuard.ts. */
export interface FingerprintGuardConfig {
  fingerprintResistance: boolean;
  fingerprintSeed: string;
  /** See FingerprintSeedResponse.blobWorkers. False guards no workers. */
  blobWorkers: boolean;
}

/** mainWorldGuard.ts -> bridge.ts: a pop-up or synthetic click it stopped. */
export interface GuardBlockReport {
  kind: GuardBlockKind;
  url: string | null;
  /** Stopped right after a real click: worth an Allow notice. */
  clicked?: boolean;
}

/**
 * Read-only policy an org can push via Chrome's ExtensionSettings policy or
 * Firefox's policies.json 3rdparty key (see managed_schema.json). Kept
 * separate from Settings -- it's never written by the extension, only read.
 */
export interface ManagedPolicy {
  forceEnabled?: boolean;
  lockProtectionToggle?: boolean;
  lockFilterGroups?: boolean;
  managedFilterGroups?: Record<string, boolean>;
  /** Merged in ADDITION to the user's own customBlockedDomains, not replacing it. */
  managedCustomBlockedDomains?: string[];
  /**
   * Present only when an org has deployed Moat alongside a self-hosted
   * Athena instance (see background/athenaIntegration.ts) -- absent for
   * every normal/open-source install, since it can only ever arrive via
   * chrome.storage.managed, which nothing but an org's own MDM/Group
   * Policy can populate. Nothing in this object is ever read, written, or
   * offered as a Settings toggle outside of that -- there's no user-facing
   * path that could turn this on by accident.
   */
  athena?: AthenaConfig;
}

/** See ManagedPolicy.athena. Every field is required -- a partially-set
 * object is treated as "not configured" by isAthenaConfigured() rather
 * than attempted with missing pieces. */
export interface AthenaConfig {
  /** Identifies this org's data to a multi-tenant Athena instance; never
   * used to look anything up locally. */
  tenantId: string;
  /** Immutable Athena security_agents identifier returned during enrollment. */
  agentId: string;
  /** POSTed to once (or again after the returned token expires) with
   * { tenant_id, agent_id, enrollment_secret } -- Athena's real
   * /v1/security/agent-token request shape -- to exchange bootstrapSecret
   * for a short-lived session token. See athenaIntegration.ts. Never
   * Moat's own domain. */
  bootstrapUrl: string;
  /** A shared secret provisioned by the org's Athena deployment, scoped to
   * this org only. Only ever held in browser.storage.managed (read-only,
   * OS-policy-populated) and briefly in memory during the exchange above --
   * never written to storage.local/sync, which aren't encrypted at rest. */
  bootstrapSecret: string;
  /** Where minimized security events (see AthenaSecurityEvent) are POSTed,
   * batched, using the session token from the exchange above. */
  eventsUrl: string;
  /**
   * Optional -- policy distribution (org-pushed blocked domains beyond the
   * bundled filter lists) only runs when BOTH this and policyPublicKey are
   * set; event reporting above works independently of these two. Fetched
   * on the same interval as the event flush -- see athenaPolicySync.ts.
   */
  policyUrl?: string;
  /**
   * Optional, paired with policyUrl. An Ed25519 public key (JWK) used
   * to verify every fetched policy artifact's signature before it's ever
   * trusted -- see shared/athenaPolicySignature.ts. A fetch that fails
   * signature verification is discarded outright; whatever policy was
   * last successfully verified stays active, the same fail-safe posture
   * liveUpdates.ts already has for an unreachable/malformed daily fetch.
   */
  policyPublicKey?: JsonWebKey;
}

/**
 * What policyUrl serves, once its envelope's signature verifies. Kept
 * intentionally narrow -- block-only, domain-shaped -- for the same reason
 * quickFixRules.ts's remote channel is narrow: this is fetched content an
 * org's own Athena deployment controls, not Moat's, and a payload shape
 * that could redirect traffic to an arbitrary target is not a risk worth
 * taking for what this channel is for.
 */
export interface AthenaPolicyArtifact {
  version: number;
  issuedAt: number;
  blockedDomains: string[];
}

/** The envelope actually fetched from policyUrl: `payload` is the exact,
 * verbatim JSON-stringified AthenaPolicyArtifact the signature was computed
 * over -- reconstructed client-side via canonicalPolicyPayload(), since
 * Athena's real response returns `policy` as a parsed object, not a
 * pre-serialized string -- and `signature` is that Ed25519 signature,
 * base64. */
export interface SignedAthenaPolicy {
  payload: string;
  signature: string;
}

/**
 * The wire format for a single batched event sent to eventsUrl. Deliberately
 * minimal -- no URLs, page content, or browsing history, matching the same
 * k-anonymity-style minimization already used for the leaked-password check.
 * See docs/research (Moat repo) / planning docs (cross-project) for the
 * "Athena Security Event v1" schema this implements.
 */
export interface AthenaSecurityEvent {
  eventId: string;
  timestamp: number;
  /** What kind of local decision produced this event. "security-rule" is a
   * declarativeNetRequest match against the malicious-urls/phishing-urls/
   * scam/badware filter groups specifically -- not ordinary ad/tracker
   * blocking, which never generates an event. "popup-redirect" is the
   * background tab-safety-net closing a hijacked tab -- the one source that
   * also works on Firefox, where getMatchedRules doesn't exist. "override"
   * is a user clicking through the warning interstitial (see warning.ts)
   * for a domain blocked by an Athena-pushed policy specifically -- never
   * generated for the bundled consumer filter lists, which don't show that
   * page at all. */
  category: "security-rule" | "popup-redirect" | "override";
  /** "high" for malicious-urls/phishing-urls/scam, "medium" for badware
   * (see shared/securityRuleCategories.ts) or popup-redirect, "low" for an
   * override (a human decision, not a detection). */
  riskTier: "high" | "medium" | "low";
  /** Identifiers into the bundled ruleset that matched -- kept even now that
   * `domain` below is populated for this category too, since rulesetId/
   * ruleId pin the exact rule (useful for triage) in a way a bare domain
   * string doesn't. */
  rulesetId?: string;
  ruleId?: number;
  /**
   * The one place free text can reach this event -- only ever set by a
   * user's own typed reason on the warning interstitial's "Report mistake"
   * override, length-capped there. Absent on every other category.
   */
  note?: string;
  /**
   * Set for every category except "security-rule" being an opaque-reference
   * holdout no longer applies -- see securityRuleDomain.ts for how it's
   * resolved for that category specifically, and why: the domain is always
   * already public (it's on Moat's own openly-published filter lists), and
   * this only ever runs under enterprise-managed, consented monitoring, so
   * keeping it opaque only withheld something Athena could trivially look
   * up anyway, at the cost of making cross-product correlation (matching a
   * domain Moat blocked against one Clutter separately flagged) not work
   * for Moat's primary detection path. "popup-redirect" resolves it
   * directly from the message that already carried it; "override" carries
   * the domain Athena's own policy artifact already named.
   */
  domain?: string;
}
