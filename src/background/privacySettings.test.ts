import { describe, expect, it, vi } from "vitest";
import browser from "webextension-polyfill";
import type { Settings } from "../types";

vi.mock("webextension-polyfill", () => ({
  default: { privacy: undefined },
}));

const { applyPrivacySettings } = await import("./privacySettings");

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

function setPrivacy(privacy: unknown): void {
  (browser as unknown as { privacy: unknown }).privacy = privacy;
}

describe("applyPrivacySettings", () => {
  it("does nothing (and doesn't throw) when browser.privacy is unavailable", async () => {
    setPrivacy(undefined);
    await expect(applyPrivacySettings(baseSettings)).resolves.toBeUndefined();
  });

  it("sets the Chrome-shaped thirdPartyCookiesAllowed when present, not cookieConfig", async () => {
    const thirdPartyCookiesAllowed = { set: vi.fn(() => Promise.resolve()) };
    const cookieConfig = { set: vi.fn(() => Promise.resolve()) };
    setPrivacy({
      network: { webRTCIPHandlingPolicy: { set: vi.fn(() => Promise.resolve()) } },
      websites: { thirdPartyCookiesAllowed, cookieConfig },
    });

    await applyPrivacySettings({ ...baseSettings, blockThirdPartyCookies: true });

    expect(thirdPartyCookiesAllowed.set).toHaveBeenCalledWith({ value: false });
    expect(cookieConfig.set).not.toHaveBeenCalled();
  });

  it("clears thirdPartyCookiesAllowed (rather than setting it) when blockThirdPartyCookies is false (Chrome shape)", async () => {
    const thirdPartyCookiesAllowed = { set: vi.fn(() => Promise.resolve()), clear: vi.fn(() => Promise.resolve()) };
    setPrivacy({ websites: { thirdPartyCookiesAllowed } });

    await applyPrivacySettings({ ...baseSettings, blockThirdPartyCookies: false });

    expect(thirdPartyCookiesAllowed.clear).toHaveBeenCalledWith({});
    expect(thirdPartyCookiesAllowed.set).not.toHaveBeenCalled();
  });

  it("hands the browser's cookie setting back while Moat is off, even with the toggle on", async () => {
    const thirdPartyCookiesAllowed = { set: vi.fn(() => Promise.resolve()), clear: vi.fn(() => Promise.resolve()) };
    setPrivacy({ websites: { thirdPartyCookiesAllowed } });

    await applyPrivacySettings({ ...baseSettings, enabled: false, blockThirdPartyCookies: true });

    expect(thirdPartyCookiesAllowed.set).not.toHaveBeenCalled();
    expect(thirdPartyCookiesAllowed.clear).toHaveBeenCalledWith({});
  });

  it("falls back to Firefox's cookieConfig when thirdPartyCookiesAllowed doesn't exist", async () => {
    const cookieConfig = { set: vi.fn(() => Promise.resolve()), clear: vi.fn(() => Promise.resolve()) };
    setPrivacy({ websites: { cookieConfig } });

    await applyPrivacySettings({ ...baseSettings, blockThirdPartyCookies: true });

    expect(cookieConfig.set).toHaveBeenCalledWith({ value: { behavior: "reject_third_party" } });
  });

  it("clears cookieConfig (rather than setting it back to allow_all) when the toggle is off (Firefox shape)", async () => {
    const cookieConfig = { set: vi.fn(() => Promise.resolve()), clear: vi.fn(() => Promise.resolve()) };
    setPrivacy({ websites: { cookieConfig } });

    await applyPrivacySettings({ ...baseSettings, blockThirdPartyCookies: false });

    expect(cookieConfig.clear).toHaveBeenCalledWith({});
    expect(cookieConfig.set).not.toHaveBeenCalled();
  });

  it("maps webrtcLeakProtection to disable_non_proxied_udp when on, clears the setting when off", async () => {
    const webRTCIPHandlingPolicy = { set: vi.fn(() => Promise.resolve()), clear: vi.fn(() => Promise.resolve()) };
    setPrivacy({ network: { webRTCIPHandlingPolicy } });

    await applyPrivacySettings({ ...baseSettings, webrtcLeakProtection: true });
    expect(webRTCIPHandlingPolicy.set).toHaveBeenCalledWith({ value: "disable_non_proxied_udp" });

    webRTCIPHandlingPolicy.set.mockClear();
    await applyPrivacySettings({ ...baseSettings, webrtcLeakProtection: false });
    expect(webRTCIPHandlingPolicy.clear).toHaveBeenCalledWith({});
    expect(webRTCIPHandlingPolicy.set).not.toHaveBeenCalled();
  });

  it("always tries to enable the native Firefox GPC setting when present, regardless of toggles", async () => {
    const globalPrivacyControl = { set: vi.fn(() => Promise.resolve()) };
    setPrivacy({ network: { globalPrivacyControl } });

    await applyPrivacySettings(baseSettings);

    expect(globalPrivacyControl.set).toHaveBeenCalledWith({ value: true });
  });

  it("swallows a rejected settings.set() instead of throwing (e.g. enterprise policy lock)", async () => {
    const webRTCIPHandlingPolicy = { set: vi.fn(() => Promise.reject(new Error("locked by policy"))) };
    setPrivacy({ network: { webRTCIPHandlingPolicy } });

    await expect(applyPrivacySettings({ ...baseSettings, webrtcLeakProtection: true })).resolves.toBeUndefined();
  });

  it("sets Firefox's resistFingerprinting/firstPartyIsolate when their toggles are on, clears them when off", async () => {
    const resistFingerprinting = { set: vi.fn(() => Promise.resolve()), clear: vi.fn(() => Promise.resolve()) };
    const firstPartyIsolate = { set: vi.fn(() => Promise.resolve()), clear: vi.fn(() => Promise.resolve()) };
    setPrivacy({ websites: { resistFingerprinting, firstPartyIsolate } });

    await applyPrivacySettings({ ...baseSettings, firefoxResistFingerprinting: true, firefoxFirstPartyIsolate: true });
    expect(resistFingerprinting.set).toHaveBeenCalledWith({ value: true });
    expect(firstPartyIsolate.set).toHaveBeenCalledWith({ value: true });

    resistFingerprinting.set.mockClear();
    firstPartyIsolate.set.mockClear();
    await applyPrivacySettings({ ...baseSettings, firefoxResistFingerprinting: false, firefoxFirstPartyIsolate: false });
    expect(resistFingerprinting.clear).toHaveBeenCalledWith({});
    expect(firstPartyIsolate.clear).toHaveBeenCalledWith({});
    expect(resistFingerprinting.set).not.toHaveBeenCalled();
    expect(firstPartyIsolate.set).not.toHaveBeenCalled();
  });

  it("does nothing for resistFingerprinting/firstPartyIsolate on Chrome, where they don't exist", async () => {
    // Chrome's privacy.websites has no resistFingerprinting/firstPartyIsolate
    // at all -- same shape privacySettings.ts already handles for
    // thirdPartyCookiesAllowed vs. cookieConfig, just both undefined here.
    const thirdPartyCookiesAllowed = { set: vi.fn(() => Promise.resolve()) };
    setPrivacy({ websites: { thirdPartyCookiesAllowed } });

    await expect(
      applyPrivacySettings({ ...baseSettings, firefoxResistFingerprinting: true, firefoxFirstPartyIsolate: true })
    ).resolves.toBeUndefined();
  });

  it("turns off link pings and Chrome's ad APIs while Moat is on, and hands them back when it's off", async () => {
    const make = () => ({ set: vi.fn(() => Promise.resolve()), clear: vi.fn(() => Promise.resolve()) });
    const websites = {
      hyperlinkAuditingEnabled: make(),
      topicsEnabled: make(),
      fledgeEnabled: make(),
      adMeasurementEnabled: make(),
    };
    setPrivacy({ websites });

    await applyPrivacySettings(baseSettings);
    for (const setting of Object.values(websites)) {
      expect(setting.set).toHaveBeenCalledWith({ value: false });
      setting.set.mockClear();
    }

    await applyPrivacySettings({ ...baseSettings, enabled: false });
    for (const setting of Object.values(websites)) {
      expect(setting.clear).toHaveBeenCalledWith({});
      expect(setting.set).not.toHaveBeenCalled();
    }
  });
});
