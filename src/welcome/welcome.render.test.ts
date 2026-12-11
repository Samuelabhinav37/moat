// @vitest-environment jsdom
//
// Renders the real welcome.html + welcome.ts against a mocked browser, the
// same way popup.render.test.ts does for the popup: no crash, no invisible
// text, the Kai picks save, and the last step closes the tab.
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockBrowser } from "../shared/mockExtensionBrowser";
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
  // jsdom has neither; Kai's costumes use both (kaiCostumes.js).
  window.matchMedia = ((query: string) => ({ matches: false, media: query })) as unknown as typeof window.matchMedia;
  Element.prototype.animate = (() => ({})) as unknown as typeof Element.prototype.animate;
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

const click = (sel: string) => document.querySelector<HTMLElement>(sel)!.click();
const visibleStep = () => document.querySelector<HTMLElement>("[data-step]:not([hidden])")?.dataset.step;

describe("welcome.html (make Kai yours, then the tour)", () => {
  it("renders without errors or invisible text", async () => {
    await renderWelcome();
    expect(caughtErrors).toEqual([]);
    expect(findInvisibleText(document.body)).toEqual([]);
    expect(visibleStep()).toBe("hello");
    expect(document.querySelectorAll("#looks .opt")).toHaveLength(12);
    expect(document.querySelectorAll("#stands .opt")).toHaveLength(6);
  });

  it("walks every step and saves the look, stand, mood and name", async () => {
    const storage = await renderWelcome();
    const seen: (string | undefined)[] = [visibleStep()];
    for (let i = 0; i < 8; i++) {
      if (visibleStep() === "look") click('#looks [data-k="pirate"]');
      if (visibleStep() === "stand") click('#stands [data-k="snow"]');
      if (visibleStep() === "mood") click('#moods [data-k="cheeky"]');
      if (visibleStep() === "name") click('#names [data-k="Mochi"]');
      click("#next");
      await settle();
      await new Promise((r) => setTimeout(r, 250));
      seen.push(visibleStep());
    }
    expect(seen).toEqual(["hello", "look", "stand", "mood", "name", "pin", "watch", "break", "done"]);
    expect(storage.kaiStyle).toEqual({ look: "pirate", temper: "cheeky", name: "Mochi", stand: "snow" });
    expect(caughtErrors).toEqual([]);
  });

  it("Skip goes to the last step, and its button marks onboarding seen and closes the tab", async () => {
    const storage = await renderWelcome();
    click("#skip");
    await new Promise((r) => setTimeout(r, 250));
    expect(visibleStep()).toBe("done");
    click("#next");
    await settle();
    expect((storage.uiState as { hasSeenOnboarding?: boolean }).hasSeenOnboarding).toBe(true);
    expect(removeTab).toHaveBeenCalledWith(7);
    expect(opened).toBe(0);
  });
});
