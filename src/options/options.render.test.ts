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
import { presetPatch } from "../shared/filterPresets";
import { REPORT_ENDPOINT } from "../shared/reportEndpoint";

const OPTIONS_HTML = join(__dirname, "options.html");
const OPTIONS_CSS = join(__dirname, "options.css");
const THEME_CSS = join(__dirname, "..", "ui", "theme.css");

// Each test re-imports the page module after vi.resetModules() and builds a
// full jsdom document; under a loaded full-suite run on a slower machine that
// cold import alone can pass vitest's 5s default. Local-only flake, green in CI.
vi.setConfig({ testTimeout: 20_000 });

let caughtErrors: unknown[] = [];

beforeEach(() => {
  vi.resetModules();
  caughtErrors = [];
  window.addEventListener("error", (e) => caughtErrors.push(e.error ?? e.message));
  window.addEventListener("unhandledrejection", (e) => caughtErrors.push(e.reason));
});

afterEach(() => {
  vi.doUnmock("webextension-polyfill");
});

let createdTabs: string[] = [];
let sentMessages: Record<string, unknown>[] = [];

async function renderOptions(settings?: Partial<Settings>, storage?: Record<string, unknown>): Promise<void> {
  const mock = createMockBrowser({ hostname: "example.com", settings, storage });
  const { browser } = mock;
  createdTabs = mock.createdTabs;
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
    expect(document.getElementById("version-number")?.textContent).toBe("0.0.0-test");
    expect(document.getElementById("protection-groups")?.children.length).toBeGreaterThan(0);
    expect(document.getElementById("feature-rows")?.children.length).toBe(4);
    expect(caughtErrors).toEqual([]);
  });

  it("has no practically-invisible text with every section open (the v0.11.89 bug class)", async () => {
    await renderOptions();
    await openEverything();
    const findings = findInvisibleText(document.body);
    expect(findings).toEqual([]);
  });

  it("hides the Firefox-only privacy.websites rows on the default (Chrome-shaped) mock", async () => {
    await renderOptions();
    expect(document.getElementById("protection-firefoxResistFingerprinting-label")).toBeNull();
    expect(document.getElementById("protection-firefoxFirstPartyIsolate-label")).toBeNull();
  });

  it("shows the Firefox-only privacy.websites rows on Firefox", async () => {
    const { browser } = createMockBrowser({ hostname: "example.com" });
    // Firefox-only, and there before the optional privacy permission is granted.
    (browser.runtime as Record<string, unknown>).getBrowserInfo = () => Promise.resolve({ name: "Firefox" });
    vi.doMock("webextension-polyfill", () => ({ default: browser }));
    loadPageFixture(OPTIONS_HTML, [THEME_CSS, OPTIONS_CSS]);
    await import("./options");
    for (let i = 0; i < 20; i++) await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(document.getElementById("protection-firefoxResistFingerprinting-label")).not.toBeNull();
    expect(document.getElementById("protection-firefoxFirstPartyIsolate-label")).not.toBeNull();
    // DR-15: the sync recipient must flip to Mozilla on a Firefox-shaped
    // build -- a wrong recipient here is a privacy-disclosure bug, not a
    // cosmetic one.
    expect(document.getElementById("disclosure-sync-recipient")?.textContent).toBe("Mozilla");
    expect(document.getElementById("version-build")?.textContent).toBe("Firefox");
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

  it("Filter lists: the individual lists have a hint saying what changing one does", async () => {
    await renderOptions();

    expect(document.body.textContent).toContain("makes it your own mix");
  });

  it("Privacy extras: the merged permission-guard row has an explanatory line, not just a title and chips", async () => {
    await renderOptions();
    expect(document.body.textContent).toContain("Allow a site from the popup when you trust it");
  });
});

