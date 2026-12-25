// Safety net behind mainWorldGuard.ts: closes any newly-created tab that
// lands on a domain from the AdGuard Popups / URL Tracking filters, in case
// the popup was opened somewhere our content script never ran (e.g. a PDF
// viewer, or a race on a very slow frame).
import browser, { type Tabs } from "webextension-polyfill";
import { recordDynamicCatch } from "./blockStats";
import { matchesKnownRedirectDomain, safeHostname } from "./redirectDomainMatch";
import { LIVE_REDIRECT_DOMAINS_KEY, type WasLinkClickedMessage } from "../types";
import { getEffectiveSettings } from "./settings";
import { siteFixLevel } from "../shared/siteFixes";
import { noteClosedByMoat, onPopupOpened } from "./popupCloses";

// Bundled-at-build-time baseline (loaded once, never changes at runtime)
// plus the live slice liveUpdates.ts refreshes daily -- kept as two sets so
// the live refresh can be a wholesale replace (below) without ever losing
// the baseline.
let baselineDomains: Set<string> | null = null;
let liveDomains = new Set<string>();
let combinedDomains: Set<string> | null = null;

async function loadBaselineDomains(): Promise<Set<string>> {
  if (baselineDomains) return baselineDomains;
  const url = browser.runtime.getURL("rules/redirect-domains.json");
  const list = (await (await fetch(url)).json()) as string[];
  baselineDomains = new Set(list);
  return baselineDomains;
}

function rebuildCombinedDomains(): Set<string> {
  combinedDomains = new Set([...(baselineDomains ?? []), ...liveDomains]);
  return combinedDomains;
}

async function loadRedirectDomains(): Promise<Set<string>> {
  await loadBaselineDomains();
  return combinedDomains ?? rebuildCombinedDomains();
}

// One-shot on service-worker start: seed the live slice from the copy
// liveUpdates.ts persists, so a cold start doesn't leave popupGuard on the
// bundled baseline alone until the next non-skipped fetch (which the 18h
// freshness guard can defer). Best-effort; the DNR block rules cover the same
// domains and are already durable.
async function hydrateLiveFromStorage(): Promise<void> {
  try {
    const stored = await browser.storage.local.get(LIVE_REDIRECT_DOMAINS_KEY);
    const list = stored[LIVE_REDIRECT_DOMAINS_KEY];
    if (Array.isArray(list) && list.every((d) => typeof d === "string")) {
      await addLiveRedirectDomains(list as string[]);
    }
  } catch {
    // No persisted copy yet, or storage unavailable -- baseline is enough.
  }
}

/** Whether `hostname` (or a parent) is a known pop-up or redirect domain,
 * bundled or live. The block page uses it to name the list. */
export async function isKnownRedirectHost(hostname: string): Promise<boolean> {
  return matchesKnownRedirectDomain(hostname, await loadRedirectDomains());
}

/** Replaces (not merges) the live slice of the tab safety net's domain set.
 * liveUpdates.ts fetches the *current, full* list on every refresh, not a
 * diff -- merging into a Set forever would mean a domain removed upstream
 * (e.g. a fixed false positive) stays blocked locally until the worker
 * restarts, instead of actually going away. */
export async function addLiveRedirectDomains(domains: string[]): Promise<void> {
  await loadBaselineDomains();
  liveDomains = new Set(domains);
  rebuildCombinedDomains();
}

async function closeSilently(tabId: number, openerTabId: number | undefined): Promise<void> {
  noteClosedByMoat(tabId);
  try {
    await browser.tabs.remove(tabId);
  } catch {
    // Already closed by the time we got here -- nothing to do.
  }
  if (openerTabId === undefined) return;
  // Attribute the local usage counter to the page that actually opened the
  // popup, not the popup's own (about-to-be-closed) tab -- same "which
  // hostname was the user actually on" reasoning as the "blocked" message
  // handler in background/index.ts.
  const openerTab = await browser.tabs.get(openerTabId).catch(() => undefined);
  await recordDynamicCatch(openerTabId, safeHostname(openerTab?.url ?? "") ?? "");
}

/** Whether "Fix this site" allowed pop-ups on the site in the opener tab. */
async function popupsAllowedFor(openerTabId: number | undefined): Promise<boolean> {
  if (openerTabId === undefined) return false;
  const opener = await browser.tabs.get(openerTabId).catch(() => undefined);
  const openerHost = safeHostname(opener?.url ?? "");
  return !!openerHost && siteFixLevel(await getEffectiveSettings(), openerHost) >= 1;
}

/** Whether the person opened this tab themselves, by clicking a link in the
 * page: the frame it came from knows (content/clickedLink.ts). No answer
 * (the page moved on, as pop-unders do) counts as no. */
