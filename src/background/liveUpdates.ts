// Keeps the redirect/popup domain list fresher than the extension's own
// release cadence would otherwise allow. The bulk of blocking (the ~273k
// rules from update-filters.mjs) stays static/build-time -- MV3's dynamic
// rule budget is nowhere near large enough to hold that. This narrow slice
// (currently ~500 known popup/redirect domains) is small enough to live-
// update: at most once a day, fetch whatever's currently committed to
// live/redirect-domains.json and apply it as dynamic declarativeNetRequest
// `block` rules plus feed the tab safety net (popupGuard.ts).
//
// Most live files change only when someone runs `npm run filters:update`
// and pushes. The one exception is security-domains.json: the daily
// phishing/malicious-URL/scam lists, refreshed and signed each day by
// .github/workflows/security-live.yml without a review (it can only add
// blocks, within the guardrails in src/shared/liveSecurity.ts; a day that
// breaks them goes to a pull request instead). Either way a fresher list
// reaches installed copies without waiting on a new store release.
//
// Hosting: GitHub Pages (gh-pages branch, published by
// .github/workflows/publish-live.yml on any push that touches live/).
// Cache-Control: max-age=600, Cloudflare-fronted, no rate limit, no AUP
// problem, and a push propagates in minutes -- no purge step. LIVE_BASE_URL
// is the only knob if this ever moves again (a bucket, Cloudflare Pages);
// the signature + hash checks below make the host untrusted regardless.
//
// Integrity, two layers:
//   1. Ed25519 signature over `manifest.json` (liveSignature.ts) -- when a
//      public key is configured in src/shared/liveSigningKey.ts. A manifest
//      whose signature doesn't verify is rejected outright, so the host and
//      CDN are untrusted. The key is NOT offline: sign-live.yml and
//      security-live.yml hold it as an Actions secret and sign whatever is
//      in live/ on master, so anyone who can push to master (or take over
//      the GitHub account) can publish a signed update. The shape validators
//      below are what bound that. Until a key is set the check is skipped and
//      layer 2 alone applies (the behaviour that shipped before signing).
//   2. SHA-256 of each payload, listed in the manifest, checked before apply.
//      Catches corruption and *atomicity* -- a fresh manifest served against a
//      still-propagating stale payload is caught and the baseline kept.
// Either way, the shape validators below bound a bad payload to "block/allow a
// set of domains" -- nothing that can send traffic anywhere.
import browser from "webextension-polyfill";
import { addLiveRedirectDomains } from "./popupGuard";
import { allLiveDynamicRuleIds, buildDynamicRedirectRules, filterValidRedirectDomains } from "./liveRedirectRules";
import { allQuickFixRuleIds, buildQuickFixRules, filterValidQuickFixes } from "./quickFixRules";
import { countCosmeticFixSelectors, filterValidCosmeticFixes } from "./liveCosmeticFixes";
import { isManifestTrusted, verifyLiveManifest } from "./liveSignature";
import { storeLiveSecurityPayload } from "./liveSecurityRules";
import { storeLiveAdPayload } from "./liveAdRules";
import { storeLookalikePayload } from "./liveLookalikeRules";
import { LIVE_SEARCH_SLOP_KEY, parseLiveSearchSlopPayload } from "../shared/liveSearchSlop";
import { storeSiteExceptions } from "./siteExceptionRules";
import { reapplySettings } from "./settings";
import { LIVE_COSMETIC_FIXES_KEY, LIVE_REDIRECT_DOMAINS_KEY, LIVE_YOUTUBE_QUICK_FIXES_KEY } from "../types";

const LIVE_BASE_URL = "https://samuelabhinav37.github.io/moat/live";

/** Lowercase hex SHA-256 of `bytes`. Pure; exported for tests. */
export async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Fetch `${LIVE_BASE_URL}/${name}`, reject on a hash that doesn't match the
 * shipped manifest, otherwise return the parsed JSON. */
async function fetchVerified(name: string, expectedHash: string | undefined): Promise<unknown> {
  if (!expectedHash) throw new Error(`live manifest has no hash for ${name}`);
  const response = await fetch(`${LIVE_BASE_URL}/${name}`, { referrerPolicy: "no-referrer" });
  if (!response.ok) throw new Error(`${name}: ${response.status} ${response.statusText}`);
  const bytes = await response.arrayBuffer();
  const actual = await sha256Hex(bytes);
  if (actual !== expectedHash) throw new Error(`${name}: hash mismatch (expected ${expectedHash}, got ${actual})`);
  return JSON.parse(new TextDecoder().decode(bytes));
}

