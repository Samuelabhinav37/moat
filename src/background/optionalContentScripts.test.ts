import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, type Settings } from "../types";

const scripting = vi.hoisted(() => ({
  getRegisteredContentScripts: vi.fn(),
  registerContentScripts: vi.fn(),
  unregisterContentScripts: vi.fn(),
}));

vi.mock("webextension-polyfill", () => ({ default: { scripting } }));

import { OPTIONAL_SCRIPTS, pausedSitePatterns, planReconcile, reconcileOptionalContentScripts } from "./optionalContentScripts";
import { LOOPBACK_MATCH_PATTERNS } from "../shared/loopback";
import { CHALLENGE_FRAME_MATCHES } from "../shared/challengeFrames";

// YouTube's script is left off here so each test names only the scripts it is about.
const settings = (patch: Partial<Settings>): Settings => ({ ...DEFAULT_SETTINGS, grayscaleUnblockableAds: false, ...patch });
const CONSENT = "moat-consent-rejector";
const LEAKED = "moat-leaked-password-check";
const ADMIRAL = "moat-admiral-guard";
const EARLY = "moat-early-cosmetics";
// With no pop-up site list (no fetch in tests) only the frame copy registers.
const GUARD = "moat-main-world-frame-guard";
// Paused-site patterns always include this computer's own addresses.
const withLoopback = (patterns: string[]): string[] => [...patterns, ...LOOPBACK_MATCH_PATTERNS].sort();
// The Admiral guard and the early stylesheet are registered whenever Moat is
// on, with no sites paused.
const ADMIRAL_NONE_PAUSED = { id: ADMIRAL, excludeMatches: withLoopback([]) };
const EARLY_NONE_PAUSED = { id: EARLY, excludeMatches: withLoopback([]) };
// The cookie-banner rejector leaves paused sites out too (0.11.283).
const CONSENT_NONE_PAUSED = { id: CONSENT, excludeMatches: withLoopback([]) };
// The pop-up guard also stays out of bot-check frames (0.11.303).
const guardExcludes = (patterns: string[]): string[] => [...withLoopback(patterns), ...CHALLENGE_FRAME_MATCHES].sort();
const GUARD_NONE_PAUSED = { id: GUARD, excludeMatches: guardExcludes([]) };

beforeEach(() => {
  vi.clearAllMocks();
  scripting.getRegisteredContentScripts.mockResolvedValue([]);
  scripting.registerContentScripts.mockResolvedValue(undefined);
  scripting.unregisterContentScripts.mockResolvedValue(undefined);
});