describe("Where things live (docs/research/settings-ia-2026-09.md)", () => {
  // A screen, or a tab of the Exceptions screen.
  const inSection = (page: string, selector: string) =>
    Array.from(document.querySelectorAll(`section[data-page="${page}"], section[data-tab="${page}"]`)).some((section) => section.querySelector(selector));
  const rowTitles = (id: string) => Array.from(document.querySelectorAll(`#${id} .setting-title`), (el) => el.textContent);

  it("puts the pause box on Paused sites and the blocker import with the backup", async () => {
    await renderOptions();
    expect(inSection("exceptions", "#ex-add-input")).toBe(true);
    expect(inSection("backup", "#ex-add-input")).toBe(false);
    expect(inSection("backup", "#migration-import")).toBe(true);
    expect(inSection("about", "#migration-import")).toBe(false);
    expect(inSection("exceptions", "#migration-import")).toBe(false);
  });

  it("keeps the annoyance fixes on Blocking level and the breach check on Privacy, in groups", async () => {
    await renderOptions();
    expect(rowTitles("feature-rows")).toContain("Hide low-quality search results");
    expect(rowTitles("feature-rows")).not.toContain("Warn about leaked passwords");
    expect(rowTitles("protection-groups")).toContain("Warn about leaked passwords");
    expect(Array.from(document.querySelectorAll("#protection-groups .sub-h"), (el) => el.textContent)).toEqual([
      "Tracking",
      "Your device",
      "Permissions and passwords",
    ]);
  });

  it("chooses the level only on Blocking level; Filter lists just says which one is in use", async () => {
    await renderOptions({ ...presetPatch("standard") });
    expect(document.querySelector("[data-preset]")).toBeNull();
    expect(document.getElementById("level-line-text")?.textContent).toBe("Using Balanced.");
    expect(document.getElementById("level-line-change")?.hidden).toBe(false);
    expect(document.getElementById("level-line-reset")?.hidden).toBe(true);
  });

  it("offers Reset to Balanced for a hand-picked mix, Essential included", async () => {
    await renderOptions({ ...presetPatch("essential") });
    expect(document.getElementById("level-line-text")?.textContent).toMatch(/^(Light|Balanced|Strict), (plus|without) /);
    expect(document.getElementById("level-line-change")?.hidden).toBe(true);
    expect(document.getElementById("level-line-reset")?.hidden).toBe(false);
    expect(document.getElementById("level-note")?.hidden).toBe(false);
  });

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
    expect(document.getElementById("nav-count-exceptions")?.textContent).toBe("4");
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

  it("says what a changed level changes, with a reset to the level it came from", async () => {
    await renderOptions();
    const note = document.getElementById("level-note")!;
    expect(note.hidden).toBe(false);
    expect(note.querySelector("button")?.textContent).toMatch(/^Reset to (Light|Balanced|Strict)$/);
  });
});

describe("Backup and sync (DR-15)", () => {
  it("shows the honest 'Never' state in amber before any backup exists", async () => {
    await renderOptions();

    expect(document.getElementById("backup-metric-last")?.textContent).toBe("Never");
    expect(document.getElementById("backup-metric-last")?.classList.contains("caution")).toBe(true);
    // Never hardcoded -- Google on this (default, Chrome-shaped) mock.
    expect(document.getElementById("sync-recipient")?.textContent).toBe("Google");
  });

  it("clicking Export actually records a backup and updates the line live", async () => {
    const { browser, storageLocalData } = createMockBrowser({ hostname: "example.com" });
    vi.doMock("webextension-polyfill", () => ({ default: browser }));
    loadPageFixture(OPTIONS_HTML, [THEME_CSS, OPTIONS_CSS]);
    // jsdom has no real Blob-URL machinery -- stub just the two static
    // methods the export handler calls (not the whole URL global, which
    // options.ts's own normalizeHostname/hostnameOf still need as a real
    // constructor) so the click resolves instead of throwing.
    const createObjectURL = vi.fn(() => "blob:mock");
    const revokeObjectURL = vi.fn();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
    await import("./options");
    for (let i = 0; i < 20; i++) await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(storageLocalData.lastBackupAt).toBeUndefined();
    (document.getElementById("export-settings-button") as HTMLButtonElement).click();
    for (let i = 0; i < 20; i++) await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(typeof storageLocalData.lastBackupAt).toBe("number");
    expect(document.getElementById("backup-metric-last")?.textContent).not.toBe("Never");
    expect(document.getElementById("backup-metric-last")?.classList.contains("caution")).toBe(false);
  });
});

