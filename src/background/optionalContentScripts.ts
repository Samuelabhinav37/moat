// Content scripts for opt-in, off-by-default features are registered here at
// runtime via chrome.scripting instead of statically in scripts/manifest.ts,
// so their bundles are not parsed and executed on every page load for the
// (default) user who has never turned the feature on.
//
// - consent-rejector.js       ~18 KB, <all_urls>, cookieBannerAutoReject (on by default since 0.11.136)
// - early-cosmetics.css and early-cosmetics-excepted.css, whenever Moat is
//   on, paused sites left out (and, for the second, the sites that make an
//   exception for one of its selectors). Generic hiding the browser applies
//   at document start by itself, so ads don't flash while the worker wakes
//   (scripts/lib/earlyCosmetics.mjs).
// - main-world-guard.js       the pop-up guard, MAIN world, every frame, on the
//   sites a list names for pop-ups (rules/popup-sites.json). Elsewhere
//   main-world-frame-guard.js (the same code) guards only cross-site frames,
//   so the top page has nothing replaced (field review 2026-11). Paused sites, this computer's own addresses and bot-check
//   frames are left out, so nothing there sees a built-in function replaced
//   (field report 2026-10-30: Cloudflare checks looped). It hands bridge.js
//   its own port, since registered scripts run after the manifest's
//   (POPUP_GUARD_HELLO_EVENT in types.ts).
// - admiral-guard.js          <1 KB, MAIN world, whenever Moat is on. Registered
//   here rather than in the manifest so paused sites can be left out before
//   the page's first script runs (a static script only learns about a pause
//   after the page's inline scripts already ran).
//
// - youtube-ads.js           MAIN world, YouTube and its embeds, whenever Moat
//   and "YouTube ads" (grayscaleUnblockableAds) are on. Removes the ad
//   fields from the player data so no in-stream ad plays.
//
// - twitch-ads.js            MAIN world, Twitch and its embedded player,
//   whenever Moat and "Twitch ads" (blockTwitchAds) are on. Takes the ads
//   out of the stream's playlists inside the player's worker.
//
// - cookie-clobber.js         MAIN world, every frame, only the trackers whose
//   cookies Moat strips, while Moat and the "tracker-cookies" list are on.
//   Stops their script setting cookies (background/cookieClobber.ts).
//
// - dark-mode.js             about 200 KB, while "Dark mode" is On or Auto
//   (content/darkMode.ts).
//
// youtube-ad-dimmer.js / feed-ad-scanner.js stay static:
// they're already scoped to YouTube / IG+LI, so they carry ~no <all_urls>
// cost, and grayscaleUnblockableAds is on by default anyway.
//
// Each script also keeps its own isEnabled() guard -- registration is the
// optimisation, the guard is the correctness boundary.
import browser from "webextension-polyfill";
import type { Settings } from "../types";
import { LOOPBACK_MATCH_PATTERNS } from "../shared/loopback";
import { CHALLENGE_FRAME_MATCHES } from "../shared/challengeFrames";
import { loadTrackerCookieData } from "./cookieClobber";
import { learnedPopupSites, POPUP_CLOSES_KEY, readPopupCloses } from "../shared/learnedPopupSites";
import { sitesFixedTo } from "../shared/siteFixes";

export interface OptionalScript {
  id: string;
  /** A script, or a stylesheet (`css`). */
  js?: string;
  css?: string;
  /** Fixed, or built from the bundled data. */
  matches: string[] | ((data: ReconcileData) => string[]);
  /** Every frame, not just the top page. */
  allFrames?: boolean;
  /** Also about:blank, srcdoc and blob: frames, matched by their creator. */
  matchOriginAsFallback?: boolean;
  runAt: "document_start" | "document_end" | "document_idle";
  /** The page's own JavaScript world instead of the extension's isolated one. */
  world?: "MAIN";
  /** Whether this script should be registered for the given settings. */
  wants: (settings: Settings, data: ReconcileData) => boolean;
  /** Pages to leave out, e.g. the sites Moat is paused on. */
  excludeMatches?: (settings: Settings, data: ReconcileData) => string[];
}

const RECONCILED_KEY = "optionalScriptsReconciled";

