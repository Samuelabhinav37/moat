// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_PAGE, anchorFromHash, initDashboard, isHelpHash, pageFromHash, revealTab, showPage, showTab, tabFromHash } from "./dashboard";

function page(): void {
  document.body.innerHTML = `
    <nav class="dash-nav">
      <a href="#exceptions" data-page="exceptions"><span class="nav-name">Exceptions</span><span class="count" id="nav-count-exceptions" hidden></span></a>
    </nav>
    <a href="#settings" class="top-settings" data-page="settings"><span class="nav-name">Settings</span></a>
    <div class="page-head"><h1 id="page-title"></h1></div>
    <div class="panel" id="main-panel">
      <section class="sec" data-page="settings" data-tab="protection" id="level"><h2>Level</h2></section>
      <section class="sec" data-page="settings" data-tab="protection" id="features"><h2>Annoyances</h2></section>
      <section class="sec" data-page="exceptions" id="tabs"><div class="seg"><span class="pill"></span><button data-tab-btn="paused"></button><button data-tab-btn="hidden"></button><span id="tab-count-paused" hidden></span><span id="tab-count-hidden" hidden></span></div></section>
      <section class="sec" data-page="exceptions" data-tab="paused" id="paused"><h2>Sites you've paused</h2><ul id="site-list"></ul></section>
      <section class="sec" data-page="exceptions" data-tab="hidden" id="hidden"><h2>Things you've hidden</h2><div id="hidden-element-rows"></div><div id="grayscale-element-rows"></div></section>
      <section class="sec" data-page="settings" data-tab="about" id="about"><h2>About</h2><p class="lead">Version and data.</p></section>
    </div>`;
}

const off = (id: string) => document.getElementById(id)!.classList.contains("dash-off");

beforeEach(page);

describe("pageFromHash", () => {
  it("reads a known screen and falls back to the first one otherwise", () => {
    expect(pageFromHash("#exceptions")).toBe("exceptions");
    expect(pageFromHash("settings")).toBe("settings");
    expect(pageFromHash("")).toBe(DEFAULT_PAGE);
    expect(pageFromHash("#nope")).toBe(DEFAULT_PAGE);
    expect(DEFAULT_PAGE).toBe("overview");
  });

  it("sends the removed Trackers, Sites and Security links Home", () => {
    expect(pageFromHash("#trackers")).toBe("overview");
    expect(pageFromHash("#sites")).toBe("overview");
    expect(pageFromHash("#security")).toBe("overview");
  });

  it("sends the old Protection, Backup and About links to their Settings tab", () => {
    expect(pageFromHash("#protection")).toBe("settings");
    expect(tabFromHash("#protection")).toBe("protection");
    expect(pageFromHash("#about")).toBe("settings");
    expect(tabFromHash("#about")).toBe("about");
    expect(tabFromHash("#backup")).toBe("backup");
  });

  it("sends the old Blocking, Privacy and Filter lists links to their card in Settings > Protection", () => {
    expect(pageFromHash("#blocking")).toBe("settings");
    expect(pageFromHash("#filters")).toBe("settings");
    expect(tabFromHash("#filters")).toBe("protection");
    expect(anchorFromHash("#privacy")).toBe("p-privacy");
    expect(anchorFromHash("#filters")).toBe("p-lists");
    expect(anchorFromHash("#paused")).toBeNull();
  });
});

describe("showPage", () => {
  it("shows only the screen's sections and names it in the heading, with no subtitle", () => {
    showTab("settings", "protection");
    expect([off("level"), off("features"), off("paused"), off("hidden")]).toEqual([false, false, true, true]);
    expect(document.getElementById("page-title")!.textContent).toBe("Settings");
    expect(document.querySelector(".page-head p")).toBeNull();
    // The gear in the top bar is marked as the current screen.
    expect(document.querySelector('[aria-current="page"]')!.getAttribute("data-page")).toBe("settings");
    expect(document.getElementById("level")!.classList.contains("dash-first")).toBe(true);
    expect(document.getElementById("level")!.classList.contains("dash-solo")).toBe(false);
  });

  it("shows one Settings tab at a time", () => {
    showTab("settings", "about");
    expect(document.getElementById("about")!.classList.contains("tab-off")).toBe(false);
    expect(document.getElementById("level")!.classList.contains("tab-off")).toBe(true);
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  it("hides a panel with nothing on this screen", () => {
    document.body.insertAdjacentHTML("beforeend", '<div class="panel" id="adv"><section class="sec" data-page="backup"><h2>Backup</h2></section></div>');
    showPage("exceptions");
    expect(off("adv")).toBe(true);
    expect(off("main-panel")).toBe(false);
  });
});

describe("tabs", () => {
  const tabOff = (id: string) => document.getElementById(id)!.classList.contains("tab-off");

  it("opens on the first tab and switches between them", () => {
    showPage("exceptions");
    expect([tabOff("paused"), tabOff("hidden")]).toEqual([false, true]);
    expect(document.querySelector('[data-tab-btn="paused"]')!.getAttribute("aria-selected")).toBe("true");
    showTab("exceptions", "hidden");
    expect([tabOff("paused"), tabOff("hidden")]).toEqual([true, false]);
    expect(document.querySelector('[data-tab-btn="hidden"]')!.getAttribute("aria-selected")).toBe("true");
  });

  it("sends the old Paused, Hidden and rules links to their tab", () => {
    expect(pageFromHash("#hidden")).toBe("exceptions");
    expect(tabFromHash("#rules")).toBe("rules");
    expect(tabFromHash("#sites")).toBeNull();
  });

  it("opens the tab that holds a search result", () => {
    showTab("exceptions", "paused");
    revealTab(document.getElementById("hidden-element-rows")!);
    expect(tabOff("hidden")).toBe(false);
    expect(tabOff("paused")).toBe(true);
  });
});

describe("initDashboard", () => {
  it("opens the screen in the hash and follows hash changes", () => {
    window.location.hash = "#hidden";
    initDashboard(window);
    expect(off("hidden")).toBe(false);
    expect(document.getElementById("hidden")!.classList.contains("tab-off")).toBe(false);
    window.location.hash = "#about";
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(off("about")).toBe(false);
    expect(off("hidden")).toBe(true);
  });
});

describe("help links", () => {
  it("recognizes a link to a Help topic, which isn't a screen", () => {
    expect(isHelpHash("#help/danger")).toBe(true);
    expect(isHelpHash("#help")).toBe(false);
    expect(isHelpHash("#sites")).toBe(false);
  });
});
