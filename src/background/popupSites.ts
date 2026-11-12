// The sites the full pop-up guard runs on (rules/popup-sites.json, built by
// scripts/lib/popupSites.mjs). Used to register the guard
// (optionalContentScripts.ts) and to check that a "blocked" report came
// from a frame that has a guard (messageRouter.ts).
import browser from "webextension-polyfill";
import { matchesDomainOrSubdomain } from "../shared/domainChain";
import { siteOf } from "../shared/siteOf";

let sites: Promise<string[] | null> | null = null;

export function loadPopupSites(): Promise<string[] | null> {
  sites ??= (async () => {
    try {
      const list = (await (await fetch(browser.runtime.getURL("rules/popup-sites.json"))).json()) as unknown;
      return Array.isArray(list) ? list.filter((d): d is string => typeof d === "string") : null;
    } catch {
      return null;
    }
  })();
  return sites;
}

/** Whether a frame at `frameHost` in a page at `pageHost` runs a pop-up
 * guard: a listed site's frames, or a frame from another site than the page. */
export async function frameHasGuard(frameHost: string, pageHost: string): Promise<boolean> {
  if (!frameHost || !pageHost) return false;
  if (siteOf(frameHost) !== siteOf(pageHost)) return true;
  return matchesDomainOrSubdomain(frameHost, (await loadPopupSites()) ?? []);
}