describe("planReconcile", () => {
  it("registers a script whose setting is on and which isn't registered yet", () => {
    const { register, unregisterIds } = planReconcile(settings({ cookieBannerAutoReject: true }), [GUARD_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]);
    expect(register.map((s) => s.id)).toEqual([CONSENT]);
    expect(unregisterIds).toEqual([]);
  });

  it("unregisters a script whose setting went off", () => {
    const { register, unregisterIds } = planReconcile(settings({ cookieBannerAutoReject: false }), [CONSENT, GUARD_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]);
    expect(register).toEqual([]);
    expect(unregisterIds).toEqual([CONSENT]);
  });

  it("is a no-op when registration already matches the settings", () => {
    const on = settings({ cookieBannerAutoReject: true, leakedPasswordCheck: true });
    const { register, unregisterIds } = planReconcile(on, [CONSENT_NONE_PAUSED, LEAKED, GUARD_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]);
    expect(register).toEqual([]);
    expect(unregisterIds).toEqual([]);
  });

  it("handles the two scripts independently", () => {
    const { register, unregisterIds } = planReconcile(
      settings({ cookieBannerAutoReject: true, leakedPasswordCheck: false }),
      [LEAKED, GUARD_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]
    );
    expect(register.map((s) => s.id)).toEqual([CONSENT]);
    expect(unregisterIds).toEqual([LEAKED]);
  });

  it("defaults register the cookie-banner rejector, the early stylesheet, the pop-up guard, the Admiral guard and YouTube ads", () => {
    const { register, unregisterIds } = planReconcile(DEFAULT_SETTINGS, []);
    expect(register.map((s) => s.id)).toEqual([CONSENT, EARLY, GUARD, ADMIRAL, "moat-youtube-ads"]);
    expect(unregisterIds).toEqual([]);
  });

  it("re-registers the paused-site-aware ones when the paused sites change, and not otherwise", () => {
    const paused = settings({ disabledSites: ["weather.com"] });
    expect(planReconcile(paused, [CONSENT_NONE_PAUSED, GUARD_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED])).toEqual({
      register: [expect.objectContaining({ id: CONSENT }), expect.objectContaining({ id: EARLY }), expect.objectContaining({ id: GUARD }), expect.objectContaining({ id: ADMIRAL })],
      unregisterIds: [CONSENT, EARLY, GUARD, ADMIRAL],
    });
    const excluded = withLoopback(["*://*.weather.com/*"]);
    expect(planReconcile(paused, [{ id: CONSENT, excludeMatches: excluded }, { id: GUARD, excludeMatches: guardExcludes(["*://*.weather.com/*"]) }, { id: ADMIRAL, excludeMatches: excluded }, { id: EARLY, excludeMatches: excluded }])).toEqual({
      register: [],
      unregisterIds: [],
    });
  });

  it("drops both guards and the early stylesheet while Moat is off everywhere", () => {
    expect(planReconcile(settings({ enabled: false }), [CONSENT_NONE_PAUSED, GUARD_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]).unregisterIds).toEqual([EARLY, GUARD, ADMIRAL]);
  });
});

describe("the early stylesheet for selectors some sites except", () => {
  const EXCEPTED = "moat-early-cosmetics-excepted";
  const data = { earlyExceptionDomains: ["shop.example", "ebay.*", "news.example"], trackerCookieHosts: null, trackerCookieKeep: [], popupSites: null };

  it("registers it leaving out the excepting sites and the paused ones", () => {
    const { register } = planReconcile(settings({ disabledSites: ["weather.com"] }), [], data);
    const script = register.find((s) => s.id === EXCEPTED)!;
    expect(script.excludeMatches!(settings({ disabledSites: ["weather.com"] }), data)).toEqual(
      withLoopback(["*://*.news.example/*", "*://*.shop.example/*", "*://*.weather.com/*"])
    );
  });

  it("never registers it, and drops it, when the list of sites couldn't be read", () => {
    expect(planReconcile(DEFAULT_SETTINGS, [], { earlyExceptionDomains: null, trackerCookieHosts: null, trackerCookieKeep: [], popupSites: null }).register.map((s) => s.id)).not.toContain(EXCEPTED);
    expect(planReconcile(DEFAULT_SETTINGS, [{ id: EXCEPTED }], { earlyExceptionDomains: null, trackerCookieHosts: null, trackerCookieKeep: [], popupSites: null }).unregisterIds).toContain(EXCEPTED);
  });
});

describe("pausedSitePatterns", () => {
  it("covers each paused site and its subdomains, skipping anything that isn't a host", () => {
    expect(pausedSitePatterns(settings({ disabledSites: ["weather.com", "10.0.0.1", "bad host/", "Shop.Example.org"] }))).toEqual(
      withLoopback(["*://*.shop.example.org/*", "*://*.weather.com/*", "*://10.0.0.1/*"])
    );
  });

  it("always leaves out localhost and 127.0.0.1, even with nothing paused", () => {
    expect(pausedSitePatterns(DEFAULT_SETTINGS)).toEqual(
      expect.arrayContaining(["*://localhost/*", "*://*.localhost/*", "*://127.0.0.1/*", "*://[::1]/*"])
    );
  });
});

