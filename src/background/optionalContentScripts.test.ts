import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, type Settings } from "../types";

const scripting = vi.hoisted(() => ({
  getRegisteredContentScripts: vi.fn(),
  registerContentScripts: vi.fn(),
  unregisterContentScripts: vi.fn(),
}));

const session = vi.hoisted(() => {
  let store: Record<string, unknown> = {};
  return {
    get: vi.fn(async (key: string) => (key in store ? { [key]: store[key] } : {})),
    set: vi.fn(async (items: Record<string, unknown>) => void Object.assign(store, items)),
    clear: () => void (store = {}),
  };
});

vi.mock("webextension-polyfill", () => ({
  default: { scripting, storage: { session }, runtime: { getManifest: () => ({ version: "1.0.0" }) } },
}));

import { OPTIONAL_SCRIPTS, SCRIPTLET_BUCKETS, pausedSitePatterns, planReconcile, reconcileOptionalContentScripts } from "./optionalContentScripts";
import { LOOPBACK_MATCH_PATTERNS } from "../shared/loopback";
import { CHALLENGE_FRAME_MATCHES } from "../shared/challengeFrames";

// The YouTube and Twitch scripts are left off here so each test names only the scripts it is about.
const settings = (patch: Partial<Settings>): Settings => ({ ...DEFAULT_SETTINGS, grayscaleUnblockableAds: false, blockTwitchAds: false, ...patch });
const CONSENT = "moat-consent-rejector";
const LEAKED = "moat-leaked-password-check";
const YOUTUBE = "moat-youtube-ads";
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
const YOUTUBE_NONE_PAUSED = { id: YOUTUBE, excludeMatches: withLoopback([]) };
// The cookie-banner rejector leaves paused sites out too (0.11.283).
const CONSENT_NONE_PAUSED = { id: CONSENT, excludeMatches: withLoopback([]) };
// The pop-up guard also stays out of bot-check frames (0.11.303).
const guardExcludes = (patterns: string[]): string[] => [...withLoopback(patterns), ...CHALLENGE_FRAME_MATCHES].sort();
const GUARD_NONE_PAUSED = { id: GUARD, excludeMatches: guardExcludes([]) };
const SIGNIN = "moat-sign-in-check";
const SIGNIN_NONE_PAUSED = { id: SIGNIN, excludeMatches: withLoopback([]) };
const PASSWORD = "moat-password-guard";
const PASSWORD_NONE_PAUSED = { id: PASSWORD, excludeMatches: withLoopback([]) };
const PASTE = "moat-paste-guard";
const PASTE_NONE_PAUSED = { id: PASTE, excludeMatches: withLoopback([]) };

beforeEach(() => {
  vi.clearAllMocks();
  session.clear();
  scripting.getRegisteredContentScripts.mockResolvedValue([]);
  scripting.registerContentScripts.mockResolvedValue(undefined);
  scripting.unregisterContentScripts.mockResolvedValue(undefined);
});

