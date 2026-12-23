// Protection levels: Light, Balanced and Strict in Settings, in place of the
// 12 switches Protection used to list. A level sets the filter lists and
// the privacy settings that decide how much Moat blocks. The extras (YouTube,
// Twitch, sponsored posts, low-quality search results) are site features and
// sit outside the levels.
//
// The level isn't stored: it's read off the settings each time. So nobody's
// blocking changes on update, and someone who changed a switch under Advanced
// simply sees Custom, with the level they're closest to. Balanced is exactly
// what a fresh install has had since 0.11.354 (every list on, the browser-wide
// privacy settings off), so everyone who never changed a switch reads as
// Balanced. Pure, so it's testable without a browser.
import type { Settings } from "../types";
import { ALL_TOGGLEABLE_GROUPS, OFF_UNTIL_ASKED, isGroupOn } from "./filterPresets.ts";

export type ProtectionLevel = "light" | "balanced" | "strict";
export const PROTECTION_LEVELS: readonly ProtectionLevel[] = ["light", "balanced", "strict"];

/** The settings a level decides, besides the filter lists. */
export const LEVEL_KEYS = ["cookieBannerAutoReject", "cnameUncloaking", "fingerprintResistance", "webrtcLeakProtection", "blockThirdPartyCookies"] as const;
type LevelKey = (typeof LEVEL_KEYS)[number];

/** The lists behind "Warn about scam sites", the switch that sits beside the
 * levels in Settings. No level decides them: picking a level leaves that
 * switch as it is, and turning it off doesn't make the level Custom (it
 * used to, and the Custom line then pointed at Advanced, where the switch
 * isn't). */
export const SCAM_SWITCH_GROUPS: readonly string[] = ["malicious-urls", "phishing-urls", "scam"];

/** Every list a level decides, including the opt-in whole-page list. */
export const LEVEL_GROUPS: readonly string[] = [...ALL_TOGGLEABLE_GROUPS, ...OFF_UNTIL_ASKED].filter((group) => !SCAM_SWITCH_GROUPS.includes(group));

export interface LevelDefinition {
  filterGroups: Record<string, boolean>;
  settings: Record<LevelKey, boolean>;
}

/** Light: ads and dangerous sites, for people who meet broken sites often. */
const LIGHT_GROUPS = ["ads", "oisd", "badware", "tracker-cookies"];

function groups(on: readonly string[]): Record<string, boolean> {
  return Object.fromEntries(LEVEL_GROUPS.map((group) => [group, on.includes(group)]));
}

export const LEVELS: Record<ProtectionLevel, LevelDefinition> = {
  light: {
    filterGroups: groups(LIGHT_GROUPS),
    settings: { cookieBannerAutoReject: false, cnameUncloaking: false, fingerprintResistance: false, webrtcLeakProtection: false, blockThirdPartyCookies: false },
  },
  // Light, plus trackers, link tracking, pop-up tabs, cookie pop-ups and the
  // annoyance lists: today's default.
  balanced: {
    filterGroups: groups(LEVEL_GROUPS),
    settings: { cookieBannerAutoReject: true, cnameUncloaking: false, fingerprintResistance: false, webrtcLeakProtection: false, blockThirdPartyCookies: false },
  },
  // Balanced, plus hidden trackers, fingerprint noise and hiding the IP
  // address. Not the browser-wide cross-site cookie block: it broke sign-ins
  // and ignored pause (field report 2026-10-14), so no level turns it on.
  strict: {
    filterGroups: groups(LEVEL_GROUPS),
    settings: { cookieBannerAutoReject: true, cnameUncloaking: true, fingerprintResistance: true, webrtcLeakProtection: true, blockThirdPartyCookies: false },
  },
};

/** The settings change that picks a level. Other lists and settings stay. */
export function levelPatch(level: ProtectionLevel, current: Pick<Settings, "filterGroups">): Partial<Settings> {
  const def = LEVELS[level];
  return { filterGroups: { ...current.filterGroups, ...def.filterGroups }, ...def.settings };
}

/** What differs from a level: the lists and settings it would change. */
export function levelDifferences(settings: Settings, level: ProtectionLevel): string[] {
  const def = LEVELS[level];
  const lists = LEVEL_GROUPS.filter((group) => isGroupOn(settings.filterGroups, group) !== def.filterGroups[group]);
  const keys = LEVEL_KEYS.filter((key) => settings[key] !== def.settings[key]);
  return [...lists, ...keys];
}

/** The level these settings match, or "custom" once something differs. */
export function detectLevel(settings: Settings): ProtectionLevel | "custom" {
  return PROTECTION_LEVELS.find((level) => levelDifferences(settings, level).length === 0) ?? "custom";
}

/** The level with the fewest differences (Balanced wins a tie). */
export function nearestLevel(settings: Settings): ProtectionLevel {
  const order: ProtectionLevel[] = ["balanced", "light", "strict"];
  return order.reduce((best, level) => (levelDifferences(settings, level).length < levelDifferences(settings, best).length ? level : best));
}
