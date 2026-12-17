import { beforeEach, describe, expect, it, vi } from "vitest";
import browser from "webextension-polyfill";

vi.mock("webextension-polyfill", () => {
  const store: Record<string, unknown> = {};
  const syncStore: Record<string, unknown> = {};
  const sessionStore: Record<string, unknown> = {};
  return {
    default: {
      runtime: { getURL: (path: string) => `test://${path}` },
      storage: {
        local: {
          get: (key: string) => Promise.resolve(key in store ? { [key]: store[key] } : {}),
          set: (items: Record<string, unknown>) => {
            Object.assign(store, items);
            return Promise.resolve();
          },
          remove: (key: string) => {
            delete store[key];
            return Promise.resolve();
          },
          clear: () => {
            for (const key of Object.keys(store)) delete store[key];
            return Promise.resolve();
          },
        },
        sync: {
          get: (key: string) => Promise.resolve(key in syncStore ? { [key]: syncStore[key] } : {}),
          set: (items: Record<string, unknown>) => {
            Object.assign(syncStore, items);
            return Promise.resolve();
          },
          remove: (key: string) => {
            delete syncStore[key];
            return Promise.resolve();
          },
          clear: () => {
            for (const key of Object.keys(syncStore)) delete syncStore[key];
            return Promise.resolve();
          },
        },
        session: {
          get: (key: string) => Promise.resolve(key in sessionStore ? { [key]: sessionStore[key] } : {}),
          set: (items: Record<string, unknown>) => {
            Object.assign(sessionStore, items);
            return Promise.resolve();
          },
          remove: (key: string) => {
            delete sessionStore[key];
            return Promise.resolve();
          },
          clear: () => {
            for (const key of Object.keys(sessionStore)) delete sessionStore[key];
            return Promise.resolve();
          },
        },
        // No managed policy in these tests -- that's covered in managedPolicyMerge.test.ts.
        managed: { get: () => Promise.resolve({}) },
      },
      // Just enough to keep setSettings' internal apply*() calls from
      // throwing -- their actual behavior is covered in their own test
      // files (privacySettings.test.ts, filterGroupState.test.ts,
      // customRules.test.ts).
      privacy: {
        network: { webRTCIPHandlingPolicy: { set: () => Promise.resolve() } },
        websites: { thirdPartyCookiesAllowed: { set: () => Promise.resolve() } },
      },
      declarativeNetRequest: {
        updateEnabledRulesets: () => Promise.resolve(),
        updateDynamicRules: () => Promise.resolve(),
      },
    },
  };
});

// filterGroups.ts fetches rules/rulesets.json directly via the global fetch,
// not through the browser.* mock above -- stub it to an empty catalog so
// setSettings() doesn't attempt a real network request.
vi.stubGlobal("fetch", () => Promise.resolve({ json: () => Promise.resolve([]) }));

const {
  getSettings,
  setSettings,
  isSiteDisabled,
  setSiteDisabled,
  endExpiredPauses,
  fixSite,
  clearSiteFix,
  getOrCreateFingerprintSeed,
  getOrCreateSessionFingerprintSeed,
  scopeFingerprintSeedToSite,
  addCustomBlockedDomain,
  removeCustomBlockedDomain,
  addCustomAllowedDomain,
  removeCustomAllowedDomain,
  pickAllowedSettingsPatch,
  addCustomCosmeticRule,
  removeCustomCosmeticRule,
  addGrayscaleRule,
  removeGrayscaleRule,
  applyFreshInstallDefaults,
  runMigrations,
  versionAtLeast,
} = await import("./settings");
const { PRESETS, STRICT_LISTS } = await import("../shared/filterPresets");

beforeEach(async () => {
  await (browser.storage.local as unknown as { clear(): Promise<void> }).clear();
  await (browser.storage.sync as unknown as { clear(): Promise<void> }).clear();
  await (browser.storage.session as unknown as { clear(): Promise<void> }).clear();
});