describe("planReconcile", () => {
  it("registers a script whose setting is on and which isn't registered yet", () => {
    const { register, unregisterIds } = planReconcile(settings({ cookieBannerAutoReject: true }), [GUARD_NONE_PAUSED, SIGNIN_NONE_PAUSED, PASSWORD_NONE_PAUSED, PASTE_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]);
    expect(register.map((s) => s.id)).toEqual([CONSENT]);
    expect(unregisterIds).toEqual([]);
  });

  it("unregisters a script a past version registered whose file is gone", () => {
    const { unregisterIds } = planReconcile(settings({}), [LEAKED, GUARD_NONE_PAUSED, SIGNIN_NONE_PAUSED, PASSWORD_NONE_PAUSED, PASTE_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]);
    expect(unregisterIds).toEqual([LEAKED]);
  });

  it("unregisters a script whose setting went off", () => {
    const { register, unregisterIds } = planReconcile(settings({ cookieBannerAutoReject: false }), [CONSENT, GUARD_NONE_PAUSED, SIGNIN_NONE_PAUSED, PASSWORD_NONE_PAUSED, PASTE_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]);
    expect(register).toEqual([]);
    expect(unregisterIds).toEqual([CONSENT]);
  });

  it("is a no-op when registration already matches the settings", () => {
    const on = settings({ cookieBannerAutoReject: true, grayscaleUnblockableAds: true });
    const { register, unregisterIds } = planReconcile(on, [CONSENT_NONE_PAUSED, YOUTUBE_NONE_PAUSED, GUARD_NONE_PAUSED, SIGNIN_NONE_PAUSED, PASSWORD_NONE_PAUSED, PASTE_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]);
    expect(register).toEqual([]);
    expect(unregisterIds).toEqual([]);
  });

  it("handles the two scripts independently", () => {
    const { register, unregisterIds } = planReconcile(
      settings({ cookieBannerAutoReject: true, grayscaleUnblockableAds: false }),
      [YOUTUBE_NONE_PAUSED, GUARD_NONE_PAUSED, SIGNIN_NONE_PAUSED, PASSWORD_NONE_PAUSED, PASTE_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]
    );
    expect(register.map((s) => s.id)).toEqual([CONSENT]);
    expect(unregisterIds).toEqual([YOUTUBE]);
  });

  it("defaults register the cookie-banner rejector, the early stylesheet, the sign-in check, the paste guard, the pop-up guard, the Admiral guard, YouTube ads and Twitch ads", () => {
    const { register, unregisterIds } = planReconcile(DEFAULT_SETTINGS, []);
    expect(register.map((s) => s.id)).toEqual([CONSENT, EARLY, SIGNIN, PASSWORD, PASTE, GUARD, ADMIRAL, "moat-youtube-ads", "moat-twitch-ads"]);
    expect(unregisterIds).toEqual([]);
  });

  it("re-registers the paused-site-aware ones when the paused sites change, and not otherwise", () => {
    const paused = settings({ disabledSites: ["weather.com"] });
    expect(planReconcile(paused, [CONSENT_NONE_PAUSED, GUARD_NONE_PAUSED, SIGNIN_NONE_PAUSED, PASSWORD_NONE_PAUSED, PASTE_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED])).toEqual({
      register: [expect.objectContaining({ id: CONSENT }), expect.objectContaining({ id: EARLY }), expect.objectContaining({ id: SIGNIN }), expect.objectContaining({ id: PASSWORD }), expect.objectContaining({ id: PASTE }), expect.objectContaining({ id: GUARD }), expect.objectContaining({ id: ADMIRAL })],
      unregisterIds: [CONSENT, EARLY, SIGNIN, PASSWORD, PASTE, GUARD, ADMIRAL],
    });
    const excluded = withLoopback(["*://*.weather.com/*"]);
    expect(planReconcile(paused, [{ id: CONSENT, excludeMatches: excluded }, { id: GUARD, excludeMatches: guardExcludes(["*://*.weather.com/*"]) }, { id: SIGNIN, excludeMatches: excluded }, { id: PASSWORD, excludeMatches: excluded }, { id: PASTE, excludeMatches: excluded }, { id: ADMIRAL, excludeMatches: excluded }, { id: EARLY, excludeMatches: excluded }])).toEqual({
      register: [],
      unregisterIds: [],
    });
  });

  it("drops both guards and the early stylesheet while Moat is off everywhere", () => {
    expect(planReconcile(settings({ enabled: false }), [CONSENT_NONE_PAUSED, GUARD_NONE_PAUSED, SIGNIN_NONE_PAUSED, PASSWORD_NONE_PAUSED, PASTE_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]).unregisterIds).toEqual([EARLY, SIGNIN, PASSWORD, PASTE, GUARD, ADMIRAL]);
  });
});