/** Must match SCRIPTLET_BUCKETS in scripts/lib/scriptletRules.mjs (checked by a test). */
export const SCRIPTLET_BUCKETS = 64;

/** Bundled data some registrations need, loaded once per reconcile. */
export interface ReconcileData {
  /** Plain domains that make an exception for a selector in
   * early-cosmetics-excepted.css (scripts/lib/earlyCosmetics.mjs), or null
   * if the list couldn't be read. */
  earlyExceptionDomains: string[] | null;
  /** The trackers whose cookies Moat strips (rules/tracker-cookie-hosts.json),
   * or null if the list couldn't be read. */
  trackerCookieHosts: string[] | null;
  /** Sign-in and payment hosts under those, which keep their cookies. */
  trackerCookieKeep: string[];
  /** Sites the full pop-up guard is registered on: the ones learned from
   * closed pop-ups. The listed ones (rules/popup-sites.json) are built into
   * the frame guard, which goes full there itself. */
  popupSites: string[] | null;
  /** Each scriptlet bundle's match patterns (rules/scriptlet-patterns.json),
   * or null if the list couldn't be read. */
  scriptletPatterns: string[][] | null;
}

const NO_DATA: ReconcileData = { earlyExceptionDomains: null, trackerCookieHosts: null, trackerCookieKeep: [], popupSites: null, scriptletPatterns: null };

async function loadEarlyExceptionDomains(): Promise<string[] | null> {
  try {
    const list = (await (await fetch(browser.runtime.getURL("rules/early-cosmetics-exclude.json"))).json()) as unknown;
    return Array.isArray(list) ? list.filter((d): d is string => typeof d === "string") : null;
  } catch {
    return null;
  }
}

async function loadScriptletPatterns(): Promise<string[][] | null> {
  try {
    const list = (await (await fetch(browser.runtime.getURL("rules/scriptlet-patterns.json"))).json()) as unknown;
    return Array.isArray(list) ? list.map((p) => (Array.isArray(p) ? p.filter((x): x is string => typeof x === "string") : [])) : null;
  } catch {
    return null;
  }
}

/** Sites the guard runs on because people keep closing their pop-ups
 * (shared/learnedPopupSites.ts). */
async function loadLearnedPopupSites(): Promise<string[]> {
  try {
    return learnedPopupSites(readPopupCloses((await browser.storage.local.get(POPUP_CLOSES_KEY))[POPUP_CLOSES_KEY]));
  } catch {
    return [];
  }
}

async function loadReconcileData(learned: string[]): Promise<ReconcileData> {
  const [earlyExceptionDomains, trackerCookies, scriptletPatterns] = await Promise.all([
    loadEarlyExceptionDomains(),
    loadTrackerCookieData(),
    loadScriptletPatterns(),
  ]);
  return {
    popupSites: learned,
    scriptletPatterns,
    earlyExceptionDomains,
    trackerCookieHosts: trackerCookies?.hosts ?? null,
    trackerCookieKeep: trackerCookies?.keep ?? [],
  };
}

/** A domain and its subdomains as a match pattern, or null if it can't be
 * one. An IP address or a one-word host has no subdomains: "*.nas" would
 * cover every site under a .nas ending. */
function domainPattern(site: string): string | null {
  const host = site.trim().toLowerCase();
  if (/^\[[0-9a-f:.]+\]$/.test(host)) return `*://${host}/*`;
  if (!/^[a-z0-9_-]+(\.[a-z0-9_-]+)*$/.test(host)) return null;
  return /^[0-9.]+$/.test(host) || !host.includes(".") ? `*://${host}/*` : `*://*.${host}/*`;
}

/** Match patterns for the paused sites and their subdomains, plus this
 * computer's own addresses, which count as paused for good
 * (shared/loopback.ts). Anything that can't be a valid pattern is skipped:
 * one bad pattern fails the whole registration. */
export function pausedSitePatterns(settings: Settings): string[] {
  const paused = settings.disabledSites.map(domainPattern).filter((p): p is string => p !== null);
  return [...new Set([...paused, ...LOOPBACK_MATCH_PATTERNS])].sort();
}

/** Paused sites plus every site that makes an exception for one of the
 * selectors in early-cosmetics-excepted.css. */
