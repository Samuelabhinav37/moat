// "Fix this site": each press relaxes one more thing on a site, before a
// full pause (field review 2026-11: the owner's 31 pauses were mostly sites
// that needed one thing turned off). Stored per hostname in
// Settings.siteFixes; a press past the last step pauses the site.
//   1 pop-ups: no pop-up guard and no pop-up tab closing on the site
//   2 page:    also no fingerprint protection or cookie-banner clicking
//   3 requests: also nothing blocked on the site's pages (danger lists still apply)
import { domainChain } from "./domainChain";
import type { OverridableSettingKey, Settings } from "../types";

export type SiteFixLevel = 1 | 2 | 3;
export const MAX_SITE_FIX_LEVEL: SiteFixLevel = 3;

/** Settings step 2 turns off: the page scripts sites most often trip on. */
export const PAGE_FIX_KEYS: readonly OverridableSettingKey[] = ["fingerprintResistance", "cookieBannerAutoReject"];

export function isSiteFixLevel(value: unknown): value is SiteFixLevel {
  return value === 1 || value === 2 || value === 3;
}

/** The level for hostname: its own entry or its nearest parent's, else 0. */
export function siteFixLevel(settings: Pick<Settings, "siteFixes">, hostname: string): 0 | SiteFixLevel {
  for (const domain of domainChain(hostname)) {
    const level = settings.siteFixes[domain];
    if (isSiteFixLevel(level)) return level;
  }
  return 0;
}

/** Hostnames fixed to at least `level`. */
export function sitesFixedTo(settings: Pick<Settings, "siteFixes">, level: SiteFixLevel): string[] {
  return Object.entries(settings.siteFixes)
    .filter(([, l]) => isSiteFixLevel(l) && l >= level)
    .map(([host]) => host)
    .sort();
}