const ALARM_NAME = "moat-live-update";
// Every 6 hours: phishing sites live for hours, and the security list is
// published several times a day (security-live.yml). Only the small signed manifest
// is fetched when nothing changed.
const PERIOD_MINUTES = 6 * 60;
const STATUS_KEY = "liveUpdateStatus";

// A service-worker cold start re-runs initLiveUpdates(), and on some platforms
// the periodic alarm can fire a little early. Without a guard, a browser that
// cycles its worker often would hit the update host several times a day
// instead of ~once. Skip the network work if the last fetch succeeded within
// this window; the periodic alarm still guarantees at least a daily refresh.
export const MIN_REFETCH_INTERVAL_MS = 4 * 60 * 60 * 1000;

// When the alarm is (re)created and lists are already stored -- an update
// that lost the alarm, say -- the next fetch is spread over 30-180 minutes,
// so every updated copy doesn't hit the update host in the same minute.
const INITIAL_DELAY_MIN = 30;
const INITIAL_DELAY_JITTER_MIN = 150;
// A fresh install has no daily lists yet: until the first fetch it blocks
// only the bundled security lists (weeks old by the time a store copy is
// installed; on Dec 23 they missed 15 of 15 sites from that day's phishing
// list) and, with Chrome's shared rule pool full, keeps the bundled malware
// and phishing lists ahead of ads and trackers (filterGroupState.ts). New
// installs aren't synchronized the way updates are, so the first fetch comes
// within a few minutes, still jittered.
export const FRESH_INSTALL_DELAY_MIN = 0.5;
export const FRESH_INSTALL_JITTER_MIN = 2;

/** Minutes until the first fetch when the alarm is created. Pure, for tests. */
export function firstFetchDelayMinutes(hasStoredLists: boolean, random: number = Math.random()): number {
  return hasStoredLists ? INITIAL_DELAY_MIN + random * INITIAL_DELAY_JITTER_MIN : FRESH_INSTALL_DELAY_MIN + random * FRESH_INSTALL_JITTER_MIN;
}

/** Pure so it's testable without the alarms/storage APIs. */
export function shouldSkipRefetch(
  last: { ok: boolean; timestamp: number } | null,
  now: number,
  minIntervalMs: number = MIN_REFETCH_INTERVAL_MS,
): boolean {
  return last !== null && last.ok && now - last.timestamp < minIntervalMs;
}

interface LiveUpdateStatus {
  ok: boolean;
  timestamp: number;
  domainCount?: number;
  // Omitted entirely when there are none active -- the common case -- rather
  // than shown as "0" every time, keeping the status line quiet unless there's
  // actually something to say.
  quickFixCount?: number;
  cosmeticFixCount?: number;
  /** Domains in the daily security lists last applied (liveSecurityRules.ts). */
  securityDomainCount?: number;
  /** The newest signed manifest is over STALE_MANIFEST_MS old. */
  stale?: boolean;
}

export async function getLiveUpdateStatus(): Promise<LiveUpdateStatus | null> {
  const stored = await browser.storage.local.get(STATUS_KEY);
  return (stored[STATUS_KEY] as LiveUpdateStatus | undefined) ?? null;
}

async function setStatus(status: LiveUpdateStatus): Promise<void> {
  await browser.storage.local.set({ [STATUS_KEY]: status });
}

interface LiveManifestFetch {
  files: Record<string, string>;
  sequence: number | null;
  generated: number | null;
}

const SEQUENCE_KEY = "liveManifestSequence";
/** A signed manifest older than this means updates have stopped: the host
 * may be replaying the newest copy it has. */
export const STALE_MANIFEST_MS = 14 * 24 * 60 * 60 * 1000;

/** Whether a signed manifest may replace what's applied. The signature
 * proves who made it, not when, so without this anyone who can serve files
 * at the update host could replay an older signed manifest (all of them are
 * public in git history) and roll the lists back. Manifests carry a rising
 * `sequence`; one lower than the last accepted is refused, and so is one
 * without a sequence once a sequenced one has been seen. Pure; exported for
 * tests. */
export function manifestSequenceAllowed(sequence: number | null, lastAccepted: number | null): boolean {
  if (sequence === null) return lastAccepted === null;
  return lastAccepted === null || sequence >= lastAccepted;
}

async function lastAcceptedSequence(): Promise<number | null> {
  const value = (await browser.storage.local.get(SEQUENCE_KEY))[SEQUENCE_KEY];
  return typeof value === "number" && Number.isSafeInteger(value) ? value : null;
}