function earlyExceptedPatterns(settings: Settings, data: ReconcileData): string[] {
  const patterns = new Set(pausedSitePatterns(settings));
  for (const domain of data.earlyExceptionDomains ?? []) {
    const pattern = domainPattern(domain);
    if (pattern) patterns.add(pattern);
  }
  return [...patterns].sort();
}

/** Paused sites, bot-check frames, and sites where "Fix this site" allowed
 * pop-ups (shared/siteFixes.ts): no pop-up guard there. */
function guardExcludes(settings: Settings): string[] {
  const fixed = sitesFixedTo(settings, 1).map(domainPattern).filter((p): p is string => p !== null);
  return [...pausedSitePatterns(settings), ...CHALLENGE_FRAME_MATCHES, ...fixed];
}

/** Match patterns for the sites the full pop-up guard runs on. */
function popupSitePatterns(data: ReconcileData): string[] {
  return [...new Set((data.popupSites ?? []).map(domainPattern).filter((p): p is string => p !== null))].sort();
}

/** Match patterns for the trackers whose cookies Moat strips. The frame's
 * own address: the script itself skips the page's own company, and the
 * worker lifts it on paused pages. */
function trackerCookiePatterns(data: ReconcileData): string[] {
  return [...new Set((data.trackerCookieHosts ?? []).map(domainPattern).filter((p): p is string => p !== null))].sort();
}

