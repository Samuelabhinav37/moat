// Notices the moments a page wasn't right (shared/troubleState.ts lists
// them) and keeps them in storage.local with what Moat had blocked on that
// page. On the device only: sending is a separate, asked-for step.
import browser from "webextension-polyfill";
import { addTrouble, blockedList, isSlow, QUICK_CLOSE_MS, QUICK_RELOAD_MS, readTroubleLog, type TroubleEntry, type TroubleSignal } from "../shared/troubleState";
import { getBlockedHosts } from "./liveBlocks";
import { siteOf } from "../shared/siteOf";
import { hostnameOf } from "../shared/trackerDomains";
import { clearTabFromMaps } from "./tabMapCleanup";
import { rankSuspects } from "../shared/troubleSuspects";
import { loadTrackerTable } from "./trackerTable";
import { getEffectiveSettings } from "./settings";

export const TROUBLE_LOG_KEY = "troubleLog";

interface PageInfo {
  url: string;
  committedAt: number;
  slow?: boolean;
}
const pageByTab = new Map<number, PageInfo>();
// shortcut: load times live in memory, so "slow" needs 3 visits since the worker last woke; store them if that proves too forgetful.
const loadTimesBySite = new Map<string, number[]>();
const MAX_SITES_TIMED = 300;
const openedPopups = new Map<number, { at: number; openerTabId: number; url: string }>();
const closedByMoat = new Set<number>();

let writing: Promise<void> = Promise.resolve();
// troubleSender.ts hooks in here (it imports this file, so not the other way).
let afterSave: () => void = () => {};
export function setAfterTrouble(callback: () => void): void {
  afterSave = callback;
}

export function readLog(): Promise<TroubleEntry[]> {
  return browser.storage.local.get(TROUBLE_LOG_KEY).then((stored) => readTroubleLog(stored[TROUBLE_LOG_KEY]));
}

function save(entry: TroubleEntry): Promise<void> {
  writing = writing
    .then(async () => {
      const log = await readLog();
      await browser.storage.local.set({ [TROUBLE_LOG_KEY]: addTrouble(log, entry) });
      afterSave();
    })
    .catch(() => {
      // Storage unavailable: this moment just isn't remembered.
    });
  return writing;
}

/** Logs a moment on a tab's page (or a site with no tab, e.g. Settings). */
export function logTrouble(signal: TroubleSignal, where: { tabId?: number; hostname: string }, extra: Partial<TroubleEntry> = {}): Promise<void> {
  // Best effort: a caller's own work never fails because of the log.
  try {
    const site = siteOf(where.hostname);
    if (!site) return Promise.resolve();
    const tabId = where.tabId;
    const page = tabId === undefined ? undefined : pageByTab.get(tabId);
    return save({
      site,
      signal,
      at: Date.now(),
      v: browser.runtime.getManifest().version,
      blocked: tabId === undefined ? [] : blockedList(getBlockedHosts(tabId)),
      ...(page?.slow ? { slow: true } : {}),
      ...extra,
    });
  } catch {
    return Promise.resolve();
  }
}

/** The active tab showing this host, for actions from Moat's icon. */
export async function activeTabFor(hostname: string): Promise<number | undefined> {
  try {
    const [tab] = await browser.tabs.query({ active: true, lastFocusedWindow: true });
    return tab?.id !== undefined && hostnameOf(tab.url ?? "") === hostname ? tab.id : undefined;
  } catch {
    return undefined;
  }
}

/** Call before the page's blocks are reset: a quick reload is logged
 * against the page being reloaded, with what was blocked on it. */
export function onPageCommitted(tabId: number, url: string, timeStamp: number, transitionType: string | undefined): void {
  const before = pageByTab.get(tabId);
  if (transitionType === "reload" && before?.url === url && timeStamp - before.committedAt < QUICK_RELOAD_MS) {
    void logTrouble("reload", { tabId, hostname: hostnameOf(url) });
  }
  pageByTab.set(tabId, { url, committedAt: timeStamp });
}

export function onPageCompleted(tabId: number, url: string, timeStamp: number): void {
  const page = pageByTab.get(tabId);
  if (!page || page.url !== url) return;
  const site = siteOf(hostnameOf(url));
  if (!site) return;
  const loadMs = timeStamp - page.committedAt;
  const earlier = loadTimesBySite.get(site) ?? [];
  page.slow = isSlow(loadMs, earlier);
  if (!loadTimesBySite.has(site) && loadTimesBySite.size >= MAX_SITES_TIMED) loadTimesBySite.delete(loadTimesBySite.keys().next().value!);
  loadTimesBySite.set(site, [...earlier, loadMs].slice(-10));
}

/** A tab a page opened (webNavigation.onCreatedNavigationTarget). */
export function onPopupOpened(tabId: number, openerTabId: number, url: string, at: number): void {
  openedPopups.set(tabId, { at, openerTabId, url });
}

/** popupGuard.ts closed this tab itself: not a person's reaction. */
export function noteClosedByMoat(tabId: number): void {
  closedByMoat.add(tabId);
}

export function onTabRemoved(tabId: number): void {
  const popup = openedPopups.get(tabId);
  const byMoat = closedByMoat.delete(tabId);
  if (popup && !byMoat && Date.now() - popup.at < QUICK_CLOSE_MS) {
    const opener = pageByTab.get(popup.openerTabId);
    const popupHost = hostnameOf(popup.url);
    if (opener && popupHost) void logTrouble("popup-closed", { tabId: popup.openerTabId, hostname: hostnameOf(opener.url) }, { popupHost });
  }
  clearTabFromMaps(tabId, pageByTab, openedPopups);
}

/** How recent a site's trouble must be for Moat's icon to offer its guess. */
const SUSPECT_WINDOW_MS = 30 * 60_000;

/** The blocked host most likely to have broken this site's page, if the
 * site gave trouble in the last half hour (shared/troubleSuspects.ts):
 * null when it didn't, {} when it did but no host stands out. */
export async function troubleSuspectFor(hostname: string): Promise<{ host?: string; company?: string } | null> {
  try {
    const site = siteOf(hostname);
    const log = await readLog();
    const now = Date.now();
    const recent = log.filter((e) => e.site === site && now - e.at < SUSPECT_WINDOW_MS && e.signal !== "hide" && e.signal !== "popup-closed");
    if (!recent.length) return null;
    const tabId = await activeTabFor(hostname);
    const live = tabId === undefined ? [] : blockedList(getBlockedHosts(tabId));
    // After a pause nothing is blocked any more: use what was blocked then.
    const blocked = live.length ? live : recent[recent.length - 1]!.blocked;
    const [settings, table] = await Promise.all([getEffectiveSettings(), loadTrackerTable()]);
    const allowed = new Set(settings.siteAllows[hostname] ?? []);
    const [top] = rankSuspects(blocked.filter((h) => !allowed.has(h)), site, log, table);
    return top ? { host: top.host, ...(top.company ? { company: top.company } : {}) } : {};
  } catch {
    return null;
  }
}