describe("getSettings", () => {
  it("returns defaults when nothing is stored", async () => {
    expect(await getSettings()).toEqual({
      disabledSites: [],
      pausedUntil: {},
      siteFixes: {},
      siteAllows: {},
      pauseInfo: {},
      enabled: true,
      webrtcLeakProtection: false,
      blockThirdPartyCookies: false,
      fingerprintResistance: false,
      fingerprintSeed: "",
      fingerprintRotatePerSession: true,
      filterGroups: {},
      customBlockedDomains: [],
      customAllowedDomains: [],
      customCosmeticRules: {},
      customGrayscaleRules: {},
      grayscaleUnblockableAds: true,
      blockTwitchAds: true,
      aggressiveFeedAdRemoval: true,
      cookieBannerAutoReject: true,
      cnameUncloaking: false,
      theme: "system",
      hideSeoSpamResults: false,
      perSiteOverrides: {},
    });
  });

  it("merges stored values over defaults, not replacing wholesale", async () => {
    await setSettings({ enabled: false });
    const settings = await getSettings();
    expect(settings.enabled).toBe(false);
    expect(settings.disabledSites).toEqual([]); // untouched field still defaulted
  });
});

describe("runMigrations", () => {
  it("hands the browser's cookie setting back once, on update", async () => {
    await setSettings({ blockThirdPartyCookies: true });
    await runMigrations();
    expect((await getSettings()).blockThirdPartyCookies).toBe(false);
  });

  it("turns Hide sponsored posts on once, and an owner's later off sticks", async () => {
    await setSettings({ aggressiveFeedAdRemoval: false });
    await runMigrations();
    expect((await getSettings()).aggressiveFeedAdRemoval).toBe(true);
    await setSettings({ aggressiveFeedAdRemoval: false });
    await runMigrations();
    expect((await getSettings()).aggressiveFeedAdRemoval).toBe(false);
  });

  it("runs once: turning the browser-wide block back on afterwards sticks", async () => {
    await runMigrations();
    await setSettings({ blockThirdPartyCookies: true });
    await runMigrations();
    expect((await getSettings()).blockThirdPartyCookies).toBe(true);
  });

  it("turns every list on once, and a list the owner turns off later stays off", async () => {
    await setSettings({ filterGroups: { ...PRESETS.standard.filterGroups } });
    await runMigrations();
    expect((await getSettings()).filterGroups).toEqual(STRICT_LISTS);
    await setSettings({ filterGroups: { ...STRICT_LISTS, annoyances: false } });
    await runMigrations();
    expect((await getSettings()).filterGroups.annoyances).toBe(false);
  });

  it("hands back what the removed features set, then drops their saved values", async () => {
    const make = () => ({ clear: vi.fn(() => Promise.resolve()) });
    const content = { camera: make(), microphone: make(), location: make() };
    (browser as unknown as Record<string, unknown>).contentSettings = content;
    await browser.storage.local.set({
      settings: { enabled: true, permissionGuardCamera: true, permissionGuardLocation: false, syncEnabled: true, leakedPasswordCheck: true },
      syncStatus: { ok: true, when: 1 },
    });
    await (browser.storage.sync as unknown as { set(items: Record<string, unknown>): Promise<void> }).set({ settings: { enabled: true } });
    await runMigrations();
    expect(content.camera.clear).toHaveBeenCalledWith({});
    expect(content.location.clear).not.toHaveBeenCalled();
    expect(await browser.storage.local.get("syncStatus")).toEqual({});
    const { settings } = (await browser.storage.local.get("settings")) as { settings: Record<string, unknown> };
    for (const key of ["permissionGuardCamera", "permissionGuardLocation", "syncEnabled", "leakedPasswordCheck"]) expect(settings).not.toHaveProperty(key);
    expect(settings.enabled).toBe(true);
    expect(await (browser.storage.sync as unknown as { get(key: string): Promise<unknown> }).get("settings")).toEqual({});
    delete (browser as unknown as Record<string, unknown>).contentSettings;
  });

  it("doesn't undo choices made after a fresh install on the first update", async () => {
    await applyFreshInstallDefaults();
    const installed = await getSettings();
    await setSettings({
      aggressiveFeedAdRemoval: false,
      blockThirdPartyCookies: true,
      filterGroups: { ...installed.filterGroups, annoyances: false },
    });
    await runMigrations();
    const settings = await getSettings();
    expect(settings.aggressiveFeedAdRemoval).toBe(false);
    expect(settings.blockThirdPartyCookies).toBe(true);
    expect(settings.filterGroups.annoyances).toBe(false);
  });

  it("records the migrations as done on install even when settings were saved first", async () => {
    await setSettings({ aggressiveFeedAdRemoval: false });
    await applyFreshInstallDefaults();
    await runMigrations();
    expect((await getSettings()).aggressiveFeedAdRemoval).toBe(false);
  });

  it("keeps the choices of a copy installed before installs recorded migrations", async () => {
    // Installed on 0.11.396 (no migration record), owner changed things, then updated.
    await setSettings({ aggressiveFeedAdRemoval: false, blockThirdPartyCookies: true, filterGroups: { ...STRICT_LISTS, annoyances: false } });
    await runMigrations("0.11.396");
    const settings = await getSettings();
    expect(settings.aggressiveFeedAdRemoval).toBe(false);
    expect(settings.blockThirdPartyCookies).toBe(true);
    expect(settings.filterGroups.annoyances).toBe(false);
  });

  it("still runs the migrations newer than the version a never-updated copy came from", async () => {
    await setSettings({ aggressiveFeedAdRemoval: false, blockThirdPartyCookies: true, filterGroups: { ...PRESETS.standard.filterGroups } });
    await runMigrations("0.11.351");
    const settings = await getSettings();
    expect(settings.aggressiveFeedAdRemoval).toBe(false);
    expect(settings.blockThirdPartyCookies).toBe(true);
    expect(settings.filterGroups).toEqual(STRICT_LISTS);
  });

  it("runs everything still owed when a record exists, whatever the old version", async () => {
    await browser.storage.local.set({ migrations: { browserWideCookies: true } });
    await setSettings({ aggressiveFeedAdRemoval: false });
    await runMigrations("0.11.396");
    expect((await getSettings()).aggressiveFeedAdRemoval).toBe(true);
  });

  it("leaves everything else alone", async () => {
    await setSettings({ blockThirdPartyCookies: true, webrtcLeakProtection: true, disabledSites: ["example.com"] });
    await runMigrations();
    const settings = await getSettings();
    expect(settings.webrtcLeakProtection).toBe(true);
    expect(settings.disabledSites).toEqual(["example.com"]);
  });
});