async function openedByClickedLink(watch: PendingWatch): Promise<boolean> {
  if (watch.openerTabId === undefined) return false;
  const message: WasLinkClickedMessage = { type: "was-link-clicked", url: watch.url };
  return (await browser.tabs.sendMessage(watch.openerTabId, message, { frameId: watch.openerFrameId }).catch(() => false)) === true;
}

/** A tab a page opened a moment ago, without the person clicking a link to
 * it, whose first page Moat stopped as an ad site (kind "ads": the ad,
 * ad-page and pop-up lists) is a pop-up or pop-under: close it, as for a
 * known redirect domain, instead of leaving Moat's block page open in a tab
 * nobody asked for (user test, Dec 21 and Dec 23). The address alone can't
 * tell: those lists also hold the trackers behind email and shopping links,
 * and 0.11.410 closed those too. Danger, look-alike and custom stops keep
 * their page: those explain something the person should see. True when it
 * closed the tab. */
export async function closeIfAdPopup(tabId: number, kind: string): Promise<boolean> {
  if (kind !== "ads") return false;
  const watch = pendingWatch.get(tabId);
  // Past the window the person may have moved on inside the tab themselves.
  if (!watch || Date.now() > watch.expires) return false;
  if (await openedByClickedLink(watch)) return false;
  if (await popupsAllowedFor(watch.openerTabId)) return false;
  pendingWatch.delete(tabId);
  await closeSilently(tabId, watch.openerTabId);
  return true;
}

interface PendingWatch {
  openerTabId: number | undefined;
  openerFrameId: number;
  /** The address the tab was opened on. */
  url: string;
  expires: number;
}

const pendingWatch = new Map<number, PendingWatch>();
const WATCH_WINDOW_MS = 4000;
const LATE_CHECK_MS = 30_000;

export function initPopupGuard(): void {
  void loadRedirectDomains();
  void hydrateLiveFromStorage();

  browser.webNavigation.onCreatedNavigationTarget.addListener(async (details) => {
    onPopupOpened(details.tabId, details.sourceTabId, details.url, details.timeStamp);
    // Watched from the first moment, before anything below waits: an ad
    // tab's blocked navigation can reach closeIfAdPopup before this
    // listener gets past its first await.
    pendingWatch.set(details.tabId, { openerTabId: details.sourceTabId, openerFrameId: details.sourceFrameId, url: details.url, expires: Date.now() + WATCH_WINDOW_MS });
    // "Fix this site" allowed pop-ups on the opener's site (shared/siteFixes.ts).
    if (await popupsAllowedFor(details.sourceTabId)) {
      pendingWatch.delete(details.tabId);
      return;
    }
    const domains = await loadRedirectDomains();
    const hostname = safeHostname(details.url);
    if (hostname && matchesKnownRedirectDomain(hostname, domains)) {
      await closeSilently(details.tabId, details.sourceTabId);
      return;
    }
    // Initial URL may just be about:blank (window.open("") then a later
    // script-driven navigation); keep watching this tab briefly.
    watchTabUpdates();
    // Past the window the first address change is still checked (see onTabUpdated), for a while.
    setTimeout(() => {
      pendingWatch.delete(details.tabId);
      if (pendingWatch.size === 0) browser.tabs.onUpdated.removeListener(onTabUpdated);
    }, LATE_CHECK_MS);
  });

  browser.tabs.onRemoved.addListener((tabId) => {
    pendingWatch.delete(tabId);
  });
}

/** Only while a new tab is watched: a listener left on would wake the worker
 * for every title, favicon and loading change in every tab. The watch lives
 * in memory for 4 s, so a worker that slept meanwhile had nothing to watch. */
function watchTabUpdates(): void {
  if (!browser.tabs.onUpdated.hasListener(onTabUpdated)) browser.tabs.onUpdated.addListener(onTabUpdated);
}

async function onTabUpdated(tabId: number, changeInfo: Tabs.OnUpdatedChangeInfoType): Promise<void> {
  const watch = pendingWatch.get(tabId);
  if (!watch || !changeInfo.url) return;

  // Check the URL that actually arrived even on the update that finds the
  // watch already expired, rather than discarding it unchecked -- a
  // redirect deliberately delayed to land right at/after WATCH_WINDOW_MS
  // (a real, unsophisticated evasion malvertisers already use against
  // short heuristic windows) previously sailed through untouched here,
  // since expiry was checked before the URL ever was. Still stops
  // watching either way once expired; this only closes the one-update
  // gap at the boundary, it doesn't extend the window.
  const domains = await loadRedirectDomains();
  const hostname = safeHostname(changeInfo.url);
  const matchedKnownRedirect = Boolean(hostname && matchesKnownRedirectDomain(hostname, domains));

  if (Date.now() > watch.expires) {
    pendingWatch.delete(tabId);
    if (matchedKnownRedirect) await closeSilently(tabId, watch.openerTabId);
    return;
  }

  if (matchedKnownRedirect) {
    pendingWatch.delete(tabId);
    await closeSilently(tabId, watch.openerTabId);
  }
}
