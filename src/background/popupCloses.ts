// Remembers pop-ups a person closed within seconds of a page opening them
// (which site, which pop-up host, when), so a site that keeps opening them
// gets the pop-up guard (shared/learnedPopupSites.ts). On the device only.
import browser from "webextension-polyfill";
import { addPopupClose, POPUP_CLOSES_KEY, QUICK_CLOSE_MS, readPopupCloses } from "../shared/learnedPopupSites";
import { siteOf } from "../shared/siteOf";
import { hostnameOf } from "../shared/trackerDomains";
import { clearTabFromMaps } from "./tabMapCleanup";
import { reapplySettings } from "./settings";

const pageByTab = new Map<number, string>();
const openedPopups = new Map<number, { at: number; openerTabId: number; url: string }>();
const closedByMoat = new Set<number>();

let writing: Promise<void> = Promise.resolve();

function save(site: string, popupHost: string): Promise<void> {
  writing = writing
    .then(async () => {
      const log = readPopupCloses((await browser.storage.local.get(POPUP_CLOSES_KEY))[POPUP_CLOSES_KEY]);
      await browser.storage.local.set({ [POPUP_CLOSES_KEY]: addPopupClose(log, { site, popupHost, at: Date.now() }) });
      // The site gets the guard as soon as the list says so.
      await reapplySettings();
    })
    .catch(() => {
      // Storage unavailable: this one just isn't remembered.
    });
  return writing;
}

/** Private (privateVisits.ts): drops everything that names this site. */
export function forgetPopupCloses(site: string): Promise<void> {
  const result = writing.then(async () => {
    const log = readPopupCloses((await browser.storage.local.get(POPUP_CLOSES_KEY))[POPUP_CLOSES_KEY]);
    const kept = log.filter((entry) => entry.site !== site && siteOf(entry.popupHost) !== site);
    if (kept.length < log.length) await browser.storage.local.set({ [POPUP_CLOSES_KEY]: kept });
  });
  writing = result.catch(() => {});
  return result;
}

export function onPageCommitted(tabId: number, url: string): void {
  pageByTab.set(tabId, url);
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
    const site = siteOf(hostnameOf(pageByTab.get(popup.openerTabId) ?? ""));
    const popupHost = hostnameOf(popup.url);
    if (site && popupHost) void save(site, popupHost);
  }
  clearTabFromMaps(tabId, pageByTab, openedPopups);
}