async function acceptSequence(sequence: number | null): Promise<void> {
  if (sequence === null) return;
  const last = await lastAcceptedSequence();
  if (last === null || sequence > last) await browser.storage.local.set({ [SEQUENCE_KEY]: sequence });
}

async function fetchLiveManifest(): Promise<LiveManifestFetch> {
  // No `cache: "no-store"` anywhere in this file now: it forced every fetch
  // past the CDN edge to origin. The freshness guard keeps this to ~once/day,
  // so honouring the host's Cache-Control (an edge hit / 304) is cheaper.
  const response = await fetch(`${LIVE_BASE_URL}/manifest.json`, { referrerPolicy: "no-referrer" });
  if (!response.ok) throw new Error(`manifest: ${response.status} ${response.statusText}`);
  const bytes = await response.arrayBuffer();

  // Ed25519 check first. A bad or missing signature rejects the whole update
  // (see liveSignature.ts for why a missing one can't fall back to the
  // hashes). Only a build with no key falls through to the per-payload
  // SHA-256 check alone.
  const signatureB64 = await fetchManifestSignature();
  const sigResult = await verifyLiveManifest(bytes, signatureB64);
  if (!isManifestTrusted(sigResult)) throw new Error(`live manifest signature: ${sigResult}`);

  const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { files?: unknown; sequence?: unknown; generated?: unknown };
  const files = parsed.files;
  if (typeof files !== "object" || files === null) throw new Error("live manifest has no files map");
  const sequence = typeof parsed.sequence === "number" && Number.isSafeInteger(parsed.sequence) && parsed.sequence > 0 ? parsed.sequence : null;
  if (!manifestSequenceAllowed(sequence, await lastAcceptedSequence())) throw new Error("live manifest is older than the one already applied");
  const generated = typeof parsed.generated === "string" ? Date.parse(parsed.generated) : NaN;
  return { files: files as Record<string, string>, sequence, generated: Number.isFinite(generated) ? generated : null };
}

async function fetchManifestSignature(): Promise<string | null> {
  try {
    const res = await fetch(`${LIVE_BASE_URL}/manifest.json.sig`, { referrerPolicy: "no-referrer" });
    return res.ok ? (await res.text()).trim() : null;
  } catch {
    return null;
  }
}

async function refreshRedirectDomains(expectedHash: string | undefined): Promise<number> {
  const fetched = await fetchVerified("redirect-domains.json", expectedHash);
  if (!Array.isArray(fetched)) throw new Error("live redirect-domains payload was not an array");

  // Validate each entry's shape (same as customRules.ts does for user input)
  // so one malformed entry can't throw partway through and drop the refresh.
  const { valid: domains } = filterValidRedirectDomains(fetched.filter((d): d is string => typeof d === "string"));

  await addLiveRedirectDomains(domains);
  // Persist so popupGuard can re-hydrate its in-memory live slice on a cold
  // start without waiting for the next non-skipped fetch.
  await browser.storage.local.set({ [LIVE_REDIRECT_DOMAINS_KEY]: domains });
  await browser.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: allLiveDynamicRuleIds(),
    addRules: buildDynamicRedirectRules(domains),
  });
  return domains.length;
}

async function refreshQuickFixes(expectedHash: string | undefined): Promise<number> {
  const fetched = await fetchVerified("quick-fixes.json", expectedHash);
  if (!Array.isArray(fetched)) throw new Error("quick-fixes payload was not an array");

  const { valid: entries } = filterValidQuickFixes(fetched);
  await browser.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: allQuickFixRuleIds(),
    addRules: buildQuickFixRules(entries),
  });
  return entries.length;
}

async function refreshCosmeticFixes(expectedHash: string | undefined): Promise<number> {
  const fetched = await fetchVerified("cosmetic-fixes.json", expectedHash);
  const { valid } = filterValidCosmeticFixes(fetched);
  // Wholesale replace: the fetch is the full current map, not a diff, so a
  // selector removed upstream (fixed false positive) must actually go away.
  await browser.storage.local.set({ [LIVE_COSMETIC_FIXES_KEY]: valid });
  return countCosmeticFixSelectors(valid);
}

/** `force` bypasses the "already checked recently" freshness guard --
 * used by the Settings page's "Check for updates" link (an explicit user
 * action), same posture as reapplySettings' own `force` option elsewhere in
 * this file. Every other caller (the daily alarm) leaves it off. */