export const OPTIONAL_SCRIPTS: OptionalScript[] = [
  {
    id: "moat-consent-rejector",
    js: "consent-rejector.js",
    matches: ["<all_urls>"],
    runAt: "document_idle",
    wants: (s) => s.cookieBannerAutoReject,
    excludeMatches: pausedSitePatterns,
  },
  {
    id: "moat-dark-mode",
    js: "dark-mode.js",
    matches: ["http://*/*", "https://*/*"],
    runAt: "document_start",
    wants: (s) => s.enabled && (s.darkMode === "on" || s.darkMode === "auto"),
    excludeMatches: pausedSitePatterns,
  },
  {
    id: "moat-early-cosmetics",
    css: "early-cosmetics.css",
    matches: ["<all_urls>"],
    runAt: "document_start",
    wants: (s) => s.enabled,
    excludeMatches: pausedSitePatterns,
  },
  {
    id: "moat-early-cosmetics-excepted",
    css: "early-cosmetics-excepted.css",
    matches: ["<all_urls>"],
    runAt: "document_start",
    // Never without its list of sites to leave out: it would hide on a site
    // that made an exception, for the page's whole life.
    wants: (s, d) => s.enabled && d.earlyExceptionDomains !== null,
    excludeMatches: earlyExceptedPatterns,
  },
  {
    // Fake sign-in pages (content/signInCheck.ts), with "Warn me about scam sites".
    id: "moat-sign-in-check",
    js: "sign-in-check.js",
    matches: ["http://*/*", "https://*/*"],
    runAt: "document_idle",
    wants: (s) => s.enabled && s.filterGroups["phishing-urls"] !== false,
    excludeMatches: pausedSitePatterns,
  },
  {
    // An account's password typed on a site that isn't its own (background/passwordGuard.ts).
    id: "moat-password-guard",
    js: "password-guard.js",
    matches: ["http://*/*", "https://*/*"],
    allFrames: true,
    matchOriginAsFallback: true,
    runAt: "document_idle",
    wants: (s) => s.enabled && s.filterGroups["phishing-urls"] !== false,
    excludeMatches: pausedSitePatterns,
  },
  {
    // ClickFix: run commands a page puts on the clipboard (content/pasteGuard.ts).
    id: "moat-paste-guard",
    js: "paste-guard.js",
    matches: ["http://*/*", "https://*/*"],
    runAt: "document_start",
    world: "MAIN",
    wants: (s) => s.enabled && s.filterGroups["phishing-urls"] !== false,
    excludeMatches: pausedSitePatterns,
  },
  {
    id: "moat-main-world-guard",
    js: "main-world-guard.js",
    matches: popupSitePatterns,
    allFrames: true,
    // A page opened pop-ups through a blank iframe's window.open without it.
    matchOriginAsFallback: true,
    runAt: "document_start",
    world: "MAIN",
    wants: (s, d) => s.enabled && popupSitePatterns(d).length > 0,
    excludeMatches: (s) => [...new Set(guardExcludes(s))].sort(),
  },
  {
    id: "moat-main-world-frame-guard",
    js: "main-world-frame-guard.js",
    matches: ["<all_urls>"],
    allFrames: true,
    matchOriginAsFallback: true,
    runAt: "document_start",
    world: "MAIN",
    wants: (s) => s.enabled,
    // Not on the learned sites: the full guard is there.
    excludeMatches: (s, d) => [...new Set([...guardExcludes(s), ...popupSitePatterns(d)])].sort(),
  },
  {
    id: "moat-admiral-guard",
    js: "admiral-guard.js",
    matches: ["<all_urls>"],
    runAt: "document_start",
    world: "MAIN",
    wants: (s) => s.enabled,
    excludeMatches: pausedSitePatterns,
  },
  {
    id: "moat-youtube-ads",
    js: "youtube-ads.js",
    matches: ["*://*.youtube.com/*", "*://*.youtube-nocookie.com/*"],
    // Embedded players on other sites are YouTube frames too.
    allFrames: true,
    runAt: "document_start",
    world: "MAIN",
    wants: (s) => s.enabled && s.grayscaleUnblockableAds,
    excludeMatches: pausedSitePatterns,
  },
  {
    id: "moat-twitch-ads",
    js: "twitch-ads.js",
    matches: ["*://*.twitch.tv/*"],
    // player.twitch.tv embeds on other sites are Twitch frames too.
    allFrames: true,
    runAt: "document_start",
    world: "MAIN",
    wants: (s) => s.enabled && s.blockTwitchAds,
    excludeMatches: pausedSitePatterns,
  },
  {
    id: "moat-cookie-clobber",
    js: "cookie-clobber.js",
    matches: trackerCookiePatterns,
    allFrames: true,
    runAt: "document_start",
    world: "MAIN",
    wants: (s, d) => s.enabled && s.filterGroups["tracker-cookies"] !== false && trackerCookiePatterns(d).length > 0,
    // Exact hosts: a pattern for a kept host's subdomains could reach back
    // into a stripped one's.
    excludeMatches: (_s, d) => [...new Set(d.trackerCookieKeep.filter((h) => domainPattern(h)).map((h) => `*://${h}/*`))].sort(),
  },
  // Site-specific scriptlets from uBO's and AdGuard's lists, each site in one
  // bundle (scripts/lib/scriptletRules.mjs). Off where the page guard is off:
  // paused sites, challenge frames and sites "Fix this site" has worked on.
  ...Array.from({ length: SCRIPTLET_BUCKETS }, (_, i): OptionalScript => ({
    id: `moat-scriptlets-${i}`,
    js: `scriptlets/s${i}.js`,
    matches: (d) => d.scriptletPatterns?.[i] ?? [],
    allFrames: true,
    matchOriginAsFallback: true,
    runAt: "document_start",
    world: "MAIN",
    wants: (s, d) => s.enabled && (d.scriptletPatterns?.[i]?.length ?? 0) > 0,
    excludeMatches: (s) => [...new Set(guardExcludes(s))].sort(),
  })),
];

/** What's registered now, as getRegisteredContentScripts reports it. */
export interface RegisteredScript {
  id: string;
  matches?: string[];
  excludeMatches?: string[];
}

function sameList(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const sortedB = [...b].sort();
  return [...a].sort().every((value, i) => value === sortedB[i]);
}

// Scripts a past version registered whose file is gone: unregister on sight.
// 0.11.386 removed the leaked-password check.
const RETIRED_SCRIPT_IDS = ["moat-leaked-password-check"];

/** Pure: given the desired settings and the ids currently registered, what
 * to add and what to remove. Split out so it's testable without the
 * scripting API. */
