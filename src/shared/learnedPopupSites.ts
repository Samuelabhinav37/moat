// Sites that open pop-ups Moat's lists don't know about. The full pop-up
// guard runs on sites a filter list names (rules/popup-sites.json), but
// streaming and sports sites change their address often and are missing
// from those lists: the owner closed pop-ups from aniwavetv.live within
// seconds 10 times in a week. When a person quickly closes a pop-up to another
// site three times on the same site, the guard runs there too. Read from
// background/popupCloses.ts, which keeps 14 days, so it fades when it stops.
import { siteOf } from "./siteOf";

/** storage.local key. Named for the wider log older versions kept in it. */
export const POPUP_CLOSES_KEY = "troubleLog";

/** A pop-up closed this soon was unwanted. */
export const QUICK_CLOSE_MS = 3_000;
const KEEP_DAYS = 14;
const MAX_KEPT = 200;

export interface PopupClose {
  /** The page's site ("example.com"), never an address. */
  site: string;
  popupHost: string;
  at: number;
}

/** Only closed pop-ups, and only these fields: storage can hold anything, and
 * older versions also kept pauses, reloads and blocked hosts here. */
export function readPopupCloses(stored: unknown): PopupClose[] {
  if (!Array.isArray(stored)) return [];
  return stored
    .filter((e) => typeof e?.site === "string" && typeof e.popupHost === "string" && typeof e.at === "number")
    .map(({ site, popupHost, at }: PopupClose) => ({ site, popupHost, at }));
}

/** Adds one, keeping 14 days and the newest 200. */
export function addPopupClose(log: readonly PopupClose[], entry: PopupClose): PopupClose[] {
  return [...log.filter((e) => e.at >= entry.at - KEEP_DAYS * 86_400_000), entry].slice(-MAX_KEPT);
}

/** Quick closes of pop-ups to another site before a site gets the guard. */
export const LEARN_AFTER_CLOSES = 3;

/** Sites whose pop-ups people keep closing. */
export function learnedPopupSites(log: readonly PopupClose[]): string[] {
  const closes = new Map<string, number>();
  for (const entry of log) {
    // A pop-up to the site's own pages is a link it meant to open.
    if (siteOf(entry.popupHost) === entry.site) continue;
    closes.set(entry.site, (closes.get(entry.site) ?? 0) + 1);
  }
  return [...closes].filter(([, n]) => n >= LEARN_AFTER_CLOSES).map(([site]) => site).sort();
}
