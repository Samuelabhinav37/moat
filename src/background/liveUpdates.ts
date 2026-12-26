// Keeps the redirect/popup domain list fresher than the extension's own
// release cadence would otherwise allow. The bulk of blocking (the ~273k
// rules from update-filters.mjs) stays static/build-time -- MV3's dynamic
// rule budget is nowhere near large enough to hold that. This narrow slice
// (currently ~500 known popup/redirect domains) is small enough to live-
// update: once an hour, fetch whatever's currently committed to
// live/redirect-domains.json and apply it as dynamic declarativeNetRequest
// `block` rules plus feed the tab safety net (popupGuard.ts).
//
// Most live files change only when someone runs `npm run filters:update`
// and pushes. The one exception is the security lists (phishing,
// malicious-URL, scam), refreshed and signed around the clock by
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
import { storeLiveSecurityPayload, storeSecurityChanges } from "./liveSecurityRules";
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
async function fetchVerified(name: string, expectedHash: string): Promise<unknown> {
  const response = await fetch(`${LIVE_BASE_URL}/${name}`, { referrerPolicy: "no-referrer" });
  if (!response.ok) throw new Error(`${name}: ${response.status} ${response.statusText}`);
  const bytes = await response.arrayBuffer();
  const actual = await sha256Hex(bytes);
  if (actual !== expectedHash) throw new Error(`${name}: hash mismatch (expected ${expectedHash}, got ${actual})`);
  return JSON.parse(new TextDecoder().decode(bytes));
}

const ALARM_NAME = "moat-live-update";
// Every hour: a phishing site lives for hours, so the age of the list decides
// how many it stops (docs/research/2026-12-18-zero-day-phishing.md). Only the
// small signed manifest is fetched when nothing changed.
const PERIOD_MINUTES = 60;
// Room in the browser's shared rule pool comes and goes with other extensions.
const RECHECK_ALARM_NAME = "moat-filter-recheck";
const RECHECK_PERIOD_MINUTES = 6 * 60;
const STATUS_KEY = "liveUpdateStatus";

// On some platforms the periodic alarm can fire a little early; skip the
// network when the last good fetch is this recent.
export const MIN_REFETCH_INTERVAL_MS = 45 * 60 * 1000;

// When the alarm is (re)created and lists are already stored -- an update
// that lost the alarm, say -- the next fetch is spread over the hour, so
// every updated copy doesn't hit the update host in the same minute.
const INITIAL_DELAY_MIN = 5;
const INITIAL_DELAY_JITTER_MIN = 55;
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
export function shouldSkipRefetch(last: { ok: boolean; timestamp: number } | null, now: number): boolean {
  return last !== null && last.ok && now - last.timestamp < MIN_REFETCH_INTERVAL_MS;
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
  // past the CDN edge to origin. Honouring the host's Cache-Control (an edge hit / 304) is cheaper.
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

const APPLIED_KEY = "liveAppliedFiles";

/** Hash of each live file already applied by this version of Moat. A new
 * version may read a file differently, so it starts empty. */
async function appliedFiles(): Promise<{ version: string; files: Record<string, string> }> {
  const version = browser.runtime.getManifest().version;
  const stored = (await browser.storage.local.get(APPLIED_KEY))[APPLIED_KEY] as { version?: string; files?: Record<string, string> } | undefined;
  return { version, files: stored?.version === version ? { ...stored.files } : {} };
}

async function refreshRedirectDomains(fetched: unknown): Promise<number> {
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

async function refreshQuickFixes(fetched: unknown): Promise<number> {
  if (!Array.isArray(fetched)) throw new Error("quick-fixes payload was not an array");

  const { valid: entries } = filterValidQuickFixes(fetched);
  await browser.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: allQuickFixRuleIds(),
    addRules: buildQuickFixRules(entries),
  });
  return entries.length;
}

async function refreshCosmeticFixes(key: string, fetched: unknown): Promise<number> {
  const { valid } = filterValidCosmeticFixes(fetched);
  // Wholesale replace: the fetch is the full current map, not a diff, so a
  // selector removed upstream (fixed false positive) must actually go away.
  await browser.storage.local.set({ [key]: valid });
  return countCosmeticFixSelectors(valid);
}

/** `force` bypasses the "already checked recently" freshness guard and
 * downloads every file again -- used by the Settings page's "Check for
 * updates" link (an explicit user action). The hourly alarm leaves it off
 * and gets only the files that changed. */
