import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, type Settings } from "../types";

const localGet = vi.fn();
const managedGet = vi.fn();
const onMessageListeners: Array<(message: unknown) => void> = [];

vi.mock("webextension-polyfill", () => ({
  default: {
    storage: {
      local: { get: (...args: unknown[]) => localGet(...args) },
      managed: { get: (...args: unknown[]) => managedGet(...args) },
    },
    runtime: {
      onMessage: {
        addListener: (fn: (message: unknown) => void) => {
          onMessageListeners.push(fn);
        },
      },
    },
  },
}));

// Two separate module instances so this test can exercise cross-script
// sharing the same way two independently-bundled content scripts would,
// without actually needing two Rollup builds -- both import paths resolve
// to the same globalThis-backed cache by design.
async function importFresh() {
  vi.resetModules();
  return import("./siteDisabled");
}

describe("getEffectiveSettingsHere caching", () => {
  beforeEach(() => {
    localGet.mockReset().mockResolvedValue({});
    managedGet.mockReset().mockResolvedValue({});
    onMessageListeners.length = 0;
    // Simulates a fresh page load: no leftover cache from a previous test.
    delete (globalThis as Record<string, unknown>).__moatEffectiveSettingsCache;
    delete (globalThis as Record<string, unknown>).__moatEffectiveSettingsCacheListenerInstalled;
  });

  afterEach(() => {
    delete (globalThis as Record<string, unknown>).__moatEffectiveSettingsCache;
    delete (globalThis as Record<string, unknown>).__moatEffectiveSettingsCacheListenerInstalled;
  });

  it("only fetches once across repeated calls within one module", async () => {
    const { getEffectiveSettingsHere } = await importFresh();
    await getEffectiveSettingsHere();
    await getEffectiveSettingsHere();
    await getEffectiveSettingsHere();
    expect(localGet).toHaveBeenCalledTimes(1);
    expect(managedGet).toHaveBeenCalledTimes(1);
  });

  it("shares the cache across two separately-imported module instances (simulating two content scripts)", async () => {
    const scriptA = await importFresh();
    // Re-importing without resetModules gives a *different* module registry
    // entry only if the cache key weren't on globalThis -- this simulates
    // two independent IIFE bundles both pointing at the same shared realm.
    vi.resetModules();
    const scriptB = await import("./siteDisabled");

    await scriptA.getEffectiveSettingsHere();
    await scriptB.getEffectiveSettingsHere();

    expect(localGet).toHaveBeenCalledTimes(1);
    expect(managedGet).toHaveBeenCalledTimes(1);
  });

  it("re-fetches after the worker says the settings changed", async () => {
    const { getEffectiveSettingsHere } = await importFresh();
    await getEffectiveSettingsHere();
    expect(localGet).toHaveBeenCalledTimes(1);

    expect(onMessageListeners).toHaveLength(1);
    onMessageListeners[0]!({ type: "settings-changed" });

    await getEffectiveSettingsHere();
    expect(localGet).toHaveBeenCalledTimes(2);
  });

  it("ignores other messages", async () => {
    const { getEffectiveSettingsHere } = await importFresh();
    await getEffectiveSettingsHere();
    onMessageListeners[0]!({ type: "popup-notice" });
    await getEffectiveSettingsHere();
    expect(localGet).toHaveBeenCalledTimes(1);
  });

  it("does not cache a rejected fetch", async () => {
    localGet.mockReset().mockRejectedValueOnce(new Error("boom")).mockResolvedValue({});
    const { getEffectiveSettingsHere } = await importFresh();

    await expect(getEffectiveSettingsHere()).rejects.toThrow("boom");
    await expect(getEffectiveSettingsHere()).resolves.toMatchObject(DEFAULT_SETTINGS);
    expect(localGet).toHaveBeenCalledTimes(2);
  });

  it("installs the invalidation listener only once even across module instances", async () => {
    const scriptA = await importFresh();
    vi.resetModules();
    const scriptB = await import("./siteDisabled");

    await scriptA.getEffectiveSettingsHere();
    await scriptB.getEffectiveSettingsHere();

    expect(onMessageListeners).toHaveLength(1);
  });
});

describe("isDisabled", () => {
  // The top page itself, so it needs nobody to say which page it is in.
  beforeEach(() => {
    const top = {};
    vi.stubGlobal("window", Object.assign(top, { top }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is true on a subdomain of a paused site", async () => {
    vi.stubGlobal("location", { hostname: "shop.example.com" });
    const { isDisabled } = await importFresh();
    const settings: Settings = { ...DEFAULT_SETTINGS, disabledSites: ["example.com"] };
    expect(await isDisabled(settings)).toBe(true);
  });

  it("is false on a parent domain of a paused site", async () => {
    vi.stubGlobal("location", { hostname: "example.com" });
    const { isDisabled } = await importFresh();
    const settings: Settings = { ...DEFAULT_SETTINGS, disabledSites: ["shop.example.com"] };
    expect(await isDisabled(settings)).toBe(false);
  });
});
