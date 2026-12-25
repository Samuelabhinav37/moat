// The filtering presets the build checks against Chrome's rule limit, and
// which lists start on (scripts/manifest.ts, scripts/validate-rules.mjs,
// background/settings.ts). Settings' levels are in protectionLevels.ts.
import type { Settings } from "../types";

export const ALL_TOGGLEABLE_GROUPS = [
  "ads",
  "trackers",
  "url-tracking",
  "popups",
  "malicious-urls",
  "phishing-urls",
  "scam",
  "badware",
  "social-widgets",
  "cookie-notices",
  "annoyances",
  "oisd",
  "tracker-cookies",
] as const;

// oisd is on in every preset. It used to be missing from this file entirely,
// which still left it on (a group no preset mentions reads as on) but
// uncounted, and pushed the fresh-install preset past Chrome's rule limit.
// The build now prunes the ~70% of it the ads lists already cover, and
// scripts/validate-rules.mjs fails if "standard" stops fitting.
// tracker-cookies (Privacy Badger's cookie-blocked domains load without
// their cookies) is in every level: it breaks nothing it doesn't have to,
// and a group missing from older settings reads as on, so leaving it out of
// a level would mark everyone on that level "Customized".
/** Lists that stay off until switched on, unlike the rest, which read as on
 * when the user never touched them. "ad-pages" blocks whole pages
 * (scripts/lib/adPageRules.mjs), so it's opt-in and in no level. */
export const OFF_UNTIL_ASKED: ReadonlySet<string> = new Set(["ad-pages"]);

export function isGroupOn(filterGroups: Settings["filterGroups"], group: string): boolean {
  return filterGroups[group] ?? !OFF_UNTIL_ASKED.has(group);
}

const SECURITY_AND_ADS = ["ads", "oisd", "popups", "malicious-urls", "phishing-urls", "scam", "badware", "tracker-cookies"];

// Same as essential, minus phishing-urls (Moat's single largest security
// list at ~64,600 rules). Not a hand-picked ideal blocklist -- it's the
// smallest footprint on offer, for a browser whose shared static-rule budget
// is already mostly taken by other extensions (see README's Known
// Limitations section). Still real ad+malware+scam blocking, just without
// the one list that costs the most. Run `npm run filters:update` to see each
// preset's current rule total.
const LITE_GROUPS = SECURITY_AND_ADS.filter((group) => group !== "phishing-urls");

interface PresetDefinition {
  filterGroups: Record<string, boolean>;
  webrtcLeakProtection: boolean;
  blockThirdPartyCookies: boolean;
  fingerprintResistance: boolean;
}

function groupMap(onGroups: readonly string[]): Record<string, boolean> {
  return Object.fromEntries(ALL_TOGGLEABLE_GROUPS.map((group) => [group, onGroups.includes(group)]));
}

export const PRESETS: Record<"lite" | "essential" | "standard" | "strict", PresetDefinition> = {
  lite: {
    filterGroups: groupMap(LITE_GROUPS),
    webrtcLeakProtection: false,
    blockThirdPartyCookies: false,
    fingerprintResistance: false,
  },
  essential: {
    filterGroups: groupMap(SECURITY_AND_ADS),
    webrtcLeakProtection: false,
    blockThirdPartyCookies: false,
    fingerprintResistance: false,
  },
  standard: {
    filterGroups: groupMap([...SECURITY_AND_ADS, "trackers", "url-tracking"]),
    webrtcLeakProtection: false,
    blockThirdPartyCookies: false,
    fingerprintResistance: false,
  },
  strict: {
    filterGroups: groupMap(ALL_TOGGLEABLE_GROUPS),
    webrtcLeakProtection: true,
    // Not Chrome's browser-wide cookie block any more: it broke sign-ins and
    // ignored pause (field report 2026-10-14). The tracker-cookies list
    // covers cookies in every level instead.
    blockThirdPartyCookies: false,
    fingerprintResistance: true,
  },
};

/** Moat's one level since 0.11.354: every list on, including whole ad and
 * tracker pages. Fresh installs start here and older installs are moved
 * here once (background/settings.ts). Single lists can still be turned
 * off under All settings. */
export const STRICT_LISTS: Record<string, boolean> = Object.fromEntries(
  [...ALL_TOGGLEABLE_GROUPS, ...OFF_UNTIL_ASKED].map((group) => [group, true])
);
