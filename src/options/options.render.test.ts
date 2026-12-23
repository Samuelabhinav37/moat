// @vitest-environment jsdom
//
// Renders the REAL options.html + options.ts against a mocked
// webextension-polyfill, then checks for the two bug classes this codebase
// has actually shipped on this page: a crash during render (the data-i18n/
// badge-span bug fixed in v0.11.83) and invisible text (the color-token
// mismatch fixed in v0.11.89, on the popup side of the same feature). A
// deliberate, narrow exception to options.ts's "not unit-tested, it imports
// webextension-polyfill directly" convention -- see popup.render.test.ts's
// header for the same reasoning.
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockBrowser } from "../shared/mockExtensionBrowser";
import { loadPageFixture } from "../shared/loadPageFixture";
import { findInvisibleText } from "../shared/findInvisibleText";
import type { Settings } from "../types";
import { STRICT_LISTS } from "../shared/filterPresets";

const OPTIONS_HTML = join(__dirname, "options.html");
const OPTIONS_CSS = join(__dirname, "options.css");
const THEME_CSS = join(__dirname, "..", "ui", "theme.css");

// Each test re-imports the page module after vi.resetModules() and builds a
// full jsdom document; under a loaded full-suite run on a slower machine that
// cold import alone can pass vitest's 5s default. Local-only flake, green in CI.
vi.setConfig({ testTimeout: 20_000 });

let caughtErrors: unknown[] = [];

// Kai's slow loop (kaiLife.js) runs on a setInterval that outlives each test;
// once jsdom is torn down it throws "document is not defined" and fails the
// run. Track the intervals a test starts and clear them after it.
const realSetInterval = globalThis.setInterval;
let intervals: ReturnType<typeof setInterval>[] = [];

beforeEach(() => {
  vi.resetModules();
  intervals = [];
  globalThis.setInterval = ((...args: Parameters<typeof setInterval>) => {
    const id = realSetInterval(...args);
    intervals.push(id);
    return id;
  }) as typeof setInterval;
  caughtErrors = [];
  window.addEventListener("error", (e) => caughtErrors.push(e.error ?? e.message));
  window.addEventListener("unhandledrejection", (e) => caughtErrors.push(e.reason));
});

afterEach(() => {
  intervals.forEach(clearInterval);
  globalThis.setInterval = realSetInterval;
  vi.doUnmock("webextension-polyfill");
});

let sentMessages: Record<string, unknown>[] = [];

async function renderOptions(settings?: Partial<Settings>, storage?: Record<string, unknown>): Promise<void> {
  const mock = createMockBrowser({ hostname: "example.com", settings, storage });
  const { browser } = mock;
  sentMessages = mock.sentMessages;
  vi.doMock("webextension-polyfill", () => ({ default: browser }));
  loadPageFixture(OPTIONS_HTML, [THEME_CSS, OPTIONS_CSS]);
  await import("./options");
  for (let i = 0; i < 20; i++) await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 20));
}

/** Opens every disclosure, so each section is actually on screen -- the
 * Trackers breakdown, for one, is only fetched once its own <details> opens. */
async function openEverything(): Promise<void> {
  for (const details of document.querySelectorAll("details")) (details as HTMLDetailsElement).open = true;
  for (let i = 0; i < 10; i++) await Promise.resolve();
}

async function settle(): Promise<void> {
  for (let i = 0; i < 20; i++) await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 20));
}

