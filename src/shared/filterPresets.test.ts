import { describe, expect, it } from "vitest";
import { ALL_TOGGLEABLE_GROUPS, detectPreset, isGroupOn, presetDifference, presetPatch, PRESETS } from "./filterPresets";
import { DEFAULT_SETTINGS } from "../types";
import type { Settings } from "../types";

const baseSettings: Settings = {
  disabledSites: [],
  pausedUntil: {},
  siteFixes: {},
  siteAllows: {},
  shareTrouble: "ask",
  pauseInfo: {},
  enabled: true,
  webrtcLeakProtection: false,
  blockThirdPartyCookies: false,
  firefoxResistFingerprinting: false,
  firefoxFirstPartyIsolate: false,
  fingerprintResistance: false,
  fingerprintSeed: "",
  fingerprintRotatePerSession: false,
  filterGroups: {},
  customBlockedDomains: [],
  customAllowedDomains: [],
  customCosmeticRules: {},
  customGrayscaleRules: {},
  grayscaleUnblockableAds: false,
  aggressiveFeedAdRemoval: false,
  cookieBannerAutoReject: false,
  cnameUncloaking: false,
  syncEnabled: false,
  theme: "system",
  leakedPasswordCheck: false,
  permissionGuardCamera: false,
  permissionGuardMicrophone: false,
  permissionGuardLocation: false,
  hideSeoSpamResults: false,
  perSiteOverrides: {},
};

describe("presetPatch", () => {
  it("off only flips the master switch, leaving filter groups untouched", () => {
    expect(presetPatch("off")).toEqual({ enabled: false });
  });

  it("lite enables essential's groups minus phishing-urls", () => {
    const patch = presetPatch("lite");
    expect(patch.enabled).toBe(true);
    expect(patch.filterGroups?.ads).toBe(true);
    expect(patch.filterGroups?.["malicious-urls"]).toBe(true);
    expect(patch.filterGroups?.["phishing-urls"]).toBe(false);
    expect(patch.filterGroups?.trackers).toBe(false);
  });

  it("essential enables only ads/popups/security groups", () => {
    const patch = presetPatch("essential");
    expect(patch.enabled).toBe(true);
    expect(patch.filterGroups?.ads).toBe(true);
    expect(patch.filterGroups?.["malicious-urls"]).toBe(true);
    expect(patch.filterGroups?.trackers).toBe(false);
    expect(patch.filterGroups?.["cookie-notices"]).toBe(false);
  });

  it("standard adds trackers and url-tracking on top of essential", () => {
    const patch = presetPatch("standard");
    expect(patch.filterGroups?.trackers).toBe(true);
    expect(patch.filterGroups?.["url-tracking"]).toBe(true);
    expect(patch.filterGroups?.["cookie-notices"]).toBe(false);
  });

  it("strict enables every group and every privacy toggle but the browser-wide cookie block", () => {
    const patch = presetPatch("strict");
    for (const group of ALL_TOGGLEABLE_GROUPS) {
      expect(patch.filterGroups?.[group]).toBe(true);
    }
    expect(patch.webrtcLeakProtection).toBe(true);
    // It broke sign-ins and ignored pause; tracker-cookies covers cookies instead.
    expect(patch.blockThirdPartyCookies).toBe(false);
    expect(patch.fingerprintResistance).toBe(true);
  });

  it("every level strips tracker cookies", () => {
    for (const name of ["lite", "essential", "standard", "strict"] as const) {
      expect(presetPatch(name).filterGroups?.["tracker-cookies"]).toBe(true);
    }
  });
});

describe("detectPreset", () => {
  it("detects off when the master switch is disabled, regardless of filter groups", () => {
    expect(detectPreset({ ...baseSettings, enabled: false })).toBe("off");
  });

  it("detects standard as the default state (all groups on, no explicit overrides)", () => {
    // Default filterGroups is {} -- every group defaults to "on" per
    // effectiveFilterGroupState, which matches standard except it also
    // needs cookie-notices/annoyances/social-widgets off to be "standard"
    // rather than "strict". So build it explicitly instead of relying on {}.
    const settings = { ...baseSettings, ...presetPatch("standard") };
    expect(detectPreset(settings)).toBe("standard");
  });

  it("detects essential when only its groups are on", () => {
    const settings = { ...baseSettings, ...presetPatch("essential") };
    expect(detectPreset(settings)).toBe("essential");
  });

  it("detects strict when everything is on", () => {
    const settings = { ...baseSettings, ...presetPatch("strict") };
    expect(detectPreset(settings)).toBe("strict");
  });

  it("detects custom once the user hand-tweaks a single group away from any preset", () => {
    const settings = { ...baseSettings, ...presetPatch("standard") };
    settings.filterGroups = { ...settings.filterGroups, annoyances: true };
    expect(detectPreset(settings)).toBe("custom");
  });

  it("detects custom when a privacy toggle doesn't match any preset's combination", () => {
    const settings = { ...baseSettings, ...presetPatch("essential"), fingerprintResistance: true };
    expect(detectPreset(settings)).toBe("custom");
  });

  it("round-trips every preset through presetPatch -> detectPreset", () => {
    for (const name of Object.keys(PRESETS) as (keyof typeof PRESETS)[]) {
      const settings = { ...baseSettings, ...presetPatch(name) };
      expect(detectPreset(settings)).toBe(name);
    }
  });
});

describe("presetDifference", () => {
  const balanced = { ...DEFAULT_SETTINGS, ...presetPatch("standard") } as Settings;

  it("names the extra list on top of Balanced", () => {
    const mix = { ...balanced, filterGroups: { ...balanced.filterGroups, "social-widgets": true } };
    expect(presetDifference(mix)).toEqual({ base: "standard", added: ["social-widgets"], removed: [] });
  });

  it("names a list turned off, and a privacy setting turned on", () => {
    const mix = { ...balanced, filterGroups: { ...balanced.filterGroups, trackers: false }, webrtcLeakProtection: true };
    expect(presetDifference(mix)).toEqual({ base: "standard", added: ["webrtcLeakProtection"], removed: ["trackers"] });
  });

  it("picks the nearest level, not always Balanced", () => {
    const strict = { ...DEFAULT_SETTINGS, ...presetPatch("strict") } as Settings;
    const mix = { ...strict, filterGroups: { ...strict.filterGroups, annoyances: false } };
    expect(presetDifference(mix)).toEqual({ base: "strict", added: [], removed: ["annoyances"] });
  });
});

describe("isGroupOn", () => {
  it("reads an untouched list as on, except page blocking, which waits to be asked", () => {
    expect(isGroupOn({}, "ads")).toBe(true);
    expect(isGroupOn({}, "ad-pages")).toBe(false);
    expect(isGroupOn({ "ad-pages": true }, "ad-pages")).toBe(true);
  });

  it("leaves page blocking out of every level, so turning it on keeps the level", () => {
    const strict = { ...DEFAULT_SETTINGS, ...presetPatch("strict") } as Settings;
    expect(detectPreset({ ...strict, filterGroups: { ...strict.filterGroups, "ad-pages": true } })).toBe("strict");
  });
});