describe("reconcileOptionalContentScripts", () => {
  it("registers the enabled script with the expected shape", async () => {
    await reconcileOptionalContentScripts(settings({ cookieBannerAutoReject: false, leakedPasswordCheck: true }));
    expect(scripting.registerContentScripts).toHaveBeenCalledWith([
      expect.objectContaining({
        id: LEAKED,
        js: ["leaked-password-check.js"],
        matches: ["<all_urls>"],
        runAt: "document_idle",
        persistAcrossSessions: true,
      }),
    ]);
    // Each script in its own call, so one rejected can't sink the rest.
    expect(scripting.registerContentScripts).toHaveBeenCalledWith([
      {
        id: ADMIRAL,
        js: ["admiral-guard.js"],
        matches: ["<all_urls>"],
        runAt: "document_start",
        world: "MAIN",
        allFrames: false,
        persistAcrossSessions: true,
        excludeMatches: withLoopback([]),
      },
    ]);
    expect(scripting.registerContentScripts).toHaveBeenCalledWith([
      {
        id: EARLY,
        css: ["early-cosmetics.css"],
        matches: ["<all_urls>"],
        runAt: "document_start",
        allFrames: false,
        persistAcrossSessions: true,
        excludeMatches: withLoopback([]),
      },
    ]);
    expect(scripting.unregisterContentScripts).not.toHaveBeenCalled();
  });

  it("unregisters a stale script and registers a newly-wanted one in the same pass", async () => {
    scripting.getRegisteredContentScripts.mockResolvedValue([{ id: CONSENT }]);
    await reconcileOptionalContentScripts(settings({ cookieBannerAutoReject: false, leakedPasswordCheck: true }));
    expect(scripting.unregisterContentScripts).toHaveBeenCalledWith({ ids: [CONSENT] });
    expect(scripting.registerContentScripts).toHaveBeenCalledWith([expect.objectContaining({ id: LEAKED })]);
  });

  it("does nothing when the registration already matches", async () => {
    scripting.getRegisteredContentScripts.mockResolvedValue([CONSENT_NONE_PAUSED, GUARD_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]);
    await reconcileOptionalContentScripts(settings({ cookieBannerAutoReject: true }));
    expect(scripting.registerContentScripts).not.toHaveBeenCalled();
    expect(scripting.unregisterContentScripts).not.toHaveBeenCalled();
  });

  it("leaves paused sites out of the Admiral guard", async () => {
    scripting.getRegisteredContentScripts.mockResolvedValue([CONSENT_NONE_PAUSED, GUARD_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]);
    await reconcileOptionalContentScripts(settings({ disabledSites: ["weather.com"] }));
    expect(scripting.unregisterContentScripts).toHaveBeenCalledWith({ ids: [CONSENT, EARLY, GUARD, ADMIRAL] });
    expect(scripting.registerContentScripts).toHaveBeenCalledWith([
      expect.objectContaining({ id: CONSENT, excludeMatches: withLoopback(["*://*.weather.com/*"]) }),
    ]);
    expect(scripting.registerContentScripts).toHaveBeenCalledWith([
      expect.objectContaining({ id: ADMIRAL, excludeMatches: withLoopback(["*://*.weather.com/*"]) }),
    ]);
  });

  it("registers the pop-up guard in every frame, blank ones too, outside paused sites and bot-check frames", async () => {
    await reconcileOptionalContentScripts(settings({ disabledSites: ["weather.com"] }));
    expect(scripting.registerContentScripts).toHaveBeenCalledWith([
      {
        id: GUARD,
        js: ["main-world-frame-guard.js"],
        matches: ["<all_urls>"],
        runAt: "document_start",
        world: "MAIN",
        allFrames: true,
        matchOriginAsFallback: true,
        persistAcrossSessions: true,
        excludeMatches: guardExcludes(["*://*.weather.com/*"]),
      },
    ]);
    expect(guardExcludes([])).toContain("*://challenges.cloudflare.com/*");
  });

  it("swallows a scripting-API failure without throwing", async () => {
    scripting.getRegisteredContentScripts.mockRejectedValue(new Error("no scripting API"));
    await expect(reconcileOptionalContentScripts(settings({ leakedPasswordCheck: true }))).resolves.toBeUndefined();
    expect(scripting.registerContentScripts).not.toHaveBeenCalled();
  });

  it("only queries for its own script ids", async () => {
    await reconcileOptionalContentScripts(DEFAULT_SETTINGS);
    expect(scripting.getRegisteredContentScripts).toHaveBeenCalledWith({
      ids: OPTIONAL_SCRIPTS.map((s) => s.id),
    });
  });
});