describe("timed pauses", () => {
  it("records when a timed pause ends, and forgets it on resume or a lasting pause", async () => {
    await setSiteDisabled("a.example", true, 5_000);
    expect((await getSettings()).pausedUntil).toEqual({ "a.example": 5_000 });
    await setSiteDisabled("a.example", true);
    expect((await getSettings()).pausedUntil).toEqual({});
    await setSiteDisabled("a.example", true, 5_000);
    await setSiteDisabled("a.example", false);
    expect(await getSettings()).toMatchObject({ disabledSites: [], pausedUntil: {} });
  });

  it("resumes only the pauses that have ended", async () => {
    await setSiteDisabled("soon.example", true, 1_000);
    await setSiteDisabled("later.example", true, 9_000);
    await setSiteDisabled("always.example", true);
    expect(await endExpiredPauses(2_000)).toBe(1);
    expect(await getSettings()).toMatchObject({ disabledSites: ["later.example", "always.example"], pausedUntil: { "later.example": 9_000 } });
    expect(await endExpiredPauses(2_000)).toBe(0);
  });

  it("records where and when a pause started, keeps it when the length changes, and forgets it on resume", async () => {
    const before = Date.now();
    await setSiteDisabled("a.example", true, undefined, "popup");
    const info = (await getSettings()).pauseInfo["a.example"];
    expect(info?.from).toBe("popup");
    expect(info!.at).toBeGreaterThanOrEqual(before);
    await setSiteDisabled("a.example", true, Date.now() + 60_000, "sites");
    expect((await getSettings()).pauseInfo["a.example"]).toEqual(info);
    await setSiteDisabled("a.example", false);
    expect((await getSettings()).pauseInfo).toEqual({});
  });

  it("forgets where a pause came from when it ends by itself", async () => {
    await setSiteDisabled("soon.example", true, 1_000, "exceptions");
    await endExpiredPauses(2_000);
    expect((await getSettings()).pauseInfo).toEqual({});
  });
});