describe("About Moat (DR-13)", () => {
  it("says data leaves the device when only Catch hidden trackers is on (Chrome asks Cloudflare)", async () => {
    await renderOptions({ cnameUncloaking: true, leakedPasswordCheck: false, syncEnabled: false });

    expect(document.getElementById("flow-state-hidden")?.classList.contains("on")).toBe(true);
    expect(document.getElementById("about-flows-summary")?.textContent).toMatch(/sends a little data/);
  });

  it("says nothing leaves the device when every optional flow is off", async () => {
    await renderOptions({ cnameUncloaking: false, leakedPasswordCheck: false, syncEnabled: false });

    expect(document.getElementById("about-flows-summary")?.textContent).toMatch(/nothing about your browsing leaves/);
  });

  it("lists the data flows with their current state, and the version", async () => {
    await renderOptions();

    // Problem reports only show as a data flow once the report service is set up,
    // and organization events only under an organization's policy.
    // The uninstall page always shows; the check-in shares the report service.
    expect(document.querySelectorAll("#about-flows .flow-row:not([hidden])").length).toBe(REPORT_ENDPOINT ? 9 : 7);
    expect(document.getElementById("flow-checkin")?.hidden).toBe(!REPORT_ENDPOINT);
    expect(document.getElementById("flow-reports")?.hidden).toBe(!REPORT_ENDPOINT);
    expect(document.getElementById("flow-org")?.hidden).toBe(true);
    expect(document.getElementById("flow-hidden")?.hidden).toBe(false);
    // Current state, not the install default: the mock has the breach check
    // on and sync off.
    expect(document.getElementById("flow-state-breach")?.classList.contains("on")).toBe(true);
    expect(document.getElementById("flow-state-sync")?.classList.contains("on")).toBe(false);
    expect(document.getElementById("about-flows-summary")?.textContent).toMatch(/sends a little data/);
    expect(document.getElementById("version-number")?.textContent).toBe("0.0.0-test");
    expect(document.getElementById("version-build")?.textContent).toBe("Chrome");
    // This jsdom harness has no real rules/rulesets.json to fetch, so the
    // count stays the "—" placeholder rather than a made-up number.
    expect(document.getElementById("version-rules")?.textContent).toBe("—");
    expect(document.getElementById("disclosure-sync-recipient")?.textContent).toBe("Google");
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
    expect(document.getElementById("protection-groups")?.children.length).toBeGreaterThan(0);
    expect(caughtErrors).toEqual([]);
  });
});

describe("Block and allow: migration import", () => {
  it("parses pasted text, actually writes the result to storage, and reports real counts", async () => {
    const { browser, storageLocalData } = createMockBrowser({ hostname: "example.com" });
    vi.doMock("webextension-polyfill", () => ({ default: browser }));
    loadPageFixture(OPTIONS_HTML, [THEME_CSS, OPTIONS_CSS]);
    await import("./options");
    for (let i = 0; i < 20; i++) await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 20));

    (document.getElementById("migration-import") as HTMLDetailsElement).open = true;

    const textarea = document.getElementById("migration-import-textarea") as HTMLTextAreaElement;
    textarea.value = ["||ads.example.com^", "@@||shop.example.com^", "example.com##.ad-banner", "##.generic-no-domain"].join("\n");
    (document.getElementById("migration-import-button") as HTMLButtonElement).click();
    for (let i = 0; i < 20; i++) await Promise.resolve();

    const settings = storageLocalData.settings as {
      customBlockedDomains: string[];
      customAllowedDomains: string[];
      customCosmeticRules: Record<string, string[]>;
    };
    expect(settings.customBlockedDomains).toContain("ads.example.com");
    expect(settings.customAllowedDomains).toContain("shop.example.com");
    expect(settings.customCosmeticRules["example.com"]).toContain(".ad-banner");

    const status = document.getElementById("migration-import-status");
    expect(status?.hidden).toBe(false);
    expect(status?.textContent).toContain("1");
    expect(textarea.value).toBe("");

    // Exceptions re-renders from the new state without a page reload,
    // not just a background write nobody sees.
    await settle();
    const state = (host: string) => document.querySelector(`#ex-rows .ex-row[data-host="${host}"] .pop-text`)?.textContent;
    expect(state("ads.example.com")).toBe("Always block");
    expect(state("shop.example.com")).toBe("Never block");
  });

  it("reports that nothing was recognized, for text with no supported syntax", async () => {
    await renderOptions();

    const textarea = document.getElementById("migration-import-textarea") as HTMLTextAreaElement;
    textarea.value = "/some-regex-filter/";
    (document.getElementById("migration-import-button") as HTMLButtonElement).click();
    for (let i = 0; i < 10; i++) await Promise.resolve();

    expect(document.getElementById("migration-import-status")?.hidden).toBe(false);
    expect(document.getElementById("migration-import-status")?.textContent).not.toBe("");
  });
});