describe("cookie-clobber registration", () => {
  const CLOBBER = "moat-cookie-clobber";
  const data = { earlyExceptionDomains: null, trackerCookieHosts: ["youtube.com", "cdn.example.net"], trackerCookieKeep: ["accounts.youtube.com"], popupSites: null };
  const clobber = OPTIONAL_SCRIPTS.find((s) => s.id === CLOBBER)!;

  it("runs in every frame of the stripped trackers, before their scripts, in the page's world", () => {
    expect(clobber).toMatchObject({ allFrames: true, runAt: "document_start", world: "MAIN" });
    expect(typeof clobber.matches === "function" && clobber.matches(data)).toEqual(["*://*.cdn.example.net/*", "*://*.youtube.com/*"]);
    expect(clobber.excludeMatches?.(DEFAULT_SETTINGS, data)).toEqual(["*://accounts.youtube.com/*"]);
  });

  it("follows Moat's switch and the tracker-cookies list", () => {
    expect(clobber.wants(settings({}), data)).toBe(true);
    expect(clobber.wants(settings({ enabled: false }), data)).toBe(false);
    expect(clobber.wants(settings({ filterGroups: { ...DEFAULT_SETTINGS.filterGroups, "tracker-cookies": false } }), data)).toBe(false);
  });

  it("isn't registered without its host list", () => {
    expect(clobber.wants(settings({}), { ...data, trackerCookieHosts: null })).toBe(false);
  });
});

describe("pop-up guard registration", () => {
  const FULL = OPTIONAL_SCRIPTS.find((s) => s.id === "moat-main-world-guard")!;
  const FRAME = OPTIONAL_SCRIPTS.find((s) => s.id === "moat-main-world-frame-guard")!;
  const data = { earlyExceptionDomains: null, trackerCookieHosts: null, trackerCookieKeep: [], popupSites: ["putlocker.to", "not a host"] };

  it("runs the full guard only on the listed sites, the frame copy everywhere else", () => {
    expect(typeof FULL.matches === "function" && FULL.matches(data)).toEqual(["*://*.putlocker.to/*"]);
    expect(FRAME.matches).toEqual(["<all_urls>"]);
    expect(FRAME.excludeMatches?.(DEFAULT_SETTINGS, data)).toContain("*://*.putlocker.to/*");
    expect(FULL.excludeMatches?.(DEFAULT_SETTINGS, data)).not.toContain("*://*.putlocker.to/*");
  });

  it("skips the full guard without its list, and both when Moat is off", () => {
    expect(FULL.wants(DEFAULT_SETTINGS, data)).toBe(true);
    expect(FULL.wants(DEFAULT_SETTINGS, { ...data, popupSites: null })).toBe(false);
    expect(FRAME.wants(DEFAULT_SETTINGS, data)).toBe(true);
    expect(FRAME.wants(settings({ enabled: false }), data)).toBe(false);
  });

  it("re-registers when the registered sites differ from the list", () => {
    const current = { id: FULL.id, matches: ["*://*.old.example/*"], excludeMatches: FULL.excludeMatches!(DEFAULT_SETTINGS, data) };
    expect(planReconcile(DEFAULT_SETTINGS, [current], data).unregisterIds).toContain(FULL.id);
    const fresh = { ...current, matches: ["*://*.putlocker.to/*"] };
    expect(planReconcile(DEFAULT_SETTINGS, [fresh], data).unregisterIds).not.toContain(FULL.id);
  });
});