export async function fetchAndApply(options: { force?: boolean } = {}): Promise<void> {
  if (!options.force && shouldSkipRefetch(await getLiveUpdateStatus(), Date.now())) return;

  try {
    const { files: hashes, sequence, generated } = await fetchLiveManifest();
    const domainCount = await refreshRedirectDomains(hashes["redirect-domains.json"]);

    // A failure in either secondary channel shouldn't fail the whole refresh
    // or disturb whatever's already applied from the last good one -- the
    // redirect-domain list is the load-bearing half of this alarm.
    let quickFixCount: number | undefined;
    try {
      const count = await refreshQuickFixes(hashes["quick-fixes.json"]);
      quickFixCount = count > 0 ? count : undefined;
    } catch {
      // Keep whatever quick-fix rules (if any) are already active.
    }

    let cosmeticFixCount: number | undefined;
    try {
      const count = await refreshCosmeticFixes(hashes["cosmetic-fixes.json"]);
      cosmeticFixCount = count > 0 ? count : undefined;
    } catch {
      // Keep whatever cosmetic fixes are already in storage.
    }

    // Daily security lists. Absent from manifests published before they
    // existed, which is fine: the bundled lists still apply.
    let securityDomainCount: number | undefined;
    if (hashes["security-domains.json"]) {
      try {
        securityDomainCount = await storeLiveSecurityPayload(
          await fetchVerified("security-domains.json", hashes["security-domains.json"])
        );
      } catch {
        // Keep the lists applied from the last good fetch.
      }
    }

    // Per-site exceptions a person approved from reports. Absent until the
    // first one is published.
    if (hashes["site-exceptions.json"]) {
      try {
        await storeSiteExceptions(await fetchVerified("site-exceptions.json", hashes["site-exceptions.json"]));
      } catch {
        // Keep the exceptions from the last good fetch.
      }
    }

    // Daily ad domains, the same way. Absent from older manifests too.
    if (hashes["ad-domains.json"]) {
      try {
        await storeLiveAdPayload(await fetchVerified("ad-domains.json", hashes["ad-domains.json"]));
      } catch {
        // Keep the domains applied from the last good fetch.
      }
    }

    // New sites dressed up as a brand, the same way.
    if (hashes["lookalike-domains.json"]) {
      try {
        await storeLookalikePayload(await fetchVerified("lookalike-domains.json", hashes["lookalike-domains.json"]));
      } catch {
        // Keep the sites from the last good fetch.
      }
    }

    // Low-quality sites for search results; the search-page script reads them.
    if (hashes["search-slop-domains.json"]) {
      try {
        const domains = parseLiveSearchSlopPayload(await fetchVerified("search-slop-domains.json", hashes["search-slop-domains.json"]));
        if (domains) await browser.storage.local.set({ [LIVE_SEARCH_SLOP_KEY]: domains });
      } catch {
        // Keep the sites from the last good fetch.
      }
    }

    await acceptSequence(sequence);
    await setStatus({
      ok: true,
      timestamp: Date.now(),
      domainCount,
      quickFixCount,
      cosmeticFixCount,
      securityDomainCount,
      ...(generated !== null && Date.now() - generated > STALE_MANIFEST_MS ? { stale: true } : {}),
    });
  } catch {
    // Offline, CDN unreachable, or a hash that didn't match the shipped
    // manifest -- keep the bundled baseline and try again on the next tick.
    await setStatus({ ok: false, timestamp: Date.now() });
  }
}

async function refresh(): Promise<void> {
  await fetchAndApply();

  // Piggybacks on this same daily alarm rather than adding a new one: a
  // filter group that got dropped for lack of shared static-rule budget
  // (see filterGroups.ts) doesn't get proactively rechecked otherwise --
  // Moat's own budget-warning copy suggests disabling other extensions,
  // and Chrome (128+) does free that budget when a user does, but nothing
  // notices on its own outside of a service-worker cold start that happens
  // to occur. `force: true` bypasses the "nothing changed" fast path so
  // this actually re-checks reality once a day, in both directions --
  // recovers budget that freed up, and would also catch budget getting
  // worse for a state that used to fit fully. No new permission needed;
  // reuses the `alarms` permission this daily refresh already has.
  await reapplySettings({ force: true }).catch(() => {
    // Best-effort -- a failure here shouldn't affect this alarm's reported
    // status above, which is specifically about the redirect/quick-fix
    // fetch, not filter-group reconciliation.
  });
}

