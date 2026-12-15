// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_PAGE, initDashboard, pageFromHash, showPage } from "./dashboard";

beforeEach(() => {
  document.body.innerHTML = `
    <a href="#settings" data-page="settings"></a>
    <section id="home" data-page="overview"></section>
    <section id="settings" data-page="settings"></section>`;
});

const off = (id: string) => document.getElementById(id)!.classList.contains("dash-off");

describe("pageFromHash", () => {
  it("reads a known screen and falls back to Home otherwise", () => {
    expect(pageFromHash("#settings")).toBe("settings");
    expect(pageFromHash("")).toBe(DEFAULT_PAGE);
    expect(pageFromHash("#nope")).toBe(DEFAULT_PAGE);
    expect(DEFAULT_PAGE).toBe("overview");
  });

  it("sends removed screens' links where their content went", () => {
    for (const old of ["#trackers", "#sites", "#security"]) expect(pageFromHash(old)).toBe("overview");
    for (const old of ["#exceptions", "#paused", "#hidden", "#rules", "#about", "#filters"]) expect(pageFromHash(old)).toBe("settings");
  });
});

describe("showPage", () => {
  it("shows one screen and marks the gear on Settings", () => {
    showPage("settings");
    expect([off("home"), off("settings")]).toEqual([true, false]);
    expect(document.documentElement.dataset.page).toBe("settings");
    expect(document.querySelector('[aria-current="page"]')).not.toBeNull();
    showPage("overview");
    expect([off("home"), off("settings")]).toEqual([false, true]);
    expect(document.querySelector('[aria-current="page"]')).toBeNull();
  });
});

describe("initDashboard", () => {
  it("opens the screen in the hash and follows hash changes", () => {
    window.location.hash = "#rules";
    initDashboard(window);
    expect(off("settings")).toBe(false);
    window.location.hash = "#overview";
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(off("home")).toBe(false);
  });
});
