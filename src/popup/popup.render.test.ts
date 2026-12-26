// @vitest-environment jsdom
//
// Renders the REAL popup.html + popup.ts (not a hand-copied approximation)
// against a mocked webextension-polyfill, then checks for exactly the two
// bug classes v0.11.89 shipped: a crash during render, and text that's
// practically invisible against its own background. This is a deliberate,
// narrow exception to popup.ts's own "not unit-tested, it imports
// webextension-polyfill directly" convention -- that convention is about
// full behavioral testing, not about leaving this class of bug with zero
// automated coverage. See findInvisibleText.ts's own header for why.
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockBrowser, type MockBrowserOptions } from "../shared/mockExtensionBrowser";
import { loadPageFixture } from "../shared/loadPageFixture";
import { findInvisibleText } from "../shared/findInvisibleText";

const POPUP_HTML = join(__dirname, "popup.html");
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

let sentMessages: Record<string, unknown>[] = [];
let reloadedTabs: number[] = [];

async function renderPopup(hostname = "nytimes.com", siteDisabled = false, settings: MockBrowserOptions["settings"] = {}): Promise<void> {
  const mock = createMockBrowser({ hostname, siteDisabled, settings });
  const { browser } = mock;
  sentMessages = mock.sentMessages;
  reloadedTabs = mock.reloadedTabs;
  vi.doMock("webextension-polyfill", () => ({ default: browser }));
  loadPageFixture(POPUP_HTML, [THEME_CSS]);
  await import("./popup");
  // Let the async render()/renderUiNotices()/renderSiteOverrides() chains
  // (each a real network of awaited sendMessage/storage calls) settle.
  for (let i = 0; i < 20; i++) await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 20));
}