describe("the early stylesheet for selectors some sites except", () => {
  const EXCEPTED = "moat-early-cosmetics-excepted";
  const data = { earlyExceptionDomains: ["shop.example", "ebay.*", "news.example"], trackerCookieHosts: null, trackerCookieKeep: [], popupSites: null, scriptletPatterns: null };

  it("registers it leaving out the excepting sites and the paused ones", () => {
    const { register } = planReconcile(settings({ disabledSites: ["weather.com"] }), [], data);
    const script = register.find((s) => s.id === EXCEPTED)!;
    expect(script.excludeMatches!(settings({ disabledSites: ["weather.com"] }), data)).toEqual(
      withLoopback(["*://*.news.example/*", "*://*.shop.example/*", "*://*.weather.com/*"])
    );
  });

  it("never registers it, and drops it, when the list of sites couldn't be read", () => {
    expect(planReconcile(DEFAULT_SETTINGS, [], { earlyExceptionDomains: null, trackerCookieHosts: null, trackerCookieKeep: [], popupSites: null, scriptletPatterns: null }).register.map((s) => s.id)).not.toContain(EXCEPTED);
    expect(planReconcile(DEFAULT_SETTINGS, [{ id: EXCEPTED }], { earlyExceptionDomains: null, trackerCookieHosts: null, trackerCookieKeep: [], popupSites: null, scriptletPatterns: null }).unregisterIds).toContain(EXCEPTED);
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
  const registered = () => scripting.registerContentScripts.mock.calls.flatMap((c) => c[0] as unknown[]);
  it("registers the enabled script with the expected shape", async () => {
    await reconcileOptionalContentScripts(settings({ cookieBannerAutoReject: false, grayscaleUnblockableAds: true }));
    expect(registered()).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: YOUTUBE,
        matches: ["*://*.youtube.com/*", "*://*.youtube-nocookie.com/*"],
        runAt: "document_start",
        world: "MAIN",
        allFrames: true,
        persistAcrossSessions: true,
      }),
    ]));
    // All in one call (see reconcileOptionalContentScripts).
    expect(scripting.registerContentScripts).toHaveBeenCalledTimes(1);
    expect(registered()).toEqual(expect.arrayContaining([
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
    ]));
    expect(registered()).toEqual(expect.arrayContaining([
      {
        id: EARLY,
        css: ["early-cosmetics.css"],
        matches: ["<all_urls>"],
        runAt: "document_start",
        allFrames: false,
        persistAcrossSessions: true,
        excludeMatches: withLoopback([]),
      },
    ]));
    expect(scripting.unregisterContentScripts).not.toHaveBeenCalled();
  });

  it("unregisters a stale script and registers a newly-wanted one in the same pass", async () => {
    scripting.getRegisteredContentScripts.mockResolvedValue([{ id: CONSENT }]);
    await reconcileOptionalContentScripts(settings({ cookieBannerAutoReject: false, grayscaleUnblockableAds: true }));
    expect(scripting.unregisterContentScripts).toHaveBeenCalledWith({ ids: [CONSENT] });
    expect(registered()).toEqual(expect.arrayContaining([expect.objectContaining({ id: YOUTUBE })]));
  });

  it("does nothing when the registration already matches", async () => {
    scripting.getRegisteredContentScripts.mockResolvedValue([CONSENT_NONE_PAUSED, GUARD_NONE_PAUSED, SIGNIN_NONE_PAUSED, PASSWORD_NONE_PAUSED, PASTE_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]);
    await reconcileOptionalContentScripts(settings({ cookieBannerAutoReject: true }));
    expect(scripting.registerContentScripts).not.toHaveBeenCalled();
    expect(scripting.unregisterContentScripts).not.toHaveBeenCalled();
  });

  it("leaves paused sites out of the Admiral guard", async () => {
    scripting.getRegisteredContentScripts.mockResolvedValue([CONSENT_NONE_PAUSED, GUARD_NONE_PAUSED, SIGNIN_NONE_PAUSED, PASSWORD_NONE_PAUSED, PASTE_NONE_PAUSED, ADMIRAL_NONE_PAUSED, EARLY_NONE_PAUSED]);
    await reconcileOptionalContentScripts(settings({ disabledSites: ["weather.com"] }));
    expect(scripting.unregisterContentScripts).toHaveBeenCalledWith({ ids: [CONSENT, EARLY, SIGNIN, PASSWORD, PASTE, GUARD, ADMIRAL] });
    expect(registered()).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: CONSENT, excludeMatches: withLoopback(["*://*.weather.com/*"]) }),
    ]));
    expect(registered()).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: ADMIRAL, excludeMatches: withLoopback(["*://*.weather.com/*"]) }),
    ]));
  });

  it("registers the pop-up guard in every frame, blank ones too, outside paused sites and bot-check frames", async () => {
    await reconcileOptionalContentScripts(settings({ disabledSites: ["weather.com"] }));
    expect(registered()).toEqual(expect.arrayContaining([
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
    ]));
    expect(guardExcludes([])).toContain("*://challenges.cloudflare.com/*");
  });

  it("swallows a scripting-API failure without throwing", async () => {
    scripting.getRegisteredContentScripts.mockRejectedValue(new Error("no scripting API"));
    await expect(reconcileOptionalContentScripts(settings({ grayscaleUnblockableAds: true }))).resolves.toBeUndefined();
    expect(scripting.registerContentScripts).not.toHaveBeenCalled();
  });

  it("only queries for its own script ids", async () => {
    await reconcileOptionalContentScripts(DEFAULT_SETTINGS);
    expect(scripting.getRegisteredContentScripts).toHaveBeenCalledWith({
      ids: [...OPTIONAL_SCRIPTS.map((s) => s.id), LEAKED],
    });
  });
});

