// @vitest-environment jsdom
//
// Renders the real welcome.html + welcome.ts against a mocked browser, the
// same way popup.render.test.ts does for the popup: no crash, no invisible
// text, the questions save, and both buttons close the tab.
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockBrowser } from "../shared/mockExtensionBrowser";
import type { Settings } from "../types";
import { loadPageFixture } from "../shared/loadPageFixture";
import { findInvisibleText } from "../shared/findInvisibleText";

const WELCOME_HTML = join(__dirname, "welcome.html");
const THEME_CSS = join(__dirname, "..", "ui", "theme.css");

vi.setConfig({ testTimeout: 20_000 });

let caughtErrors: unknown[] = [];
const removeTab = vi.fn(() => Promise.resolve());

beforeEach(() => {
  vi.resetModules();
  caughtErrors = [];
  removeTab.mockClear();
  window.addEventListener("error", (e) => caughtErrors.push(e.error ?? e.message));
  window.addEventListener("unhandledrejection", (e) => caughtErrors.push(e.reason));
});

afterEach(() => {
  vi.doUnmock("webextension-polyfill");
});

async function settle(): Promise<void> {
  for (let i = 0; i < 20; i++) await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 20));
}

let mock: ReturnType<typeof createMockBrowser>;
let opened = 0;

async function renderWelcome() {
  mock = createMockBrowser();
  opened = 0;
  const browser = {
    ...mock.browser,
    runtime: { ...mock.browser.runtime, openOptionsPage: () => (opened++, Promise.resolve()) },
    tabs: { ...mock.browser.tabs, getCurrent: () => Promise.resolve({ id: 7 }), remove: removeTab },
  };
  vi.doMock("webextension-polyfill", () => ({ default: browser }));
  loadPageFixture(WELCOME_HTML, [THEME_CSS]);
  await import("./welcome");
  await settle();
  return mock.storageLocalData;
}

describe("welcome.html (first-run, one screen)", () => {
  it("renders without errors or invisible text", async () => {
    await renderWelcome();
    expect(caughtErrors).toEqual([]);
    expect(findInvisibleText(document.body)).toEqual([]);
    expect(document.querySelector("h1")?.textContent).toBe("Moat is already on");
    expect(document.querySelectorAll("[data-answer]")).toHaveLength(1);
  });

  it("shows the current level and saves a pick", async () => {
    await renderWelcome();
    const checkedLevel = () => document.querySelector<HTMLElement>('.level-card[aria-checked="true"]')?.dataset.level;
    // The shared mock is a changed level closest to Strict, so Strict shows.
    expect(checkedLevel()).toBe("strict");
    expect(document.getElementById("level-saved")?.hidden).toBe(true);
    document.querySelector<HTMLButtonElement>('.level-card[data-level="lite"]')!.click();
    await settle();
    expect(checkedLevel()).toBe("lite");
    expect(document.getElementById("level-saved")?.hidden).toBe(false);
  });

  it("keeps the device disguise off for people who get bot checks", async () => {
    await renderWelcome();
    document.querySelector<HTMLButtonElement>('[data-answer="botChecks"] [data-value="yes"]')!.click();
    await settle();
    const patch = mock.sentMessages.filter((m) => m.type === "set-settings-patch").at(-1)?.patch as Partial<Settings>;
    expect(patch).toMatchObject({ fingerprintResistance: false, blockThirdPartyCookies: false });
    expect(document.querySelector('[data-answer="botChecks"] [data-value="yes"]')?.getAttribute("aria-pressed")).toBe("true");
  });

  it("Start browsing marks onboarding seen and closes its own tab", async () => {
    const storage = await renderWelcome();
    (document.getElementById("next") as HTMLButtonElement).click();
    await settle();
    expect((storage.uiState as { hasSeenOnboarding?: boolean }).hasSeenOnboarding).toBe(true);
    expect(removeTab).toHaveBeenCalledWith(7);
    expect(opened).toBe(0);
  });

  it("Open Settings opens Settings, then closes the tab", async () => {
    await renderWelcome();
    (document.getElementById("skip") as HTMLButtonElement).click();
    await settle();
    expect(opened).toBe(1);
    expect(removeTab).toHaveBeenCalledWith(7);
  });
});
