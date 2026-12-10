// Filtering-level presets: the "How much to block" cards in Settings, plus
// Essential under Advanced settings -> Filter lists. "standard" (shown as
// Balanced) is applied automatically on a genuine fresh install -- see
// background/settings.ts's applyFreshInstallDefaults(). Pure module (no
// browser APIs) so it's directly unit-testable, and shared rather than
// options-only since the background bundle needs it too.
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

export type PresetName = "off" | keyof typeof PRESETS;

/** Applies cleanly to a Partial<Settings> patch for setSettings(). "off" only flips the master switch. */
export function presetPatch(name: PresetName): Partial<Settings> {
  if (name === "off") return { enabled: false };
  const preset = PRESETS[name];
  return { enabled: true, ...preset };
}

function normalizedGroups(filterGroups: Settings["filterGroups"]): Record<string, boolean> {
  return Object.fromEntries(ALL_TOGGLEABLE_GROUPS.map((group) => [group, filterGroups[group] ?? true]));
}

function sameGroups(a: Record<string, boolean>, b: Record<string, boolean>): boolean {
  return ALL_TOGGLEABLE_GROUPS.every((group) => a[group] === b[group]);
}

/** Which preset (if any) the current settings exactly match -- "custom" once the user hand-tweaks something. */
export function detectPreset(settings: Settings): PresetName | "custom" {
  if (!settings.enabled) return "off";

  const current = normalizedGroups(settings.filterGroups);
  for (const [name, preset] of Object.entries(PRESETS) as [PresetName, PresetDefinition][]) {
    const matches =
      sameGroups(current, preset.filterGroups) &&
      settings.webrtcLeakProtection === preset.webrtcLeakProtection &&
      settings.blockThirdPartyCookies === preset.blockThirdPartyCookies &&
      settings.fingerprintResistance === preset.fingerprintResistance;
    if (matches) return name;
  }
  return "custom";
}

const CARD_PRESETS = ["standard", "lite", "strict"] as const;
const PRIVACY_KEYS = ["blockThirdPartyCookies", "webrtcLeakProtection", "fingerprintResistance"] as const;

export interface PresetDifference {
  /** The level card the settings are closest to (Balanced wins a tie). */
  base: (typeof CARD_PRESETS)[number];
  /** Filter groups and privacy settings turned on beyond that level. */
  added: string[];
  /** Filter groups and privacy settings that level has on, but are off here. */
  removed: string[];
}

/** For a hand-picked mix: the nearest level, and what differs from it. */
export function presetDifference(settings: Settings): PresetDifference {
  const current = normalizedGroups(settings.filterGroups);
  let best: PresetDifference | null = null;
  for (const base of CARD_PRESETS) {
    const preset = PRESETS[base];
    const added: string[] = [];
    const removed: string[] = [];
    for (const group of ALL_TOGGLEABLE_GROUPS) {
      if (current[group] && !preset.filterGroups[group]) added.push(group);
      if (!current[group] && preset.filterGroups[group]) removed.push(group);
    }
    for (const key of PRIVACY_KEYS) {
      if (settings[key] && !preset[key]) added.push(key);
      if (!settings[key] && preset[key]) removed.push(key);
    }
    if (!best || added.length + removed.length < best.added.length + best.removed.length) best = { base, added, removed };
  }
  return best as PresetDifference;
}
