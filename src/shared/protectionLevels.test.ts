import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, type Settings } from "../types";
import { STRICT_LISTS } from "./filterPresets";
import { LEVELS, detectLevel, levelDifferences, levelPatch, nearestLevel } from "./protectionLevels";

/** What a fresh install saves (background/settings.ts applyFreshInstallDefaults). */
const freshInstall: Settings = { ...DEFAULT_SETTINGS, filterGroups: STRICT_LISTS };
const withPatch = (base: Settings, patch: Partial<Settings>): Settings => ({ ...base, ...patch });

describe("protection levels", () => {
  it("reads a fresh install as Balanced, so nobody's blocking changes", () => {
    expect(detectLevel(freshInstall)).toBe("balanced");
  });

  it("reads an older install that never touched a list as Balanced too", () => {
    // Lists with no saved choice read as on, apart from the whole-page list.
    expect(detectLevel({ ...DEFAULT_SETTINGS, filterGroups: { "ad-pages": true } })).toBe("balanced");
    expect(detectLevel({ ...DEFAULT_SETTINGS, filterGroups: {} })).toBe("custom");
    expect(nearestLevel({ ...DEFAULT_SETTINGS, filterGroups: {} })).toBe("balanced");
  });

  it("picking a level and reading it back gives the same level", () => {
    for (const level of ["light", "balanced", "strict"] as const) {
      expect(detectLevel(withPatch(freshInstall, levelPatch(level, freshInstall)))).toBe(level);
    }
  });

  it("Light keeps ads and the dangerous-site lists, and drops trackers and pop-up blocking", () => {
    const light = withPatch(freshInstall, levelPatch("light", freshInstall));
    for (const group of ["ads", "scam", "badware", "malicious-urls", "phishing-urls"]) expect(light.filterGroups[group], group).toBe(true);
    for (const group of ["trackers", "popups", "cookie-notices", "annoyances", "ad-pages"]) expect(light.filterGroups[group], group).toBe(false);
    expect(light.cookieBannerAutoReject).toBe(false);
  });

  it("Strict adds hidden trackers, fingerprint noise and hiding the IP, never the browser-wide cookie block", () => {
    expect(LEVELS.strict.settings).toMatchObject({ cnameUncloaking: true, fingerprintResistance: true, webrtcLeakProtection: true, blockThirdPartyCookies: false });
  });

  it("leaves lists and settings outside the levels alone", () => {
    const patch = levelPatch("light", { filterGroups: { "some-new-list": false } });
    expect(patch.filterGroups!["some-new-list"]).toBe(false);
    expect(patch).not.toHaveProperty("aggressiveFeedAdRemoval");
    expect(patch).not.toHaveProperty("blockTwitchAds");
  });

  it("Warn about scam sites sits beside the levels: off, the level stays, and picking a level leaves it off", () => {
    const off = withPatch(freshInstall, { filterGroups: { ...STRICT_LISTS, "malicious-urls": false, "phishing-urls": false, scam: false } });
    expect(detectLevel(off)).toBe("balanced");
    const light = withPatch(off, levelPatch("light", off));
    expect(detectLevel(light)).toBe("light");
    for (const group of ["malicious-urls", "phishing-urls", "scam"]) expect(light.filterGroups[group], group).toBe(false);
  });

  it("an extra (YouTube, Twitch, sponsored posts, search) doesn't change the level", () => {
    expect(detectLevel(withPatch(freshInstall, { aggressiveFeedAdRemoval: false, blockTwitchAds: false, grayscaleUnblockableAds: false, hideSeoSpamResults: true }))).toBe("balanced");
  });

  describe("existing users' switches map onto the nearest level", () => {
    it("Block ads off is Custom, closest to Balanced", () => {
      const s = withPatch(freshInstall, { filterGroups: { ...STRICT_LISTS, ads: false } });
      expect(detectLevel(s)).toBe("custom");
      expect(nearestLevel(s)).toBe("balanced");
      expect(levelDifferences(s, "balanced")).toEqual(["ads"]);
    });

    it("cookie pop-ups and new-tab blocking off is closest to Balanced", () => {
      const s = withPatch(freshInstall, { cookieBannerAutoReject: false, filterGroups: { ...STRICT_LISTS, "cookie-notices": false, popups: false } });
      expect(nearestLevel(s)).toBe("balanced");
    });

    it("fingerprinting and Hide IP on is Strict once hidden trackers is on too", () => {
      const s = withPatch(freshInstall, { fingerprintResistance: true, webrtcLeakProtection: true });
      expect(detectLevel(s)).toBe("custom");
      expect(nearestLevel(s)).toBe("strict");
      expect(detectLevel({ ...s, cnameUncloaking: true })).toBe("strict");
    });

    it("cross-site cookies on is Custom, since no level turns it on", () => {
      expect(detectLevel(withPatch(freshInstall, { blockThirdPartyCookies: true }))).toBe("custom");
    });
  });
});