describe("options.html render", () => {
  // A generic "did anything throw" check on top-level event listeners is
  // unreliable here -- render() is fire-and-forget (`void render()`), and
  // whether a rejection from it surfaces via window's "unhandledrejection"
  // before vitest's own process-level handler intercepts it first is a race,
  // confirmed directly: reintroducing the real v0.11.83 crash still exited 0
  // with this alone. Checking that render() actually finished populating
  // real content is what caught that bug by hand in the first place, and
  // doesn't depend on error-event timing at all -- if render() throws
  // partway through (exactly what v0.11.83 did, on its very first line),
  // this is empty/unpopulated instead.
  it("actually finishes populating the page (catches a crash partway through render())", async () => {
    await renderOptions();
    expect(document.getElementById("id-version")?.textContent).toBe("0.0.0-test");
    expect(document.querySelectorAll("[data-id-key]")).toHaveLength(8);
    expect(document.querySelector('[data-id-key="grayscaleUnblockableAds"]')!.getAttribute("aria-checked")).toBe("true");
    expect(document.querySelectorAll("#id-l-yt svg.brand-youtube")).toHaveLength(1);
    expect(caughtErrors).toEqual([]);
  });

  it("About Moat opens Version, Privacy policy, Source code and Licenses", async () => {
    await renderOptions();
    const about = document.getElementById("id-about")!;
    expect(about.hidden).toBe(true);
    document.getElementById("id-more")!.click();
    expect(about.hidden).toBe(false);
    expect(document.getElementById("id-more")!.getAttribute("aria-expanded")).toBe("true");
    expect(about.querySelector('a[href="licenses.html"]')).not.toBeNull();
    // The old long settings page is gone.
    expect(document.getElementById("advanced")).toBeNull();
  });

  it("has no practically-invisible text with every section open (the v0.11.89 bug class)", async () => {
    await renderOptions();
    await openEverything();
    const findings = findInvisibleText(document.body);
    expect(findings).toEqual([]);
  });


});

describe("Changed sites in Settings (the old Exceptions page, merged)", () => {
  const rows = () => Array.from(document.querySelectorAll<HTMLElement>("#id-allowed .id-allowed-row"));
  const row = (host: string) => rows().find((r) => r.querySelector<HTMLElement>(".id-allowed-open")?.title === host)!;
  const flip = async (host: string) => {
    row(host).querySelector<HTMLButtonElement>(".id-sw")!.click();
    await new Promise((resolve) => setTimeout(resolve, 400));
    await settle();
    await settle();
  };

  it("lists each changed site once by name, sorted, with one note", async () => {
    await renderOptions({ disabledSites: ["zeta.example", "www.alpha.example"], customBlockedDomains: ["gamma.example"], customCosmeticRules: { "news.example": [".a", ".b"] }, customGrayscaleRules: {}, perSiteOverrides: {} });
    expect(rows().map((r) => r.querySelector(".id-allowed-text > span")?.textContent)).toEqual(["Alpha", "Gamma", "News", "Zeta"]);
    expect(rows().map((r) => r.querySelector(".id-allowed-text small")?.textContent)).toEqual(["Paused", "Always blocked", "2 things hidden", "Paused"]);
  });

  it("puts a site back to Moat's usual with its switch, and Undo brings every change back", async () => {
    await renderOptions({ customBlockedDomains: ["b.example"], customCosmeticRules: { "b.example": [".a"] }, customGrayscaleRules: {}, perSiteOverrides: {} });
    await flip("b.example");
    expect(sentMessages).toEqual(expect.arrayContaining([
      { type: "remove-custom-domain", field: "customBlockedDomains", hostname: "b.example" },
      { type: "remove-cosmetic-rule", hostname: "b.example", selector: ".a" },
    ]));
    expect(document.getElementById("saved-toast-label")?.textContent).toBe("Reset B");
    sentMessages.length = 0;
    document.getElementById("saved-toast-action")!.click();
    await settle();
    await settle();
    expect(sentMessages).toEqual(expect.arrayContaining([
      { type: "add-custom-domain", field: "customBlockedDomains", hostname: "b.example" },
      { type: "save-cosmetic-rule", hostname: "b.example", selector: ".a" },
    ]));
  });

  it("resets settings changed from Moat's icon", async () => {
    // The mock browser starts with example.com's low-quality-results filter off.
    await renderOptions({ customCosmeticRules: {}, customGrayscaleRules: {} });
    expect(row("example.com").querySelector("small")?.textContent).toBe("Changed from Moat's icon");
    await flip("example.com");
    expect(sentMessages.filter((m) => m.type === "set-per-site-override").at(-1)).toMatchObject({ hostname: "example.com", value: null });
  });

  it("says None when no site is changed", async () => {
    await renderOptions({ disabledSites: [], customCosmeticRules: {}, customGrayscaleRules: {}, customBlockedDomains: [], customAllowedDomains: [], perSiteOverrides: {} });
    expect(rows()).toHaveLength(0);
    expect(document.querySelector("#id-allowed .id-empty")?.textContent).toBe("None");
  });
});

