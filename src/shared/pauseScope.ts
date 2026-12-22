// What "Pause on this site" in the popup covers: the whole site, not the one
// address the tab is on. Until 0.11.410 the popup paused the exact host, so
// pausing on www.example.com left shop.example.com blocked, and a pause from
// example.com didn't cover www. (user test finding 11). Pure, so the popup and
// the background agree and it's testable without a browser.
import type { PauseInfo, PauseSource, Settings } from "../types";
import { matchesDomainOrSubdomain } from "./domainChain";
import { isSiteHostname } from "./siteHostname";
import { siteOf } from "./siteOf";

/** The entry a whole-site pause stores for hostname: "www.bbc.co.uk" ->
 * "bbc.co.uk", "alice.github.io" stays itself. Falls back to the host when
 * the site name wouldn't be a valid entry. */
export function pauseSiteFor(hostname: string): string {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  const site = siteOf(host);
  return isSiteHostname(site) ? site : host;
}

/** The entries in disabledSites that pause hostname: itself or a parent. */
export function pauseEntriesFor(hostname: string, disabledSites: readonly string[]): string[] {
  return disabledSites.filter((entry) => matchesDomainOrSubdomain(hostname, [entry]));
}

/** When the pause on hostname ends: an epoch-ms time, undefined when it lasts
 * until resumed (any entry covering it has no end), or null when hostname
 * isn't paused. */
export function pauseEndFor(hostname: string, settings: Pick<Settings, "disabledSites" | "pausedUntil">): number | undefined | null {
  const entries = pauseEntriesFor(hostname, settings.disabledSites);
  if (!entries.length) return null;
  const ends = entries.map((entry) => settings.pausedUntil[entry]);
  if (ends.some((end) => typeof end !== "number")) return undefined;
  return Math.max(...(ends as number[]));
}

type PauseFields = Pick<Settings, "disabledSites" | "pausedUntil" | "pauseInfo">;

/** The settings change for a whole-site pause or resume from the popup.
 *  - Pause: stores the site (pauseSiteFor), with `until` or none for a pause
 *    that lasts. Narrower entries under that site go, so the site comes back
 *    on in one piece when the pause ends. Changing the length of a pause
 *    that's already on keeps when it started.
 *  - Resume: removes every entry that pauses hostname (itself and parents),
 *    so the page the popup is on gets Moat back. Other subdomains someone
 *    paused on their own stay paused.
 * Null when nothing changes. */
export function sitePausePatch(
  current: PauseFields,
  hostname: string,
  disabled: boolean,
  options: { until?: number; from?: PauseSource; now: number }
): PauseFields | null {
  const pausedUntil = { ...current.pausedUntil };
  const pauseInfo = { ...current.pauseInfo };
  if (!disabled) {
    const remove = pauseEntriesFor(hostname, current.disabledSites);
    if (!remove.length) return null;
    for (const entry of remove) {
      delete pausedUntil[entry];
      delete pauseInfo[entry];
    }
    return { disabledSites: current.disabledSites.filter((entry) => !remove.includes(entry)), pausedUntil, pauseInfo };
  }
  const site = pauseSiteFor(hostname);
  // The site itself, and anything under it (www., shop.), gives way to one entry.
  const replaced = current.disabledSites.filter((entry) => entry === site || matchesDomainOrSubdomain(entry, [site]));
  const earliest = replaced
    .map((entry) => current.pauseInfo[entry])
    .filter((info): info is PauseInfo => !!info)
    .sort((a, b) => a.at - b.at)[0];
  for (const entry of replaced) {
    delete pausedUntil[entry];
    delete pauseInfo[entry];
  }
  if (options.until !== undefined) pausedUntil[site] = options.until;
  pauseInfo[site] = earliest ?? { at: options.now, ...(options.from ? { from: options.from } : {}) };
  return {
    disabledSites: [...current.disabledSites.filter((entry) => !replaced.includes(entry)), site],
    pausedUntil,
    pauseInfo,
  };
}
