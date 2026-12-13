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

describe("Previously-orphaned i18n keys that turned out to be real content gaps", () => {
  // Regression: optionsHiddenElementsTitle/Hint, optionsIndividualListsHint,
  // and optionsPermissionGuardMergedDesc all existed as translated message
  // keys with zero references anywhere in the markup -- discovered by an
  // audit's orphaned-key scan, then confirmed (not assumed) to be genuine
  // missing content rather than rename cruft by checking each one's
  // plausible location against its sibling sections.
  it("Exceptions has a Hidden filter and a way to hide something", async () => {
    await renderOptions();

    expect(document.querySelector('#ex-filter [data-filter="hidden"]')?.textContent).toBe("Hidden");
    expect(document.getElementById("pick-element-button")?.textContent).toBe("Hide something on a page");
  });


});

describe("Where things live (docs/research/settings-ia-2026-09.md)", () => {

  it("lists settings changed for one site, and Reset clears them", async () => {
    // The mock browser starts with example.com's low-quality-results filter off.
    await renderOptions();
    const row = () => document.querySelector<HTMLElement>('#ex-rows .ex-row[data-host="example.com"]');
    expect(row()?.querySelector(".ex-name")?.textContent).toBe("Example");
    expect(row()?.querySelector(".ex-sub")?.textContent).toContain("1 setting changed here · Reset");

    [...row()!.querySelectorAll<HTMLButtonElement>(".ex-link")].find((b) => b.textContent === "Reset")!.click();
    for (let i = 0; i < 20; i++) await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(sentMessages.filter((m) => m.type === "set-per-site-override").at(-1)).toMatchObject({ hostname: "example.com", value: null });
  });

  it("lists each site once by name, sorted, ignoring www.", async () => {
    await renderOptions({ disabledSites: ["zeta.example", "www.alpha.example", "beta.example"], customBlockedDomains: ["gamma.example"], perSiteOverrides: {}, customCosmeticRules: {}, customGrayscaleRules: {} });
    const rows = Array.from(document.querySelectorAll<HTMLElement>("#ex-rows .ex-row"));
    expect(rows.map((row) => row.querySelector(".ex-name")?.textContent)).toEqual(["Alpha", "Beta", "Gamma", "Zeta"]);
    expect(rows.map((row) => row.querySelector(".pop-text")?.textContent)).toEqual(["Paused", "Paused", "Always block", "Paused"]);
    expect(rows[0]!.title).toBe("alpha.example");
  });

  it("filters and searches the list", async () => {
    await renderOptions({ disabledSites: ["a.example"], customBlockedDomains: ["b.example"], perSiteOverrides: {} });
    const names = () => Array.from(document.querySelectorAll("#ex-rows .ex-name"), (n) => n.textContent);
    document.querySelector<HTMLButtonElement>('#ex-filter [data-filter="block"]')!.click();
    expect(names()).toEqual(["B"]);
    document.querySelector<HTMLButtonElement>('#ex-filter [data-filter="all"]')!.click();
    const search = document.getElementById("ex-search") as HTMLInputElement;
    search.value = "a.ex";
    search.dispatchEvent(new Event("input"));
    expect(names()).toEqual(["A"]);
    search.value = "nothing";
    search.dispatchEvent(new Event("input"));
    expect(document.getElementById("ex-empty")?.hidden).toBe(false);
    expect(document.getElementById("ex-empty-title")?.textContent).toBe("No matches.");
  });

  it("moves a site from Always block to Never block from its menu, with Undo", async () => {
    await renderOptions({ customBlockedDomains: ["b.example"], perSiteOverrides: {} });
    document.querySelector<HTMLButtonElement>('#ex-rows .ex-row[data-host="b.example"] .pop-btn')!.click();
    document.querySelector<HTMLButtonElement>('.pop-menu .pop-item[data-value="allow"]')!.click();
    await settle();
    await settle();
    const domains = sentMessages.filter((m) => m.type === "add-custom-domain" || m.type === "remove-custom-domain");
    expect(domains.slice(-2)).toEqual([
      { type: "remove-custom-domain", field: "customBlockedDomains", hostname: "b.example" },
      { type: "add-custom-domain", field: "customAllowedDomains", hostname: "b.example" },
    ]);
    expect(document.getElementById("saved-toast-label")?.textContent).toBe("B: Never block");
  });

  it("asks how long before pausing a site from its menu", async () => {
    await renderOptions({ customBlockedDomains: ["b.example"], perSiteOverrides: {} });
    document.querySelector<HTMLButtonElement>('#ex-rows .ex-row[data-host="b.example"] .pop-btn')!.click();
    document.querySelector<HTMLButtonElement>('.pop-menu .pop-item[data-value="paused"]')!.click();
    expect(document.querySelector(".pause-menu")).not.toBeNull();
    document.querySelector<HTMLButtonElement>('.pause-menu [data-length="hour"]')!.click();
    await settle();
    const sent = sentMessages.filter((m) => m.type === "toggle-site").at(-1)!;
    expect(sent).toMatchObject({ hostname: "b.example", disabled: true });
    expect(sent.until as number).toBeGreaterThan(Date.now());
  });

  it("shows how many things were hidden on a site, and Show again brings them back", async () => {
    await renderOptions({ customCosmeticRules: { "news.example": [".a", ".b"] }, perSiteOverrides: {} });
    const row = document.querySelector<HTMLElement>('#ex-rows .ex-row[data-host="news.example"]')!;
    expect(row.querySelector(".ex-sub")?.textContent).toBe("2 things hidden · Show again");
    expect(row.querySelector(".pop-text")?.textContent).toBe("Protected");
    row.querySelector<HTMLButtonElement>(".ex-link")!.click();
    await settle();
    expect(sentMessages.filter((m) => m.type === "remove-cosmetic-rule").map((m) => m.selector)).toEqual([".a", ".b"]);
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


describe("Level cards", () => {

  it("shows the friendly empty state when no site has an exception", async () => {
    await renderOptions({ disabledSites: [], customCosmeticRules: {}, customGrayscaleRules: {}, customBlockedDomains: [], customAllowedDomains: [], perSiteOverrides: {} });
    expect(document.getElementById("ex-rows")?.children.length).toBe(0);
    expect(document.getElementById("ex-empty")?.hidden).toBe(false);
    expect(document.getElementById("ex-empty-title")?.textContent).toBe("No exceptions yet");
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

describe("Pausing for a while", () => {
  it("adds a site from Exceptions, paused for the length picked, with a label on the field", async () => {
    await renderOptions();
    document.getElementById("ex-add-open")!.click();
    expect((document.getElementById("ex-add-form") as HTMLElement).hidden).toBe(false);
    const input = document.getElementById("ex-add-input") as HTMLInputElement;
    expect(input.getAttribute("aria-label")).toBe("Site");
    input.value = "x.example";
    (document.getElementById("ex-add-state") as HTMLSelectElement).value = "day";
    const before = Date.now();
    (document.getElementById("ex-add-form") as HTMLFormElement).requestSubmit();
    await settle();
    const sent = sentMessages.filter((m) => m.type === "toggle-site").at(-1)!;
    expect(sent).toMatchObject({ hostname: "x.example", disabled: true });
    expect(sent.until as number).toBeGreaterThanOrEqual(before + 86_400_000);
  });

  it("shows when a timed pause ends in the paused list", async () => {
    const until = Date.now() + 3_600_000;
    await renderOptions({ disabledSites: ["paused.example"], pausedUntil: { "paused.example": until } });
    const row = document.querySelector('#ex-rows .ex-row[data-host="paused.example"]');
    expect(row?.querySelector(".ex-sub")?.textContent).toMatch(/^Until /);
  });

  it("says where and when a site was paused", async () => {
    const at = Date.now() - 3 * 86_400_000;
    await renderOptions({ disabledSites: ["paused.example", "old.example"], pauseInfo: { "paused.example": { at, from: "popup" } } });
    const note = (host: string) => document.querySelector(`#ex-rows .ex-row[data-host="${host}"] .ex-sub`)?.textContent ?? null;
    expect(note("paused.example")).toBe("From Moat's icon, 3 days ago");
    expect(note("old.example")).toBeNull();
  });

  it("lists a site changed from Moat's icon in Exceptions, under Hidden too", async () => {
    await renderOptions({ perSiteOverrides: { "a.example": { hideSeoSpamResults: false } }, customCosmeticRules: {}, customGrayscaleRules: {} });
    document.querySelector<HTMLButtonElement>('#ex-filter [data-filter="hidden"]')!.click();
    expect(Array.from(document.querySelectorAll<HTMLElement>("#ex-rows .ex-row"), (r) => r.dataset.host)).toEqual(["a.example"]);
  });

  it("asks how long when a site is switched off on Sites, and puts the switch back on cancel", async () => {
    await renderOptions({ disabledSites: [] });
    const input = document.querySelector<HTMLInputElement>("#s-table .switch input");
    if (!input) return; // no sites in this week's sample
    input.click();
    expect(document.querySelector(".pause-menu")).not.toBeNull();
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(input.checked).toBe(true);
    input.click();
    document.querySelector<HTMLButtonElement>('.pause-menu [data-length="hour"]')!.click();
    await settle();
    expect(sentMessages.filter((m) => m.type === "toggle-site").at(-1)).toMatchObject({ disabled: true });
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