describe("setSiteDisabled", () => {
  it("adds a hostname to disabledSites", async () => {
    await setSiteDisabled("ads.example.com", true);
    expect((await getSettings()).disabledSites).toEqual(["ads.example.com"]);
  });

  it("is idempotent when adding the same hostname twice", async () => {
    await setSiteDisabled("ads.example.com", true);
    await setSiteDisabled("ads.example.com", true);
    expect((await getSettings()).disabledSites).toEqual(["ads.example.com"]);
  });

  it("removes a hostname when disabled is set back to false", async () => {
    await setSiteDisabled("ads.example.com", true);
    await setSiteDisabled("other.example.com", true);
    await setSiteDisabled("ads.example.com", false);
    expect((await getSettings()).disabledSites).toEqual(["other.example.com"]);
  });
});

describe("addCustomBlockedDomain / removeCustomBlockedDomain", () => {
  it("adds a hostname", async () => {
    await addCustomBlockedDomain("ads.example.com");
    expect((await getSettings()).customBlockedDomains).toEqual(["ads.example.com"]);
  });

  it("is idempotent when adding the same hostname twice", async () => {
    await addCustomBlockedDomain("ads.example.com");
    await addCustomBlockedDomain("ads.example.com");
    expect((await getSettings()).customBlockedDomains).toEqual(["ads.example.com"]);
  });

  it("removes only the named hostname, leaving the rest of a concurrently-added list intact", async () => {
    // Simulates the exact bug this pair exists to prevent: a remove for one
    // hostname landing while another hostname is also mid-flight, without
    // either being computed from a stale pre-read snapshot that would
    // silently drop the other's change.
    await Promise.all([addCustomBlockedDomain("a.example.com"), addCustomBlockedDomain("b.example.com")]);
    await removeCustomBlockedDomain("a.example.com");
    expect((await getSettings()).customBlockedDomains).toEqual(["b.example.com"]);
  });

  it("does nothing when removing a hostname that isn't in the list", async () => {
    await addCustomBlockedDomain("a.example.com");
    await removeCustomBlockedDomain("never-added.example.com");
    expect((await getSettings()).customBlockedDomains).toEqual(["a.example.com"]);
  });
});

describe("addCustomAllowedDomain / removeCustomAllowedDomain", () => {
  it("is independent of the blocked-domains list", async () => {
    await addCustomBlockedDomain("blocked.example.com");
    await addCustomAllowedDomain("allowed.example.com");
    const settings = await getSettings();
    expect(settings.customBlockedDomains).toEqual(["blocked.example.com"]);
    expect(settings.customAllowedDomains).toEqual(["allowed.example.com"]);
  });

  it("removes a hostname", async () => {
    await addCustomAllowedDomain("allowed.example.com");
    await removeCustomAllowedDomain("allowed.example.com");
    expect((await getSettings()).customAllowedDomains).toEqual([]);
  });
});

describe("pickAllowedSettingsPatch", () => {
  it("passes through fields on the allowlist", () => {
    expect(pickAllowedSettingsPatch({ enabled: false, hideSeoSpamResults: true })).toEqual({
      enabled: false,
      hideSeoSpamResults: true,
    });
  });

  it("drops fields not on the allowlist, e.g. fingerprintSeed", () => {
    expect(pickAllowedSettingsPatch({ enabled: true, fingerprintSeed: "attacker-chosen" })).toEqual({
      enabled: true,
    });
  });

  it("drops disabledSites and the custom selector-map fields, which have their own dedicated messages", () => {
    expect(
      pickAllowedSettingsPatch({
        disabledSites: ["evil.example.com"],
        customCosmeticRules: { "evil.example.com": [".everything"] },
      })
    ).toEqual({});
  });

  it("rejects a patch with a wrong-typed value instead of saving it", () => {
    expect(pickAllowedSettingsPatch({ enabled: "yes" })).toEqual({});
    expect(pickAllowedSettingsPatch({ enabled: false, filterGroups: "all" })).toEqual({});
    expect(pickAllowedSettingsPatch({ filterGroups: { ads: "on" } })).toEqual({});
  });

  it("keeps a well-typed record field", () => {
    expect(pickAllowedSettingsPatch({ filterGroups: { ads: true, annoyances: false } })).toEqual({
      filterGroups: { ads: true, annoyances: false },
    });
  });

  it("returns an empty object for non-object input", () => {
    expect(pickAllowedSettingsPatch(null)).toEqual({});
    expect(pickAllowedSettingsPatch("not an object")).toEqual({});
    expect(pickAllowedSettingsPatch(undefined)).toEqual({});
  });
});