describe("First open (the tour replaced the old Welcome panel)", () => {
  it("shows the real settings straight away on a fresh install", async () => {
    const { browser } = createMockBrowser({ hostname: "example.com" });
    // No uiState seeded: the "never seen anything" state.
    vi.doMock("webextension-polyfill", () => ({ default: browser }));
    loadPageFixture(OPTIONS_HTML, [THEME_CSS, OPTIONS_CSS]);
    await import("./options");
    for (let i = 0; i < 20; i++) await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(document.getElementById("welcome-panel")).toBeNull();
    expect((document.getElementById("shell") as HTMLElement | null)?.hidden).toBe(false);
    expect(document.querySelector('[data-id-switch="ads"]')!.getAttribute("aria-checked")).toBe("true");
    expect(caughtErrors).toEqual([]);
  });
});


describe("About › Appearance", () => {
  it("shows the saved choice and switches the page when another is picked", async () => {
    localStorage.clear();
    await renderOptions({ theme: "dark" });

    const seg = (v: string) => document.querySelector<HTMLElement>(`[data-id-theme="${v}"]`)!;
    expect(seg("dark").getAttribute("aria-checked")).toBe("true");
    // The fast-start copy caught up with the saved setting.
    expect(localStorage.getItem("moat-theme")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");

    seg("light").click();
    expect(localStorage.getItem("moat-theme")).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});

describe("Settings > Protection level", () => {
  // What a fresh install saves: every list on, the browser-wide settings off.
  const fresh: Partial<Settings> = { filterGroups: { ...STRICT_LISTS }, fingerprintResistance: false, blockThirdPartyCookies: false, cookieBannerAutoReject: true };
  const level = (v: string) => document.querySelector<HTMLElement>(`[data-id-level="${v}"]`)!;

  it("shows a fresh install as Balanced, with what that means", async () => {
    await renderOptions(fresh);
    expect(level("balanced").getAttribute("aria-checked")).toBe("true");
    expect(level("light").getAttribute("aria-checked")).toBe("false");
    expect(document.getElementById("id-level-desc")!.textContent).toBe("Also blocks trackers, cookie pop-ups and pop-up tabs. Right for most people.");
  });

  it("picking Light saves its lists and settings, and shows Light", async () => {
    await renderOptions(fresh);
    level("light").click();
    await settle();
    const patch = sentMessages.filter((m) => m.type === "set-settings-patch").at(-1)!.patch as Partial<Settings>;
    expect(patch.filterGroups).toMatchObject({ ads: true, scam: true, trackers: false, popups: false, "cookie-notices": false });
    expect(patch.cookieBannerAutoReject).toBe(false);
    expect(level("light").getAttribute("aria-checked")).toBe("true");
    expect(document.getElementById("id-level-desc")!.textContent).toBe("Blocks ads and dangerous sites. The fewest sites break.");
  });

  it("a switch changed under Advanced reads as Custom, naming the closest level", async () => {
    await renderOptions({ ...fresh, filterGroups: { ...STRICT_LISTS, ads: false } });
    for (const v of ["light", "balanced", "strict"]) expect(level(v).getAttribute("aria-checked")).toBe("false");
    expect(document.getElementById("id-level-desc")!.textContent).toBe("Custom: closest to Balanced, with your own changes under Advanced. Pick a level to go back to it.");
    expect(document.querySelector('[data-id-switch="ads"]')!.getAttribute("aria-checked")).toBe("false");
  });

  it("keeps the single switches behind Advanced, and the scam warning and extras in view", async () => {
    await renderOptions(fresh);
    const toggle = document.getElementById("id-advanced-toggle")!;
    expect(document.getElementById("id-advanced")!.hidden).toBe(true);
    expect(document.getElementById("id-advanced")!.contains(document.querySelector('[data-id-switch="ads"]'))).toBe(true);
    expect(document.getElementById("id-advanced")!.contains(document.querySelector('[data-id-switch="scams"]'))).toBe(false);
    expect(document.getElementById("id-advanced")!.contains(document.querySelector('[data-id-key="blockTwitchAds"]'))).toBe(false);
    toggle.click();
    expect(document.getElementById("id-advanced")!.hidden).toBe(false);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
  });

  it("Strict asks for Chrome's permission to hide the IP address; declined, it reads Custom, closest to Strict", async () => {
    const { browser, sentMessages: sent } = createMockBrowser({ hostname: "example.com", settings: fresh });
    let answer = false;
    browser.permissions.request = (() => Promise.resolve(answer)) as never;
    vi.doMock("webextension-polyfill", () => ({ default: browser }));
    loadPageFixture(OPTIONS_HTML, [THEME_CSS, OPTIONS_CSS]);
    await import("./options");
    await settle();
    level("strict").click();
    await settle();
    let patch = sent.filter((m) => m.type === "set-settings-patch").at(-1)!.patch as Partial<Settings>;
    expect(patch).toMatchObject({ fingerprintResistance: true, cnameUncloaking: true });
    expect(patch).not.toHaveProperty("webrtcLeakProtection");
    expect(document.getElementById("id-level-desc")!.textContent).toContain("closest to Strict");
    answer = true;
    level("strict").click();
    await settle();
    patch = sent.filter((m) => m.type === "set-settings-patch").at(-1)!.patch as Partial<Settings>;
    expect(patch).toMatchObject({ webrtcLeakProtection: true });
    expect(level("strict").getAttribute("aria-checked")).toBe("true");
  });

  it("while Chrome's prompt for Strict is open, the line says Strict, and a newer pick wins when the prompt closes", async () => {
    const { browser, sentMessages: sent } = createMockBrowser({ hostname: "example.com", settings: fresh });
    let answer: (granted: boolean) => void = () => {};
    browser.permissions.request = (() => new Promise<boolean>((resolve) => (answer = resolve))) as never;
    vi.doMock("webextension-polyfill", () => ({ default: browser }));
    loadPageFixture(OPTIONS_HTML, [THEME_CSS, OPTIONS_CSS]);
    await import("./options");
    await settle();
    level("strict").click();
    await settle();
    expect(document.getElementById("id-level-desc")!.textContent).toContain("hides your IP address");
    level("light").click();
    await settle();
    const before = sent.filter((m) => m.type === "set-settings-patch").length;
    answer(true);
    await settle();
    expect(sent.filter((m) => m.type === "set-settings-patch").length).toBe(before);
    expect((sent.filter((m) => m.type === "set-settings-patch").at(-1)!.patch as Partial<Settings>).filterGroups).toMatchObject({ trackers: false });
  });

  it("every switch says what it does under its name", async () => {
    await renderOptions(fresh);
    for (const sw of document.querySelectorAll<HTMLElement>("#main [data-id-switch], #main [data-id-key]")) {
      const desc = document.getElementById(sw.getAttribute("aria-describedby") ?? "");
      expect(desc?.textContent?.length, sw.outerHTML).toBeGreaterThan(10);
    }
  });
});

describe("Switches that change a browser setting", () => {
  it("ask for the permission first, and stay off when it is declined", async () => {
    const { browser, sentMessages: sent } = createMockBrowser({ hostname: "example.com", settings: { enabled: true } });
    const asked: unknown[] = [];
    let answer = false;
    browser.permissions.request = ((details: unknown) => (asked.push(details), Promise.resolve(answer))) as never;
    vi.doMock("webextension-polyfill", () => ({ default: browser }));
    loadPageFixture(OPTIONS_HTML, [THEME_CSS, OPTIONS_CSS]);
    await import("./options");
    await settle();
    const flip = () => document.querySelector<HTMLElement>('[data-id-key="webrtcLeakProtection"]')!.click();
    flip();
    await settle();
    expect(asked).toEqual([{ permissions: ["privacy"] }]);
    expect(sent.filter((m) => m.type === "set-settings-patch").at(-1)).toMatchObject({ patch: {} });
    expect(document.querySelector('[data-id-key="webrtcLeakProtection"]')!.getAttribute("aria-checked")).toBe("false");
    answer = true;
    flip();
    await settle();
    expect(sent.filter((m) => m.type === "set-settings-patch").at(-1)).toMatchObject({ patch: { webrtcLeakProtection: true } });
  });
});

describe("Keyboard and screen-reader basics", () => {
  it("starts with a skip link to the content", async () => {
    await renderOptions();
    const skip = document.body.firstElementChild as HTMLAnchorElement;
    expect(skip.className).toBe("skip-link");
    expect(skip.getAttribute("href")).toBe("#main");
    expect(document.getElementById("main")?.tagName).toBe("MAIN");
  });
});