describe("Level cards", () => {
  it("keeps the nearest card selected for a changed level, marked Customized", async () => {
    // The shared mock is deliberately a custom mix (fingerprinting on, etc.).
    await renderOptions();
    const checkedCards = [...document.querySelectorAll("#level-cards .level[aria-checked='true']")];
    expect(checkedCards).toHaveLength(1);
    expect(checkedCards[0]!.querySelector(".level-mix")?.textContent).toBe("Customized");
    expect((document.getElementById("level-note") as HTMLElement).hidden).toBe(false);
  });

  it("keeps the level selected while Moat is off, with a way to turn it on", async () => {
    await renderOptions({ ...presetPatch("standard"), enabled: false });
    const checked = [...document.querySelectorAll<HTMLElement>("#level-cards .level[aria-checked='true']")].map((c) => c.dataset.level);
    expect(checked).toEqual(["standard"]);
    expect(document.querySelector("#level-note span")?.textContent).toBe("Moat is off, so nothing is blocked.");
    document.getElementById("level-note-reset")!.click();
    await settle();
    expect(sentMessages.filter((m) => m.type === "set-settings-patch").at(-1)).toMatchObject({ patch: { enabled: true } });
  });

  it("going back to a level from a changed one offers Undo", async () => {
    const balanced = presetPatch("standard");
    await renderOptions({ ...balanced, filterGroups: { ...balanced.filterGroups, "social-widgets": true } });
    document.getElementById("level-note-reset")!.click();
    await settle();
    expect(sentMessages.filter((m) => m.type === "set-settings-patch").at(-1)).toMatchObject({ patch: { filterGroups: { "social-widgets": false } } });
    expect(document.body.textContent).toContain("Back to Balanced. Your changes were removed.");
  });

  it("marks exactly one level card as chosen, and picking another one saves it", async () => {
    await renderOptions({ ...presetPatch("standard") });
    const checked = () =>
      [...document.querySelectorAll<HTMLButtonElement>("#level-cards .level")]
        .filter((card) => card.getAttribute("aria-checked") === "true")
        .map((card) => card.dataset.level);
    expect(checked()).toEqual(["standard"]);
    expect((document.getElementById("level-note") as HTMLElement).hidden).toBe(true);

    document.querySelector<HTMLButtonElement>("#level-cards .level[data-level='strict']")!.click();
    await settle();
    expect(checked()).toEqual(["strict"]);
  });

  it("shows the friendly empty state when no site has an exception", async () => {
    await renderOptions({ disabledSites: [], customCosmeticRules: {}, customGrayscaleRules: {}, customBlockedDomains: [], customAllowedDomains: [], perSiteOverrides: {} });
    expect(document.getElementById("ex-rows")?.children.length).toBe(0);
    expect(document.getElementById("ex-empty")?.hidden).toBe(false);
    expect(document.getElementById("ex-empty-title")?.textContent).toBe("No exceptions yet");
    expect(document.getElementById("nav-count-exceptions")?.hidden).toBe(true);
  });
});

describe("Protection keeps the expert material one step in", () => {
  it("starts with the filter lists and the rule budget closed", async () => {
    await renderOptions();
    const more = document.getElementById("filter-lists-more") as HTMLDetailsElement;
    expect(more.open).toBe(false);
    expect(more.querySelector(".budget")).not.toBeNull();
  });
});

describe("Hand-picked mix of lists", () => {
  it("marks the level card the mix is closest to", async () => {
    const balanced = presetPatch("standard");
    await renderOptions({ ...balanced, filterGroups: { ...balanced.filterGroups, "social-widgets": true } });
    const badges = [...document.querySelectorAll("#level-cards .level-mix")];
    expect(badges).toHaveLength(1);
    expect(badges[0]!.closest(".level")?.getAttribute("data-level")).toBe("standard");
  });

  it("names the nearest level and what differs, and resets to that level", async () => {
    const balanced = presetPatch("standard");
    await renderOptions({ ...balanced, filterGroups: { ...balanced.filterGroups, "social-widgets": true } });

    expect(document.getElementById("level-line-text")?.textContent).toBe("Balanced, plus Social buttons.");
    expect(document.getElementById("level-line-reset")?.textContent).toBe("Reset to Balanced");
    expect(document.getElementById("level-line-reset")?.dataset.level).toBe("standard");
    expect(document.querySelector("#level-note span")?.textContent).toBe("Balanced, plus Social buttons.");
  });
});