export function planReconcile(
  settings: Settings,
  registeredScripts: Iterable<string | RegisteredScript>,
  data: ReconcileData = NO_DATA
): { register: OptionalScript[]; unregisterIds: string[] } {
  const registered = new Map(
    [...registeredScripts].map((s) => (typeof s === "string" ? [s, { id: s }] : [s.id, s]) as [string, RegisteredScript])
  );
  const register: OptionalScript[] = [];
  const unregisterIds: string[] = [];
  for (const script of OPTIONAL_SCRIPTS) {
    const want = script.wants(settings, data);
    const current = registered.get(script.id);
    if (want && !current) register.push(script);
    else if (!want && current) unregisterIds.push(script.id);
    else if (want && current) {
      // Registered, but for an older list of sites: replace it.
      const matches = typeof script.matches === "function" ? script.matches(data) : script.matches;
      const staleMatches = current.matches !== undefined && !sameList(matches, current.matches);
      const staleExcludes = script.excludeMatches !== undefined && !sameList(script.excludeMatches(settings, data), current.excludeMatches ?? []);
      if (staleMatches || staleExcludes) {
        unregisterIds.push(script.id);
        register.push(script);
      }
    }
  }
  for (const id of RETIRED_SCRIPT_IDS) if (registered.has(id)) unregisterIds.push(id);
  return { register, unregisterIds };
}

/** Bring the set of dynamically-registered optional content scripts in line
 * with `settings`. Idempotent -- safe to call on every service-worker cold
 * start (via reapplySettings) as well as on every settings change. Swallows
 * its own errors: if the scripting API is unavailable or a call fails, the
 * scripts' own isEnabled() guards still keep behaviour correct. */
export async function reconcileOptionalContentScripts(settings: Settings): Promise<void> {
  const learned = await loadLearnedPopupSites();
  // Every input is the settings or a file shipped with this version, so the
  // same pair means nothing to do. Skips about 125 ms on each worker wake
  // (reading back the scriptlets' 51,000 patterns). Session storage: gone on
  // browser restart, so a restart checks once.
  let fingerprint: string | null = null;
  try {
    fingerprint = `${browser.runtime.getManifest().version}|${JSON.stringify(settings)}|${learned.join(",")}`;
    if ((await browser.storage.session.get(RECONCILED_KEY))[RECONCILED_KEY] === fingerprint) return;
  } catch {
    // no session storage: just reconcile
  }
  const ids = [...OPTIONAL_SCRIPTS.map((s) => s.id), ...RETIRED_SCRIPT_IDS];
  let current: RegisteredScript[];
  try {
    current = await browser.scripting.getRegisteredContentScripts({ ids });
  } catch {
    return;
  }

  const data = await loadReconcileData(learned);
  const { register, unregisterIds } = planReconcile(settings, current, data);

  let ok = true;
  if (unregisterIds.length > 0) {
    await browser.scripting.unregisterContentScripts({ ids: unregisterIds }).catch(() => {
      ok = false;
    });
  }
  const items = register.map((s) => {
    const excludeMatches = s.excludeMatches?.(settings, data) ?? [];
    return {
      id: s.id,
      ...(s.js ? { js: [s.js] } : {}),
      ...(s.css ? { css: [s.css] } : {}),
      matches: typeof s.matches === "function" ? s.matches(data) : s.matches,
      ...(excludeMatches.length > 0 ? { excludeMatches } : {}),
      runAt: s.runAt,
      ...(s.world ? { world: s.world } : {}),
      allFrames: s.allFrames ?? false,
      ...(s.matchOriginAsFallback ? { matchOriginAsFallback: true } : {}),
      // Survive a browser restart so an enabled feature still runs on
      // the first page load after one, without waiting for the worker
      // to wake; reapplySettings reconciles any drift on the next wake.
      persistAcrossSessions: true,
    };
  });
  // One call for all: each call takes time in proportion to everything
  // already registered (about 3 s once the scriptlets are in), so one per
  // script took minutes and stalled page loads. If the browser rejects the
  // batch, one per script, so a bad one can't take the others down with it.
  if (items.length > 0) {
    try {
      await browser.scripting.registerContentScripts(items);
    } catch {
      ok = false;
      for (const item of items) await browser.scripting.registerContentScripts([item]).catch(() => {});
    }
  }
  // Only a clean pass is remembered, so a failed one is retried next wake.
  if (ok && fingerprint) await browser.storage.session.set({ [RECONCILED_KEY]: fingerprint }).catch(() => {});
}