describe("getOrCreateFingerprintSeed", () => {
  it("generates and persists a seed the first time it's called", async () => {
    expect((await getSettings()).fingerprintSeed).toBe("");
    const seed = await getOrCreateFingerprintSeed();
    expect(seed).not.toBe("");
    expect((await getSettings()).fingerprintSeed).toBe(seed);
  });

  it("reuses the same seed on subsequent calls instead of regenerating it", async () => {
    const first = await getOrCreateFingerprintSeed();
    const second = await getOrCreateFingerprintSeed();
    expect(second).toBe(first);
  });
});

describe("getOrCreateSessionFingerprintSeed", () => {
  it("generates and persists a seed in storage.session the first time it's called", async () => {
    const seed = await getOrCreateSessionFingerprintSeed();
    expect(seed).not.toBe("");
    const stored = await browser.storage.session.get("sessionFingerprintSeed");
    expect(stored.sessionFingerprintSeed).toBe(seed);
  });

  it("reuses the same seed on subsequent calls instead of regenerating it", async () => {
    const first = await getOrCreateSessionFingerprintSeed();
    const second = await getOrCreateSessionFingerprintSeed();
    expect(second).toBe(first);
  });

  it("gives two concurrent first-callers the same seed instead of a different UUID each", async () => {
    // Simulates two tabs each requesting the seed near-simultaneously right
    // after a browser restart, before either write has landed.
    const [first, second] = await Promise.all([getOrCreateSessionFingerprintSeed(), getOrCreateSessionFingerprintSeed()]);
    expect(second).toBe(first);
    const stored = await browser.storage.session.get("sessionFingerprintSeed");
    expect(stored.sessionFingerprintSeed).toBe(first);
  });

  it("is independent of the permanent (storage.local) fingerprint seed", async () => {
    const permanent = await getOrCreateFingerprintSeed();
    const session = await getOrCreateSessionFingerprintSeed();
    expect(session).not.toBe(permanent);
  });
});

describe("scopeFingerprintSeedToSite", () => {
  it("never contains the base seed, so a page that reads it learns nothing about other sites", async () => {
    const scoped = await scopeFingerprintSeedToSite("base-seed-uuid", "site-a.com");
    expect(scoped).not.toContain("base-seed-uuid");
    expect(scoped).not.toContain("site-a.com");
    expect(scoped).toMatch(/^[0-9a-f]{64}$/);
  });

  it("gives two different sites a different scoped seed from the same base seed", async () => {
    const a = await scopeFingerprintSeedToSite("base-seed", "site-a.com");
    const b = await scopeFingerprintSeedToSite("base-seed", "site-b.com");
    expect(a).not.toBe(b);
  });

  it("gives the same site the same scoped seed every time (stable within its scope)", async () => {
    const first = await scopeFingerprintSeedToSite("base-seed", "site-a.com");
    const second = await scopeFingerprintSeedToSite("base-seed", "site-a.com");
    expect(first).toBe(second);
  });

  it("gives two different subdomains of the same site different scoped seeds", async () => {
    const a = await scopeFingerprintSeedToSite("base-seed", "a.example.com");
    const b = await scopeFingerprintSeedToSite("base-seed", "b.example.com");
    expect(a).not.toBe(b);
  });

  it("changes the scoped seed if the base seed itself changes (e.g. a session rotation)", async () => {
    const before = await scopeFingerprintSeedToSite("session-seed-1", "site-a.com");
    const after = await scopeFingerprintSeedToSite("session-seed-2", "site-a.com");
    expect(before).not.toBe(after);
  });
});