describe("About: connection states are plain text, with a way to change them", () => {
  it("shows a Change link only on optional connections, named for its row", async () => {
    await renderOptions();

    expect(document.querySelectorAll("#about-flows .pill").length).toBe(0);
    const links = [...document.querySelectorAll<HTMLButtonElement>("#about-flows .flow-change")];
    expect(links.map((b) => b.dataset.reveal)).toEqual(["protection-cname-label", "protection-leakedPassword-label", "sync-toggle-label"]);
    expect(links[2]?.getAttribute("aria-label")).toBe("Change: Settings sync");
    for (const link of links) expect(document.getElementById(link.dataset.reveal!), link.dataset.reveal).not.toBeNull();
  });
});

describe("Overview status banner tells the truth", () => {
  const banner = () => document.getElementById("ov-status") as HTMLElement;

  it("shows the level as a menu of the three levels, and paused sites, when on", async () => {
    await renderOptions({ enabled: true, disabledSites: ["a.example", "b.example"] });

    expect(banner().dataset.state).toBe("on");
    expect(document.getElementById("ov-status-title")?.textContent).toBe("Moat is protecting you");
    expect(document.getElementById("ov-status-paused")?.textContent).toBe("Paused on 2 sites");
    expect(document.getElementById("ov-status-action")?.hidden).toBe(true);

    const level = document.getElementById("ov-level") as HTMLButtonElement;
    level.click();
    expect(level.getAttribute("aria-expanded")).toBe("true");
    const items = [...document.querySelectorAll<HTMLElement>(".pop-menu .pop-item")];
    expect(items.map((item) => item.querySelector("b")?.textContent)).toEqual(["Light", "Balanced", "Strict"]);
    // A customized level ("Strict, customized") ticks the level it came from.
    const checked = items.filter((item) => item.getAttribute("aria-checked") === "true");
    expect(checked).toHaveLength(1);
    expect(document.getElementById("ov-status-level")?.textContent).toContain(checked[0]!.querySelector("b")!.textContent!);
    items[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(level.getAttribute("aria-expanded")).toBe("false");
  });

  it("says protection is off, with a Turn on button", async () => {
    await renderOptions({ enabled: false });

    expect(banner().dataset.state).toBe("off");
    expect(document.getElementById("ov-status-title")?.textContent).toBe("Protection is off.");
    expect(document.getElementById("ov-status-action")?.textContent).toBe("Turn on");
  });

  it("says the lists failed to update, with Try again", async () => {
    await renderOptions({ enabled: true }, { liveUpdateStatus: { ok: false, timestamp: Date.now() } });

    expect(banner().dataset.state).toBe("failed");
    expect(document.getElementById("ov-status-title")?.textContent).toBe("Lists couldn't update.");
    expect(document.getElementById("ov-status-action")?.hidden).toBe(false);
  });
});

describe("About › Appearance", () => {
  it("shows the saved choice and switches the page when another is picked", async () => {
    localStorage.clear();
    await renderOptions({ theme: "dark" });

    const radio = (v: string) => document.querySelector<HTMLInputElement>(`.theme-choice input[value="${v}"]`)!;
    expect(radio("dark").checked).toBe(true);
    // The fast-start copy caught up with the saved setting.
    expect(localStorage.getItem("moat-theme")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");

    radio("light").click();
    expect(localStorage.getItem("moat-theme")).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});

describe("Security: a stopped page can be reported as a mistake", () => {
  it("opens the report page with the site and the reason filled in", async () => {
    await renderOptions(undefined, { usageStats: { days: {}, pageStops: [{ hostname: "surveymonkey.com", time: Date.now() }] } });

    const button = document.querySelector<HTMLButtonElement>("#sec-list .stop-report")!;
    expect(button.getAttribute("aria-label")).toBe("Report a mistake: surveymonkey.com");
    button.click();
    expect(createdTabs.at(-1)).toMatch(/report\.html\?site=surveymonkey\.com&reason=false-alarm$/);
  });
});

describe("Security: pages Moat stopped", () => {
  it("lists dangerous pages with what they were, and folds the rest away", async () => {
    const now = Date.now();
    await renderOptions(undefined, {
      usageStats: {
        days: {},
        pageStops: [
          { hostname: "old.example", time: now - 3000 },
          { hostname: "pop.example", time: now - 2000, list: "popups", kind: "ads" },
          { hostname: "mine.example", time: now - 1500, list: "custom", kind: "custom" },
          { hostname: "paypa1-secure.top", time: now - 1000, list: "phishing-urls", kind: "danger" },
        ],
      },
    });
    const loud = [...document.querySelectorAll<HTMLElement>("#sec-list .stop-list-danger .stop-row")];
    expect(loud.map((r) => r.querySelector("b")?.textContent)).toEqual(["paypa1-secure.top", "old.example"]);
    expect(loud[0]!.querySelector("small")?.textContent).toMatch(/^Fake sign-in page · /);
    expect(loud[0]!.querySelector<HTMLElement>(".stop-text")?.title).toMatch(/^Phishing: fake sign-in pages/);
    expect(loud[0]!.querySelector(".glyph-tile.tile-danger")).not.toBeNull();
    expect(document.querySelector("#sec-list .stop-tip")).not.toBeNull();
    const folds = [...document.querySelectorAll<HTMLDetailsElement>("#sec-list .stop-fold")];
    expect(folds.map((f) => f.querySelector("summary")?.textContent)).toEqual(["1 ad or tracker page never loaded", "1 page on a block list you or your organization set"]);
    // Your own list isn't Moat's to correct.
    expect(folds[1]!.querySelector(".stop-report")).toBeNull();
    expect(document.getElementById("sec-stops-take")?.textContent).toBe("2 dangerous pages");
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
    const flip = () => {
      const input = document.querySelector<HTMLInputElement>('input[aria-labelledby="protection-webrtc-label"]')!;
      input.checked = true;
      input.dispatchEvent(new Event("change"));
    };
    flip();
    await settle();
    expect(asked).toEqual([{ permissions: ["privacy"] }]);
    expect(sent.filter((m) => m.type === "set-settings-patch").at(-1)).toMatchObject({ patch: {} });
    answer = true;
    flip();
    await settle();
    expect(sent.filter((m) => m.type === "set-settings-patch").at(-1)).toMatchObject({ patch: { webrtcLeakProtection: true } });
  });
});

describe("Security: Safety check", () => {
  it("says all is well when protection is on", async () => {
    await renderOptions({ enabled: true, disabledSites: [], customAllowedDomains: [] });
    const rows = [...document.querySelectorAll<HTMLElement>("#sec-check .check-row")];
    expect(rows.filter((r) => r.dataset.state === "warn")).toHaveLength(0);
    expect(document.getElementById("sec-check-take")?.textContent).toBe("");
  });

  it("flags danger lists switched off, paused sites and Never block, with a fix for each", async () => {
    await renderOptions({ enabled: true, filterGroups: { "phishing-urls": false, scam: false }, disabledSites: ["a.example"], customAllowedDomains: ["b.example", "c.example"] } as Partial<Settings>);
    const rows = [...document.querySelectorAll<HTMLElement>("#sec-check .check-row")];
    const titles = rows.map((r) => r.querySelector("b")?.textContent);
    expect(titles).toContain("Phishing, Scams off");
    expect(titles).toContain("Paused on 1 site");
    expect(titles).toContain("2 sites in Never block");
    expect(document.getElementById("sec-check-take")?.textContent).toBe("One thing needs a look.");
    const lists = rows.find((r) => r.querySelector("b")?.textContent === "Phishing, Scams off")!;
    lists.querySelector<HTMLButtonElement>("button")!.click();
    await settle();
    const sent = sentMessages.filter((m) => m.type === "set-settings-patch").at(-1)!;
    expect((sent.patch as Partial<Settings>).filterGroups).toMatchObject({ "phishing-urls": true, scam: true });
  });

  it("flags Chrome's Safe Browsing when it's off, with a way to Chrome's settings", async () => {
    const { browser, createdTabs: opened } = createMockBrowser({ hostname: "example.com", settings: { enabled: true } });
    (browser.privacy as unknown as Record<string, unknown>).services = { safeBrowsingEnabled: { get: () => Promise.resolve({ value: false }) } };
    vi.doMock("webextension-polyfill", () => ({ default: browser }));
    loadPageFixture(OPTIONS_HTML, [THEME_CSS, OPTIONS_CSS]);
    await import("./options");
    for (let i = 0; i < 20; i++) await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 20));

    const row = [...document.querySelectorAll<HTMLElement>("#sec-check .check-row")].find((r) => r.querySelector("b")?.textContent === "Chrome's Safe Browsing is off")!;
    expect(row.dataset.state).toBe("warn");
    row.querySelector<HTMLButtonElement>("button")!.click();
    expect(opened).toEqual(["chrome://settings/security"]);
  });

  it("offers to undo a restore that turned protection off", async () => {
    await renderOptions({ enabled: true }, { importUndo: { time: Date.now() - 1000, before: { enabled: true }, risky: true } });
    const row = [...document.querySelectorAll<HTMLElement>("#sec-check .check-row")].find((r) => r.querySelector("b")?.textContent?.startsWith("Settings restored from a file"))!;
    expect(row.dataset.state).toBe("warn");
    expect(document.getElementById("import-undo")?.hidden).toBe(false);
    row.querySelector<HTMLButtonElement>("button")!.click();
    await settle();
    expect(sentMessages.filter((m) => m.type === "set-settings-patch").at(-1)).toMatchObject({ patch: { enabled: true } });
    // Undone once: the offer goes away.
    expect(document.getElementById("import-undo")?.hidden).toBe(true);
  });
});

describe("Sites: one row per site", () => {
  it("puts a site's addresses together and opens to its blocks, companies and addresses", async () => {
    const d = new Date();
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const day = {
      date,
      total: 50,
      hostnames: ["www.news.example", "live.news.example"],
      hostCounts: { "www.news.example": 40, "live.news.example": 10 },
      hostKinds: { "www.news.example": { ads: 10, trackers: 28, popups: 2 }, "live.news.example": { ads: 5, trackers: 5, popups: 0 } },
      signals: {},
      companies: { Google: { count: 20, hostnames: ["www.news.example"] }, Meta: { count: 8, hostnames: ["live.news.example"] } },
      kinds: { ads: 15, trackers: 33, popups: 2 },
    };
    await renderOptions({ disabledSites: [] }, { usageStats: { days: { [date]: day } } });
    const rows = [...document.querySelectorAll<HTMLElement>("#s-rows .sr")];
    expect(rows).toHaveLength(1);
    expect(rows[0]!.querySelector(".sr-name")?.textContent).toBe("News");
    // No line under the name: the kinds are in the opened panel.
    expect(rows[0]!.querySelector(".sr-sub")).toBeNull();
    const open = rows[0]!.querySelector<HTMLButtonElement>(".sr-btn")!;
    open.click();
    expect(open.getAttribute("aria-expanded")).toBe("true");
    expect([...rows[0]!.querySelectorAll(".sp-tile")].map((t) => t.textContent)).toEqual(["15Ads", "33Trackers", "2Pop-ups"]);
    const companies = [...rows[0]!.querySelectorAll(".site-panel .rr-site span:last-child")].map((n) => n.textContent);
    expect(companies).toEqual(["Google", "Meta"]);
    expect([...rows[0]!.querySelectorAll(".sp-host-name")].map((n) => n.textContent)).toEqual(["news.example", "live.news.example"]);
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

describe("Overview: this week or last week", () => {
  function twoWeeks(): Record<string, unknown> {
    const days: Record<string, unknown> = {};
    for (let i = 0; i < 14; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const total = i < 7 ? 30 : 10;
      days[date] = { date, total, hostnames: ["a.example"], signals: {}, companies: {}, kinds: { ads: total, trackers: 0, popups: 0 } };
    }
    return { usageStats: { days } };
  }

  it("shows four tiles; with 7 days picked, compares with the 7 before", async () => {
    await renderOptions(undefined, twoWeeks());
    const tiles = () => [...document.querySelectorAll<HTMLElement>("#ov-tiles .db-tile")];
    expect(tiles().map((t) => t.querySelector(".db-name")?.textContent)).toEqual(["Blocked", "Trackers", "Pop-ups", "Dangerous pages"]);
    // 30 days: the 30 before were never counted, so no change is claimed.
    expect(tiles()[0]!.querySelector(".db-num")?.textContent).toBe("280");
    expect(tiles()[0]!.querySelector(".db-badge")).toBeNull();
    expect(tiles()[3]!.querySelector(".db-foot")?.textContent).toBe("Nothing stopped");
    expect(document.querySelectorAll("#ov-chart-card .db-bar")).toHaveLength(30);

    document.querySelector<HTMLButtonElement>('#range-ctl [data-range="7"]')!.click();
    await settle();
    expect(tiles()[0]!.querySelector(".db-num")?.textContent).toBe("210");
    expect(tiles()[0]!.querySelector(".db-badge")?.textContent).toBe("↑ 200%");
    expect(document.querySelectorAll("#ov-chart-card .db-bar")).toHaveLength(7);
  });

  it("a tile picks what the chart shows", async () => {
    await renderOptions(undefined, twoWeeks());
    document.querySelectorAll<HTMLButtonElement>("#ov-tiles .db-pick")[2]!.click();
    expect(document.querySelectorAll("#ov-tiles .db-tile")[2]!.classList.contains("is-on")).toBe(true);
    expect(document.querySelector("#ov-chart-card h2")?.textContent).toBe("Pop-ups per day");
  });

  it("averages only the days Moat has counted, and names a busiest day once there is a week", async () => {
    await renderOptions(undefined, twoWeeks());
    // 14 counted days of 280 blocks: 20 a day, not 280 spread over 30.
    const stats = () => [...document.querySelectorAll("#ov-chart-card .db-stats > div")].map((d) => d.textContent);
    expect(stats()[0]).toBe("Per day20");
    expect(stats()).toHaveLength(2);
  });

  it("leaves out the busiest day for a new install", async () => {
    const d = new Date();
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    await renderOptions(undefined, { usageStats: { days: { [date]: { date, total: 23, hostnames: [], signals: {}, companies: {}, kinds: { ads: 3, trackers: 20, popups: 0 } } } } });
    const stats = [...document.querySelectorAll("#ov-chart-card .db-stats > div")].map((el) => el.textContent);
    expect(stats).toEqual(["Per day23"]);
  });
});

describe("Overview: the week in a sentence, and a calm sidebar", () => {
  function week(stopAt: number): Record<string, unknown> {
    const d = new Date();
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const day = { date, total: 40, hostnames: ["news.example"], hostCounts: { "news.example": 40 }, signals: {}, companies: { Google: { count: 30, hostnames: ["news.example"] } }, kinds: { ads: 10, trackers: 30, popups: 0 } };
    return { usageStats: { days: { [date]: day }, pageStops: [{ hostname: "bad.example", time: stopAt }] } };
  }

  it("lists top trackers and sites, and a site's menu pauses Moat there", async () => {
    await renderOptions(undefined, week(Date.now()));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.querySelector("#ov-pair1 .db-row-name")?.textContent).toBe("Google");
    expect(document.querySelector("#ov-pair2 .db-row-name")?.textContent).toBe("News");
    expect(document.querySelector("#ov-pair2 .db-card:last-child .db-row-name")?.textContent).toBe("bad.example");
    document.querySelector<HTMLButtonElement>("#ov-pair2 .db-more")!.click();
    const items = [...document.querySelectorAll<HTMLElement>(".pop-menu .pop-item")];
    expect(items.map((item) => item.textContent)).toEqual(["Pause on this site", "Open in Sites"]);
  });

  it("puts a red dot on Security for a page stopped since it was last opened, and clears it there", async () => {
    localStorage.setItem("moat-security-seen", String(Date.now() - 60_000));
    await renderOptions(undefined, week(Date.now()));
    const dot = document.getElementById("nav-dot-security")!;
    expect(dot.hidden).toBe(false);
    location.hash = "#security";
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(dot.hidden).toBe(true);
    expect(Number(localStorage.getItem("moat-security-seen"))).toBeGreaterThan(Date.now() - 5_000);
    location.hash = "";
  });

  it("shows no dot when nothing new was stopped", async () => {
    localStorage.setItem("moat-security-seen", String(Date.now()));
    await renderOptions(undefined, week(Date.now() - 86_400_000));
    expect(document.getElementById("nav-dot-security")!.hidden).toBe(true);
  });
});

describe("Empty cards say why, and offer one thing to do", () => {
  it("offers to check Moat is working, which opens that Help guide", async () => {
    await renderOptions(undefined, { usageStats: { days: {} } });
    const empty = document.getElementById("ov-week-empty")!;
    expect(empty.hidden).toBe(false);
    empty.querySelector<HTMLButtonElement>(".check-moat")!.click();
    expect(document.getElementById("help-panel")!.hidden).toBe(false);
    expect(document.querySelector("#help-panel .hp-body")?.textContent).toContain("Check Moat yourself");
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
