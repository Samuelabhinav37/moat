import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Settings } from "../types";
import type { DeclarativeNetRequest } from "webextension-polyfill";

const updateDynamicRules = vi.fn(
  (_options: { removeRuleIds: number[]; addRules: DeclarativeNetRequest.Rule[] }) => Promise.resolve()
);

vi.mock("webextension-polyfill", () => ({
  default: { declarativeNetRequest: { updateDynamicRules } },
}));

const { applyCustomRules } = await import("./applyCustomRules");
const { CUSTOM_BLOCK_ID_START, CUSTOM_ALLOW_ID_START } = await import("./customRules");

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

beforeEach(() => {
  updateDynamicRules.mockClear();
});

describe("applyCustomRules", () => {
  it("applies both block and allow rules in a single atomic call", async () => {
    await applyCustomRules({ ...baseSettings, customBlockedDomains: ["ads.example.com"], customAllowedDomains: ["good.example.com"] });

    expect(updateDynamicRules).toHaveBeenCalledTimes(1);
    const args = updateDynamicRules.mock.calls[0]![0];
    expect(args.removeRuleIds).toContain(CUSTOM_BLOCK_ID_START);
    expect(args.removeRuleIds).toContain(CUSTOM_ALLOW_ID_START);
    expect(args.addRules.map((r) => r.id)).toEqual([CUSTOM_BLOCK_ID_START, CUSTOM_ALLOW_ID_START]);
  });

  it("does not throw when the browser API call fails", async () => {
    updateDynamicRules.mockRejectedValueOnce(new Error("quota"));
    await expect(applyCustomRules(baseSettings)).resolves.toBeUndefined();
  });

  it("never emits an allow rule for a domain in the managed-blocked list, even if the user added it to their own allow list", async () => {
    await applyCustomRules(
      { ...baseSettings, customBlockedDomains: ["tracker.com"], customAllowedDomains: ["tracker.com", "safe.com"] },
      ["tracker.com"]
    );

    const args = updateDynamicRules.mock.calls[0]![0];
    const allowed = args.addRules.filter((r) => r.action.type === "allow").flatMap((r) => r.condition.requestDomains ?? []);
    expect(allowed).toEqual(["safe.com"]);
  });

  it("never emits an allow rule for the PARENT of a managed-blocked domain either", async () => {
    // ||example.com^ matches ads.example.com too, so allow-listing the
    // parent would otherwise silently undo a block on a specific subdomain.
    await applyCustomRules(
      { ...baseSettings, customAllowedDomains: ["example.com", "safe.com"] },
      ["ads.example.com"]
    );

    const args = updateDynamicRules.mock.calls[0]![0];
    const allowed = args.addRules.filter((r) => r.action.type === "allow").flatMap((r) => r.condition.requestDomains ?? []);
    expect(allowed).toEqual(["safe.com"]);
  });
});

describe("applyCustomRules: pausing and enterprise blocks", () => {
  it("sends the pause rule and the managed block rules in the same single call", async () => {
    const { PAUSE_RULE_ID, MANAGED_BLOCK_ID_START } = await import("./customRules");
    await applyCustomRules({ ...baseSettings, disabledSites: ["paused.example"] }, ["banned.example"]);

    expect(updateDynamicRules).toHaveBeenCalledTimes(1);
    const args = updateDynamicRules.mock.calls[0]![0];
    const pause = args.addRules.find((r) => r.id === PAUSE_RULE_ID);
    expect(pause?.action.type).toBe("allowAllRequests");
    expect(pause?.condition.requestDomains).toEqual(["paused.example"]);
    expect(args.addRules.some((r) => r.id === MANAGED_BLOCK_ID_START)).toBe(true);
  });

  it("removes the pause rule once the last paused site is resumed", async () => {
    const { PAUSE_RULE_ID } = await import("./customRules");
    await applyCustomRules({ ...baseSettings, disabledSites: [] });
    const args = updateDynamicRules.mock.calls[0]![0];
    expect(args.removeRuleIds).toContain(PAUSE_RULE_ID);
    expect(args.addRules.some((r) => r.id === PAUSE_RULE_ID)).toBe(false);
  });
});