describe("addCustomCosmeticRule / removeCustomCosmeticRule", () => {
  it("adds a selector under its hostname", async () => {
    await addCustomCosmeticRule("example.com", ".ad-slot");
    expect((await getSettings()).customCosmeticRules).toEqual({ "example.com": [".ad-slot"] });
  });

  it("is idempotent for the same hostname/selector pair", async () => {
    await addCustomCosmeticRule("example.com", ".ad-slot");
    await addCustomCosmeticRule("example.com", ".ad-slot");
    expect((await getSettings()).customCosmeticRules).toEqual({ "example.com": [".ad-slot"] });
  });

  it("drops the hostname entirely once its last selector is removed", async () => {
    await addCustomCosmeticRule("example.com", ".ad-slot");
    await removeCustomCosmeticRule("example.com", ".ad-slot");
    expect((await getSettings()).customCosmeticRules).toEqual({});
  });

  it("doesn't touch customGrayscaleRules", async () => {
    await addCustomCosmeticRule("example.com", ".ad-slot");
    expect((await getSettings()).customGrayscaleRules).toEqual({});
  });

  // Regression: customCosmeticRules/customGrayscaleRules are plain objects
  // read back from storage, so `current[field][hostname] ?? []` used to
  // resolve a hostname of "constructor" (a plausible bare LAN/intranet
  // hostname -- reachable via the element picker's `location.hostname`)
  // through the prototype chain to the Object constructor function itself
  // (truthy, so `??` never fell back to []) -- .includes()/.filter() on that
  // threw, silently losing the rule (the element picker's own sendMessage
  // is wrapped in .catch(() => {})) with no error anywhere.
  it("does not throw for a bare 'constructor' hostname and saves the rule normally", async () => {
    await expect(addCustomCosmeticRule("constructor", ".ad-slot")).resolves.not.toThrow();
    expect((await getSettings()).customCosmeticRules).toEqual({ constructor: [".ad-slot"] });
  });

  it("does not throw removing a selector under a 'constructor' hostname", async () => {
    await addCustomCosmeticRule("constructor", ".ad-slot");
    await expect(removeCustomCosmeticRule("constructor", ".ad-slot")).resolves.not.toThrow();
    expect((await getSettings()).customCosmeticRules).toEqual({});
  });
});

describe("addGrayscaleRule / removeGrayscaleRule", () => {
  it("adds a selector under its hostname, independent of the hide list", async () => {
    await addGrayscaleRule("youtube.com", "#movie_player");
    const settings = await getSettings();
    expect(settings.customGrayscaleRules).toEqual({ "youtube.com": ["#movie_player"] });
    expect(settings.customCosmeticRules).toEqual({});
  });

  it("removes just the given selector, keeping siblings under the same hostname", async () => {
    await addGrayscaleRule("youtube.com", "#movie_player");
    await addGrayscaleRule("youtube.com", ".ad-banner");
    await removeGrayscaleRule("youtube.com", "#movie_player");
    expect((await getSettings()).customGrayscaleRules).toEqual({ "youtube.com": [".ad-banner"] });
  });
});

describe("isSiteDisabled", () => {
  it("is false for a site not in the paused list, with protection enabled", async () => {
    expect(await isSiteDisabled("example.com")).toBe(false);
  });

  it("is true for a site explicitly paused", async () => {
    await setSiteDisabled("example.com", true);
    expect(await isSiteDisabled("example.com")).toBe(true);
  });

  it("is true for a subdomain of a paused site", async () => {
    await setSiteDisabled("example.com", true);
    expect(await isSiteDisabled("shop.example.com")).toBe(true);
  });

  it("is false for a parent domain of a paused site", async () => {
    await setSiteDisabled("shop.example.com", true);
    expect(await isSiteDisabled("example.com")).toBe(false);
  });

  it("is true everywhere once the master switch is off, even for untouched sites", async () => {
    await setSettings({ enabled: false });
    expect(await isSiteDisabled("never-paused.example.com")).toBe(true);
  });
});