async function ensureAlarm(): Promise<void> {
  // Create-if-absent, never unconditionally: alarms.create with an existing
  // name *replaces* it and resets its schedule, so recreating on every
  // service-worker cold start (which is when initLiveUpdates runs) kept
  // pushing the first fire out and could fire far more than daily. Leaving an
  // existing alarm alone keeps the ~24h cadence stable across worker churn;
  // the jittered initial delay only applies to the very first creation.
  const existing = await browser.alarms.get(ALARM_NAME);
  // Kept as is, unless an older version set it to a different period.
  if (existing && existing.periodInMinutes === PERIOD_MINUTES) return;
  const hasStoredLists = existing ? true : (await getLiveUpdateStatus())?.ok === true;
  await browser.alarms.create(ALARM_NAME, {
    delayInMinutes: existing ? PERIOD_MINUTES : firstFetchDelayMinutes(hasStoredLists),
    periodInMinutes: PERIOD_MINUTES,
  });
}

// YouTube's ad-slot markup churns faster than the general channel's ~daily
// cadence can track -- the general refresh piggybacks redirect-domains (the
// load-bearing half), quick-fixes and cosmetic-fixes onto one alarm sized for
// hosting-cost/Store-policy caution across every domain it covers. This is a
// second, narrower channel: one file (YouTube-hostname cosmetic selectors
// only), its own much shorter alarm, same hash-manifest-verify trust model
// (fetchVerified / fetchLiveManifest are reused as-is, not duplicated).
const YT_ALARM_NAME = "moat-youtube-quick-fixes";
const YT_PERIOD_MINUTES = 60;
// Same ratio to its period as the general channel's 18h/24h (0.75) -- long
// enough that a worker cold start mid-hour doesn't refetch, short enough that
// the hourly alarm still does real work most of the time it fires.
export const YT_MIN_REFETCH_INTERVAL_MS = 45 * 60 * 1000;
const YT_INITIAL_DELAY_MIN = 2;
const YT_INITIAL_DELAY_JITTER_MIN = 10;
const YT_STATUS_KEY = "youtubeQuickFixesStatus";

interface YoutubeQuickFixesStatus {
  ok: boolean;
  timestamp: number;
  selectorCount?: number;
}

export async function getYoutubeQuickFixesStatus(): Promise<YoutubeQuickFixesStatus | null> {
  const stored = await browser.storage.local.get(YT_STATUS_KEY);
  return (stored[YT_STATUS_KEY] as YoutubeQuickFixesStatus | undefined) ?? null;
}

async function setYoutubeStatus(status: YoutubeQuickFixesStatus): Promise<void> {
  await browser.storage.local.set({ [YT_STATUS_KEY]: status });
}

async function refreshYoutubeQuickFixes(expectedHash: string | undefined): Promise<number> {
  const fetched = await fetchVerified("youtube-quick-fixes.json", expectedHash);
  const { valid } = filterValidCosmeticFixes(fetched);
  // Same wholesale-replace reasoning as refreshCosmeticFixes: the fetch is
  // the full current map, not a diff.
  await browser.storage.local.set({ [LIVE_YOUTUBE_QUICK_FIXES_KEY]: valid });
  return countCosmeticFixSelectors(valid);
}

async function fetchAndApplyYoutubeQuickFixes(): Promise<void> {
  if (shouldSkipRefetch(await getYoutubeQuickFixesStatus(), Date.now(), YT_MIN_REFETCH_INTERVAL_MS)) return;

  try {
    const { files: hashes, sequence } = await fetchLiveManifest();
    const selectorCount = await refreshYoutubeQuickFixes(hashes["youtube-quick-fixes.json"]);
    await acceptSequence(sequence);
    await setYoutubeStatus({
      ok: true,
      timestamp: Date.now(),
      selectorCount: selectorCount > 0 ? selectorCount : undefined,
    });
  } catch {
    // Offline, CDN unreachable, or a hash mismatch -- keep whatever YouTube
    // fixes are already in storage and try again on the next hourly tick.
    await setYoutubeStatus({ ok: false, timestamp: Date.now() });
  }
}

async function ensureYoutubeAlarm(): Promise<void> {
  const existing = await browser.alarms.get(YT_ALARM_NAME);
  if (existing) return;
  await browser.alarms.create(YT_ALARM_NAME, {
    delayInMinutes: YT_INITIAL_DELAY_MIN + Math.random() * YT_INITIAL_DELAY_JITTER_MIN,
    periodInMinutes: YT_PERIOD_MINUTES,
  });
}

export function initLiveUpdates(): void {
  void ensureAlarm();
  void ensureYoutubeAlarm();

  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM_NAME) void refresh();
    if (alarm.name === YT_ALARM_NAME) void fetchAndApplyYoutubeQuickFixes();
  });
}
