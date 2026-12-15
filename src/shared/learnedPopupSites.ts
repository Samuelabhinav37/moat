// Sites that open pop-ups Moat's lists don't know about. The full pop-up
// guard runs on sites a filter list names (rules/popup-sites.json), but
// streaming and sports sites change their address often and are missing
// from those lists: the owner closed pop-ups from aniwavetv.live within
// seconds 10 times in a week. When a person quickly closes a pop-up to another
// site three times on the same site, the guard runs there too. Read from
// the trouble log Moat already keeps (14 days), so it fades when it stops.
import { siteOf } from "./siteOf";
import type { TroubleEntry } from "./troubleState";

/** Quick closes of pop-ups to another site before a site gets the guard. */
export const LEARN_AFTER_CLOSES = 3;

/** Sites whose pop-ups people keep closing, from the trouble log. */
export function learnedPopupSites(log: readonly TroubleEntry[]): string[] {
  const closes = new Map<string, number>();
  for (const entry of log) {
    if (entry.signal !== "popup-closed" || !entry.popupHost) continue;
    // A pop-up to the site's own pages is a link it meant to open.
    if (siteOf(entry.popupHost) === entry.site) continue;
    closes.set(entry.site, (closes.get(entry.site) ?? 0) + 1);
  }
  return [...closes].filter(([, n]) => n >= LEARN_AFTER_CLOSES).map(([site]) => site).sort();
}