describe("cookie-clobber registration", () => {
  const CLOBBER = "moat-cookie-clobber";
  const data = { earlyExceptionDomains: null, trackerCookieHosts: ["youtube.com", "cdn.example.net"], trackerCookieKeep: ["accounts.youtube.com"], popupSites: null, scriptletPatterns: null };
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
  const data = { earlyExceptionDomains: null, trackerCookieHosts: null, trackerCookieKeep: [], popupSites: ["putlocker.to", "not a host"], scriptletPatterns: null };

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

describe("scriptlet bundles", () => {
  const data = { earlyExceptionDomains: null, trackerCookieHosts: null, trackerCookieKeep: [], popupSites: null, scriptletPatterns: [["*://*.shop.com/*"], []] };
  const first = OPTIONAL_SCRIPTS.find((s) => s.id === "moat-scriptlets-0")!;
  const second = OPTIONAL_SCRIPTS.find((s) => s.id === "moat-scriptlets-1")!;

  it("registers a bundle on its own sites in the page's world, off on paused sites", () => {
    expect(typeof first.matches === "function" && first.matches(data)).toEqual(["*://*.shop.com/*"]);
    expect(first.world).toBe("MAIN");
    expect(first.wants(DEFAULT_SETTINGS, data)).toBe(true);
    expect(second.wants(DEFAULT_SETTINGS, data)).toBe(false);
    expect(first.wants(settings({ enabled: false }), data)).toBe(false);
    expect(first.excludeMatches?.(settings({ disabledSites: ["shop.com"] }), data)).toContain("*://*.shop.com/*");
  });

  it("has as many registrations as the build makes bundles", async () => {
    const { readFileSync } = await import("node:fs");
    const built = Number(/export const SCRIPTLET_BUCKETS = (\d+);/.exec(readFileSync("scripts/lib/scriptletRules.mjs", "utf8"))?.[1]);
    expect(SCRIPTLET_BUCKETS).toBe(built);
    expect(OPTIONAL_SCRIPTS.filter((s) => s.id.startsWith("moat-scriptlets-"))).toHaveLength(built);
  });
});

describe("reconcileOptionalContentScripts when the browser rejects the batch", () => {
  it("falls back to one call per script, so one bad script can't stop the others", async () => {
    scripting.getRegisteredContentScripts.mockResolvedValue([]);
    scripting.registerContentScripts.mockImplementation(async (items: unknown[]) => {
      if (items.length > 1) throw new Error("one bad pattern");
    });
    await reconcileOptionalContentScripts(settings({ grayscaleUnblockableAds: true }));
    const calls = scripting.registerContentScripts.mock.calls;
    expect(calls[0]?.[0].length).toBeGreaterThan(1);
    expect(calls.slice(1).every((c) => c[0].length === 1)).toBe(true);
    expect(calls.slice(1).map((c) => c[0][0].id)).toContain(YOUTUBE);
  });
});

describe("reconcileOptionalContentScripts on a worker wake", () => {
  it("skips the work when settings and version match the last clean pass", async () => {
    const s = settings({ grayscaleUnblockableAds: true });
    await reconcileOptionalContentScripts(s);
    expect(scripting.getRegisteredContentScripts).toHaveBeenCalledTimes(1);
    await reconcileOptionalContentScripts(s);
    expect(scripting.getRegisteredContentScripts).toHaveBeenCalledTimes(1);
    await reconcileOptionalContentScripts(settings({ grayscaleUnblockableAds: false }));
    expect(scripting.getRegisteredContentScripts).toHaveBeenCalledTimes(2);
  });

  it("tries again next time when a registration failed", async () => {
    scripting.registerContentScripts.mockRejectedValue(new Error("no"));
    const s = settings({ grayscaleUnblockableAds: true });
    await reconcileOptionalContentScripts(s);
    await reconcileOptionalContentScripts(s);
    expect(scripting.getRegisteredContentScripts).toHaveBeenCalledTimes(2);
  });
});