export async function fetchAndApply(options: { force?: boolean } = {}): Promise<void> {
  const last = await getLiveUpdateStatus();
  if (!options.force && shouldSkipRefetch(last, Date.now())) return;

  try {
    const { files: hashes, sequence, generated } = await fetchLiveManifest();
    const { version, files: applied } = await appliedFiles();
    if (options.force) for (const name of Object.keys(applied)) delete applied[name];
    const status: LiveUpdateStatus = { ...last, ok: true, timestamp: Date.now(), stale: undefined };

    /** Fetches a file and hands it over, unless it's the one already applied. */
    const update = async (name: string, apply: (payload: unknown) => Promise<unknown>): Promise<void> => {
      const hash = hashes[name];
      if (hash === undefined) throw new Error(`live manifest has no hash for ${name}`);
      if (hash === applied[name]) return;
      await apply(await fetchVerified(name, hash));
      applied[name] = hash;
    };
    // A failure in a secondary channel shouldn't fail the whole refresh or
    // disturb what's applied from the last good one. Its hash isn't recorded,
    // so the next check tries again. Files a manifest doesn't list are skipped.
    const updateIfListed = async (name: string, apply: (payload: unknown) => Promise<unknown>): Promise<void> => {
      if (hashes[name]) await update(name, apply).catch(() => {});
    };

    await update("redirect-domains.json", async (payload) => (status.domainCount = await refreshRedirectDomains(payload)));
    await updateIfListed("quick-fixes.json", async (payload) => (status.quickFixCount = (await refreshQuickFixes(payload)) || undefined));
    await updateIfListed("cosmetic-fixes.json", async (payload) => (status.cosmeticFixCount = (await refreshCosmeticFixes(LIVE_COSMETIC_FIXES_KEY, payload)) || undefined));
    await updateIfListed("youtube-quick-fixes.json", (payload) => refreshCosmeticFixes(LIVE_YOUTUBE_QUICK_FIXES_KEY, payload));

    // Security lists: the base once, then only what changed since. A manifest
    // from before the split has just the full list.
    const base = hashes["security-base.json"];
    if (base && hashes["security-changes.json"]) {
      const sameBase = applied["security-base.json"] === base;
      if (!sameBase) delete applied["security-changes.json"];
      await updateIfListed("security-changes.json", async (payload) => {
        status.securityDomainCount = await storeSecurityChanges(payload, sameBase, () => fetchVerified("security-base.json", base));
        applied["security-base.json"] = base;
      });
    } else {
      await updateIfListed("security-domains.json", async (payload) => (status.securityDomainCount = await storeLiveSecurityPayload(payload)));
    }

    // Per-site exceptions a person approved from reports.
    await updateIfListed("site-exceptions.json", storeSiteExceptions);
    await updateIfListed("ad-domains.json", storeLiveAdPayload);
    // New sites dressed up as a brand.
    await updateIfListed("lookalike-domains.json", storeLookalikePayload);
    // Low-quality sites for search results; the search-page script reads them.
    await updateIfListed("search-slop-domains.json", async (payload) => {
      const domains = parseLiveSearchSlopPayload(payload);
      if (domains) await browser.storage.local.set({ [LIVE_SEARCH_SLOP_KEY]: domains });
    });

    await browser.storage.local.set({ [APPLIED_KEY]: { version, files: applied } });
    await acceptSequence(sequence);
    if (generated !== null && Date.now() - generated > STALE_MANIFEST_MS) status.stale = true;
    await setStatus(status);
  } catch {
    // Offline, CDN unreachable, or a hash that didn't match the shipped
    // manifest -- keep the bundled baseline and try again on the next tick.
    await setStatus({ ...last, ok: false, timestamp: Date.now() });
  }
}

async function refresh(): Promise<void> {
  const before = await getLiveUpdateStatus();
  await fetchAndApply();
  // The first lists to arrive free the bundled copies they stand in for
  // (filterGroups.ts dailyListCoverage), which makes room for other lists.
  if (before?.securityDomainCount === undefined) await recheckFilterRoom();
}

/** A filter group dropped for lack of shared static-rule budget
 * (filterGroups.ts) isn't rechecked otherwise: Chrome frees that budget when
 * another extension is disabled, but tells nobody. `force` bypasses the
 * "nothing changed" fast path, so this checks reality in both directions. */
async function recheckFilterRoom(): Promise<void> {
  await reapplySettings({ force: true }).catch(() => {
    // Best-effort; the next recheck tries again.
  });
}

async function ensureAlarms(): Promise<void> {
  // Create-if-absent, never unconditionally: alarms.create with an existing
  // name *replaces* it and resets its schedule, so recreating on every
  // service-worker cold start would keep pushing the first fire out.
  // An alarm an older version set to another period is replaced once.
  const existing = await browser.alarms.get(ALARM_NAME);
  if (existing?.periodInMinutes !== PERIOD_MINUTES) {
    const hasStoredLists = existing ? true : (await getLiveUpdateStatus())?.ok === true;
    await browser.alarms.create(ALARM_NAME, { delayInMinutes: firstFetchDelayMinutes(hasStoredLists), periodInMinutes: PERIOD_MINUTES });
  }
  if (!(await browser.alarms.get(RECHECK_ALARM_NAME))) {
    await browser.alarms.create(RECHECK_ALARM_NAME, { delayInMinutes: RECHECK_PERIOD_MINUTES, periodInMinutes: RECHECK_PERIOD_MINUTES });
  }
  // YouTube fixes had their own hourly alarm until the main one became hourly.
  await browser.alarms.clear("moat-youtube-quick-fixes");
  await browser.storage.local.remove("youtubeQuickFixesStatus");
}

export function initLiveUpdates(): void {
  void ensureAlarms();

  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM_NAME) void refresh();
    if (alarm.name === RECHECK_ALARM_NAME) void recheckFilterRoom();
  });
}