describe("popup.html render", () => {
  it("names the site and shows the count as plain words, with no counts screen, site settings or check-in", async () => {
    await renderPopup("www.nytimes.com");
    expect(document.getElementById("hostname")!.textContent).toBe("The New York Times");
    expect(document.getElementById("count")?.textContent).toBe("12");
    for (const id of ["stats", "site-overrides", "checkin-card", "fresh-start-button"]) expect(document.getElementById(id), id).toBeNull();
    expect(document.getElementById("count-toggle")!.tagName).toBe("P");
  });

  it("on a browser page, says Moat doesn't run there and offers nothing to act on", async () => {
    // hostnameOf gives "" for chrome://, about: and extension pages.
    await renderPopup("");
    expect(document.getElementById("headline")!.textContent).toBe("Open a website");
    expect(document.getElementById("site-action")!.hidden).toBe(true);
    // Nothing is protected on a browser page.
    expect(document.getElementById("site-state")!.hidden).toBe(true);
    expect(caughtErrors).toEqual([]);
  });

  it("on a blocked fake sign-in, says so and offers only Allow here", async () => {
    const mock = createMockBrowser({ hostname: "paypal-help.weebly.com", signInBlocked: true });
    vi.spyOn(window, "close").mockImplementation(() => {});
    vi.doMock("webextension-polyfill", () => ({ default: mock.browser }));
    loadPageFixture(POPUP_HTML, [THEME_CSS]);
    await import("./popup");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(document.getElementById("headline")!.textContent).toBe("Sign-in blocked");
    const button = document.getElementById("site-action")!;
    expect(button.textContent).toBe("Allow here");
    button.click();
    expect(mock.pageMessages).toEqual(["sign-in-block-status", "allow-sign-in"]);
    // It allows the sign-in; it never pauses Moat.
    expect(mock.sentMessages.some((m) => m.type === "toggle-site")).toBe(false);
  });

  it("offers one button, Pause on this site, and no hide or report panel", async () => {
    await renderPopup("www.nytimes.com");
    for (const id of ["more-open", "more-panel", "start-picker", "report-problem", "report-panel", "reload-page"]) expect(document.getElementById(id), id).toBeNull();
    expect(document.getElementById("site-action")!.textContent).toBe("Pause on this site");
    expect(document.getElementById("site-action")!.classList.contains("solid")).toBe(true);
    expect(document.getElementById("pause-length")!.hidden).toBe(true);
  });

  it("one press pauses the whole site for an hour and reloads the page", async () => {
    await renderPopup("www.nytimes.com");
    const before = Date.now();
    document.getElementById("site-action")!.click();
    // The popup says so at once, before the save settles.
    expect(document.getElementById("paused-text")!.textContent).toBe("Moat is paused on nytimes.com.");
    expect(document.getElementById("site-action")!.textContent).toBe("Turn on");
    expect(document.getElementById("pause-length")!.hidden).toBe(false);
    expect(document.getElementById("pause-length-text")!.textContent).toMatch(/^Back on .+\.$/);
    expect(document.querySelector('#pause-length [aria-pressed="true"]')?.getAttribute("data-length")).toBe("hour");
    await new Promise((r) => setTimeout(r, 0));
    const pause = sentMessages.find((m) => m.type === "toggle-site")!;
    expect(pause).toMatchObject({ hostname: "www.nytimes.com", disabled: true, site: true, from: "popup" });
    expect(pause.until as number).toBeGreaterThanOrEqual(before + 3_600_000);
    expect(pause.until as number).toBeLessThan(before + 3_600_000 + 60_000);
    expect(reloadedTabs).toEqual([1]);
  });

  it("Private is one word, and goes back off when the browser is told no", async () => {
    await renderPopup("www.nytimes.com");
    expect(document.getElementById("private-row")!.textContent!.trim()).toBe("Private");
    const toggle = document.getElementById("private-toggle") as HTMLInputElement;
    toggle.click();
    await new Promise((r) => setTimeout(r, 0));
    expect(sentMessages.filter((m) => m.type === "set-private").map((m) => m.on)).toEqual([true, false]);
    expect([toggle.checked, toggle.disabled]).toEqual([false, false]);
  });

  it("Dark mode saves the choice, and isn't offered while the site is paused", async () => {
    await renderPopup("www.nytimes.com");
    expect(document.querySelector('#dark-row [aria-pressed="true"]')!.textContent).toBe("Off");
    document.querySelector<HTMLButtonElement>('[data-dark="auto"]')!.click();
    expect(document.querySelector('#dark-row [aria-pressed="true"]')!.textContent).toBe("Auto");
    expect(sentMessages.at(-1)).toEqual({ type: "set-settings-patch", patch: { darkMode: "auto" } });
    document.getElementById("site-action")!.click();
    expect(document.getElementById("dark-row")!.hidden).toBe(true);
  });

  it("turning Moat back on reloads the page too", async () => {
    await renderPopup("www.nytimes.com", true, { disabledSites: ["nytimes.com"], pausedUntil: { "nytimes.com": Date.now() + 60_000 } });
    document.getElementById("site-action")!.click();
    await new Promise((r) => setTimeout(r, 0));
    expect(sentMessages.filter((m) => m.type === "toggle-site").at(-1)).toMatchObject({ hostname: "www.nytimes.com", disabled: false, site: true });
    expect(document.getElementById("pause-length")!.hidden).toBe(true);
    expect(document.getElementById("site-action")!.textContent).toBe("Pause on this site");
    expect(reloadedTabs).toEqual([1]);
  });

  it("on an already-paused site, says until when and names what's paused", async () => {
    await renderPopup("www.nytimes.com", true, { disabledSites: ["nytimes.com"], pausedUntil: { "nytimes.com": Date.now() + 30 * 60_000 } });
    await new Promise((r) => setTimeout(r, 0));
    expect(document.getElementById("paused-banner")!.hidden).toBe(false);
    expect(document.getElementById("paused-text")!.textContent).toBe("Moat is paused on nytimes.com.");
    expect(document.getElementById("pause-length")!.hidden).toBe(false);
    expect(document.getElementById("pause-length-text")!.textContent).toMatch(/^Back on .+\.$/);
    expect(document.querySelector('#pause-length [aria-pressed="true"]')?.getAttribute("data-length")).toBe("hour");
    expect(reloadedTabs).toEqual([]);
  });

  it("opened again on a day's pause, marks 1 day", async () => {
    await renderPopup("www.nytimes.com", true, { disabledSites: ["nytimes.com"], pausedUntil: { "nytimes.com": Date.now() + 20 * 60 * 60_000 } });
    await new Promise((r) => setTimeout(r, 0));
    expect(document.querySelector('#pause-length [aria-pressed="true"]')?.getAttribute("data-length")).toBe("day");
  });

  it("a pause with no end says so, with Always marked", async () => {
    await renderPopup("www.nytimes.com", true, { disabledSites: ["www.nytimes.com"] });
    await new Promise((r) => setTimeout(r, 0));
    // Paused in Settings for this one address: the sentence doesn't claim the whole site.
    expect(document.getElementById("paused-text")!.textContent).toBe("Moat is paused on www.nytimes.com.");
    expect(document.getElementById("pause-length-text")!.textContent).toBe("Paused until you turn it on.");
    expect(document.querySelector('#pause-length [aria-pressed="true"]')?.getAttribute("data-length")).toBe("always");
  });

  it("changing how long the pause lasts saves it without reloading the page", async () => {
    await renderPopup("www.nytimes.com", true, { disabledSites: ["nytimes.com"], pausedUntil: { "nytimes.com": Date.now() + 60_000 } });
    await new Promise((r) => setTimeout(r, 0));
    const before = Date.now();
    document.querySelector<HTMLButtonElement>('#pause-length button[data-length="day"]')!.click();
    let last = sentMessages.at(-1)!;
    expect(last).toMatchObject({ type: "toggle-site", hostname: "www.nytimes.com", disabled: true, site: true });
    expect(last.until as number).toBeGreaterThanOrEqual(before + 24 * 3_600_000);
    expect(document.querySelector('#pause-length [aria-pressed="true"]')?.getAttribute("data-length")).toBe("day");

    document.querySelector<HTMLButtonElement>('#pause-length button[data-length="always"]')!.click();
    last = sentMessages.at(-1)!;
    expect(last).toMatchObject({ type: "toggle-site", disabled: true, site: true });
    expect(last.until).toBeUndefined();
    expect(document.getElementById("pause-length-text")!.textContent).toBe("Paused until you turn it on.");
    expect(reloadedTabs).toEqual([]);
  });

  /** The popup with these lists left out for lack of room. */
  async function renderWithDropped(droppedFilterGroups: string[]): Promise<void> {
    const { browser } = createMockBrowser({ hostname: "www.nytimes.com", droppedFilterGroups });
    vi.doMock("webextension-polyfill", () => ({ default: browser }));
    loadPageFixture(POPUP_HTML, [THEME_CSS]);
    await import("./popup");
    for (let i = 0; i < 20; i++) await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 20));
  }

  it("names the lists Chrome had no room for, for ads, trackers and dangerous sites only", async () => {
    await renderWithDropped(["phishing-urls", "ads", "annoyances"]);
    expect(document.getElementById("budget-notice")!.hidden).toBe(false);
    expect(document.getElementById("budget-text")!.textContent).toBe("Some blocking is off: Phishing, Ads.");
  });

  it("says nothing when only an annoyance list is off", async () => {
    await renderWithDropped(["annoyances", "social-widgets"]);
    expect(document.getElementById("budget-notice")!.hidden).toBe(true);
  });

  it("renders without throwing or an unhandled rejection", async () => {
    await renderPopup();
    expect(caughtErrors).toEqual([]);
  });

  it("has no practically-invisible text (the exact v0.11.89 bug class)", async () => {
    await renderPopup();
    // Expand the "Customize for this site" and "By company" disclosures --
    // <details> content is only checked by a real browser's layout when
    // visible, and this is exactly the panel v0.11.89 broke.
    for (const details of document.querySelectorAll("details")) (details as HTMLDetailsElement).open = true;
    const findings = findInvisibleText(document.body);
    expect(findings).toEqual([]);
  });

});