describe("applyFreshInstallDefaults", () => {
  it("turns every list on when local is genuinely empty", async () => {
    await applyFreshInstallDefaults();
    expect((await getSettings()).filterGroups).toEqual(STRICT_LISTS);
    expect(STRICT_LISTS["ad-pages"]).toBe(true);
  });

  it("does nothing when local settings already exist ", async () => {
    await setSettings({ disabledSites: ["already-here.example.com"] });
    await applyFreshInstallDefaults();
    const settings = await getSettings();
    expect(settings.filterGroups).toEqual({});
    expect(settings.disabledSites).toEqual(["already-here.example.com"]);
  });

  // Regression: seedFromSyncIfEmpty/applyFreshInstallDefaults each used to
  // read-then-write storage.local directly, outside mutateSettings' single-
  // file queue -- a real user toggle fired in the first few seconds after
  // install (mutateSettings, reading local as empty) could lose to
  // applyFreshInstallDefaults (also reading local as empty, since both ran
  // concurrently before either had written) overwriting the whole stored
  // blob moments later, silently discarding the user's change with no
  // conflict signal. Both now funnel through the same queue as
  // mutateSettings, so they serialize instead of racing.
  it("does not let a concurrent user setting get clobbered by applyFreshInstallDefaults's own empty-check race", async () => {
    const [setResult] = await Promise.all([
      setSettings({ disabledSites: ["user-toggled-this.example.com"] }),
      applyFreshInstallDefaults(),
    ]);
    expect(setResult.disabledSites).toEqual(["user-toggled-this.example.com"]);
    const settings = await getSettings();
    // Whichever of the two actually ran last (queue order isn't the test's
    // concern here), the user's disabledSites change must never be silently
    // wiped back to [] by the other one's raw overwrite.
    expect(settings.disabledSites).toEqual(["user-toggled-this.example.com"]);
  });
});

describe("fixSite", () => {
  it("goes one step further each time, then pauses, and undo clears it", async () => {
    expect(await fixSite("shop.example")).toBe(1);
    expect(await fixSite("shop.example")).toBe(2);
    expect(await fixSite("shop.example")).toBe(3);
    expect((await getSettings()).disabledSites).toEqual([]);
    expect(await fixSite("shop.example")).toBe(4);
    expect(await getSettings()).toMatchObject({ disabledSites: ["shop.example"], siteFixes: { "shop.example": 3 } });
    await clearSiteFix("www.shop.example");
    expect((await getSettings()).siteFixes).toEqual({});
  });

  it("starts from a parent domain's step", async () => {
    await fixSite("example.com");
    expect(await fixSite("www.example.com")).toBe(2);
  });
});

describe("sanitizeStoredSettings", () => {
  it("puts fields of the wrong kind back to defaults and drops malformed sites", async () => {
    const { sanitizeStoredSettings } = await import("./settings");
    const out = sanitizeStoredSettings({ disabledSites: ["en.wikipedia.org", "settings", ".com", "%2A.google.com", 7], enabled: "yes", filterGroups: [1], theme: "dark", futureField: 1 });
    expect(out.disabledSites).toEqual(["en.wikipedia.org"]);
    expect(out.enabled).toBe(true);
    expect(out.filterGroups).toEqual({});
    expect(out.theme).toBe("dark");
    expect((out as unknown as { futureField: number }).futureField).toBe(1);
    expect(sanitizeStoredSettings("garbage").disabledSites).toEqual([]);
    expect(sanitizeStoredSettings(null).enabled).toBe(true);
  });
});

describe("versionAtLeast", () => {
  it("compares dotted versions part by part", () => {
    expect(versionAtLeast("0.11.396", "0.11.386")).toBe(true);
    expect(versionAtLeast("0.11.386", "0.11.386")).toBe(true);
    expect(versionAtLeast("0.11.99", "0.11.277")).toBe(false);
    expect(versionAtLeast("0.12.0", "0.11.386")).toBe(true);
    expect(versionAtLeast("0.11", "0.11.0")).toBe(true);
  });
});
