// @vitest-environment jsdom
//
// The pop-up guard replaces built-ins in place (window.open, click(),
// dispatchEvent, form submit), so it's installed once per build flavour and
// the tests below share that install. Its pure checks (authPopup,
// frameEscape, clickCatcher) have their own tests; these cover the wiring:
// which calls reach the check, what gets through, and what is reported.
//
// jsdom marks every event a script dispatches as untrusted and has no
// navigator.userActivation, so "the user just clicked" is simulated by
// stubbing userActivation.isActive.
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { BRIDGE_READY_EVENT, POPUP_GUARD_HELLO_EVENT, type GuardBlockReport } from "../types";

// A stand-in for the private channel: jsdom's MessageEvent only takes its own
// MessagePort, and the guard's side only needs postMessage and onmessage.
type StandInPort = { onmessage: ((event: { data: unknown }) => void) | null; postMessage(data: unknown): void };
const reports: GuardBlockReport[] = [];
// The newest install's end of the channel, where the bridge sends config.
let latestPort: StandInPort | null = null;
class StandInChannel {
  port1: StandInPort = { onmessage: null, postMessage: (data) => reports.push(data as GuardBlockReport) };
  port2 = { label: "bridge end" };
  constructor() {
    latestPort = this.port1;
  }
}
class StandInMessageEvent extends Event {
  ports: unknown[];
  constructor(type: string, init: EventInit & { ports?: unknown[] } = {}) {
    super(type, init);
    this.ports = init.ports ?? [];
  }
}

const nativeOpen = vi.fn(() => ({ closed: false }) as unknown as Window);
const nativeSubmit = vi.fn();
const nativeRequestSubmit = vi.fn();
window.open = nativeOpen as unknown as typeof window.open;
HTMLFormElement.prototype.submit = nativeSubmit;
HTMLFormElement.prototype.requestSubmit = nativeRequestSubmit;
const originalClick = HTMLElement.prototype.click;
const originalDispatch = EventTarget.prototype.dispatchEvent;

let userActive = false;
Object.defineProperty(navigator, "userActivation", { configurable: true, get: () => ({ isActive: userActive }) });

vi.stubGlobal("MessageChannel", StandInChannel);
vi.stubGlobal("MessageEvent", StandInMessageEvent);

/** Loads one build of the guard. Returns its end of the channel once the
 * bridge has taken the hello (or null if no hello came). */
async function loadGuard(framesOnly: boolean): Promise<StandInPort | null> {
  vi.resetModules();
  vi.stubGlobal("__MOAT_FRAMES_ONLY__", framesOnly);
  vi.stubGlobal("__MOAT_POPUP_SITES__", []);
  let bridgeEnd: unknown = null;
  const takeHello = (event: Event) => {
    bridgeEnd = (event as StandInMessageEvent).ports[0];
    event.preventDefault();
  };
  document.addEventListener(POPUP_GUARD_HELLO_EVENT, takeHello);
  const before = reports.length;
  await import("./mainWorldGuard");
  document.removeEventListener(POPUP_GUARD_HELLO_EVENT, takeHello);
  reports.length = before;
  return bridgeEnd ? guardPort() : null;
}

function guardPort(): StandInPort {
  return latestPort!;
}

function setDisabled(disabled: boolean): void {
  guardPort().onmessage?.({ data: { disabled } });
}

function newTabLink(href = "https://ads.example/landing"): HTMLAnchorElement {
  const link = document.createElement("a");
  link.href = href;
  link.target = "_blank";
  return link;
}

afterEach(() => {
  userActive = false;
  reports.length = 0;
  nativeOpen.mockClear();
  nativeSubmit.mockClear();
  nativeRequestSubmit.mockClear();
  document.body.replaceChildren();
});

describe("main-world-frame-guard build in the top page", () => {
  it("replaces nothing, so bot checks on the page find only built-ins", async () => {
    const port = await loadGuard(true);
    expect(port).toBeNull(); // never installed, never said hello
    expect(window.open).toBe(nativeOpen);
    expect(HTMLElement.prototype.click).toBe(originalClick);
    expect(EventTarget.prototype.dispatchEvent).toBe(originalDispatch);
    expect(HTMLFormElement.prototype.submit).toBe(nativeSubmit);
  });
});

describe("main-world-guard build", () => {
  beforeAll(async () => {
    const port = await loadGuard(false);
    expect(port).not.toBeNull();
  });

  it("replaces the built-ins it guards", () => {
    expect(window.open).not.toBe(nativeOpen);
    expect(HTMLElement.prototype.click).not.toBe(originalClick);
    expect(EventTarget.prototype.dispatchEvent).not.toBe(originalDispatch);
    expect(HTMLFormElement.prototype.submit).not.toBe(nativeSubmit);
    expect(HTMLFormElement.prototype.requestSubmit).not.toBe(nativeRequestSubmit);
  });

  describe("window.open", () => {
    it("blocks a pop-up with no click behind it and reports it", () => {
      expect(window.open("https://ads.example/pop")).toBeNull();
      expect(nativeOpen).not.toHaveBeenCalled();
      expect(reports).toEqual([{ kind: "window-open", url: "https://ads.example/pop", clicked: false }]);
    });

    it("lets a pop-up through right after a click", () => {
      userActive = true;
      expect(window.open("https://example.com/share")).not.toBeNull();
      expect(nativeOpen).toHaveBeenCalledWith("https://example.com/share");
      expect(reports).toEqual([]);
    });

    it("reports a URL object by its href", () => {
      window.open(new URL("https://ads.example/obj"));
      expect(reports[0]?.url).toBe("https://ads.example/obj");
    });

    it("lets everything through once the bridge says Moat is paused here, and blocks again after", () => {
      setDisabled(true);
      expect(window.open("https://ads.example/pop")).not.toBeNull();
      expect(reports).toEqual([]);
      setDisabled(false);
      expect(window.open("https://ads.example/pop")).toBeNull();
      expect(reports).toHaveLength(1);
    });

    it("ignores a config message without a boolean", () => {
      guardPort().onmessage?.({ data: { disabled: "yes" } });
      expect(window.open("https://ads.example/pop")).toBeNull();
    });
  });

  describe("script clicks", () => {
    it("blocks a script click on a new-tab link that was never added to the page", () => {
      const link = newTabLink();
      const seen = vi.fn();
      link.addEventListener("click", seen);
      link.click();
      expect(seen).not.toHaveBeenCalled();
      expect(reports).toEqual([{ kind: "synthetic-click", url: "https://ads.example/landing", clicked: false }]);
    });

    it("blocks a script click on a new-tab link inside a shadow root", () => {
      const host = document.createElement("div");
      document.body.append(host);
      const link = newTabLink();
      host.attachShadow({ mode: "closed" }).append(link);
      const seen = vi.fn();
      link.addEventListener("click", seen);
      link.click();
      expect(seen).not.toHaveBeenCalled();
      expect(reports).toHaveLength(1);
    });

    it("stops a script click on a new-tab link in the page at the capture listener", () => {
      const link = newTabLink();
      document.body.append(link);
      const seen = vi.fn();
      link.addEventListener("click", seen);
      link.click();
      expect(seen).not.toHaveBeenCalled();
      expect(reports).toEqual([{ kind: "synthetic-click", url: "https://ads.example/landing", clicked: false }]);
    });

    it("blocks dispatchEvent of a click on an unseen new-tab link", () => {
      const link = newTabLink();
      expect(link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))).toBe(false);
      expect(reports).toHaveLength(1);
    });

    it("leaves other events and other elements alone", () => {
      const link = newTabLink();
      const hovered = vi.fn();
      link.addEventListener("mouseover", hovered);
      expect(link.dispatchEvent(new MouseEvent("mouseover"))).toBe(true);
      expect(hovered).toHaveBeenCalledTimes(1);

      const button = document.createElement("button");
      const clicked = vi.fn();
      button.addEventListener("click", clicked);
      button.click();
      expect(clicked).toHaveBeenCalledTimes(1);
      expect(reports).toEqual([]);
    });

    it("lets a same-tab link and a download link through", () => {
      for (const link of [Object.assign(document.createElement("a"), { href: "https://example.com/" }), newTabLink()]) {
        if (link.target === "_blank") link.setAttribute("download", "");
        const seen = vi.fn((event: Event) => event.preventDefault()); // keep jsdom from navigating
        link.addEventListener("click", seen);
        link.click();
        expect(seen).toHaveBeenCalledTimes(1);
      }
      expect(reports).toEqual([]);
    });

    it("lets a script click on an unseen new-tab link through right after a real click", () => {
      userActive = true;
      const link = newTabLink("https://example.com/doc");
      const seen = vi.fn((event: Event) => event.preventDefault());
      link.addEventListener("click", seen);
      link.click();
      expect(seen).toHaveBeenCalledTimes(1);
      expect(reports).toEqual([]);
    });

    it("blocks a script click on a submit button whose form opens a new tab", () => {
      const form = document.createElement("form");
      form.action = "https://ads.example/form";
      form.target = "_blank";
      const button = document.createElement("button");
      button.type = "submit";
      form.append(button);
      // jsdom has no formAction; Chrome returns the form's action here.
      Object.defineProperty(button, "formAction", { value: form.action });
      button.click();
      expect(reports).toEqual([{ kind: "synthetic-click", url: "https://ads.example/form", clicked: false }]);
    });
  });

  describe("form submits", () => {
    function form(target: string): HTMLFormElement {
      const element = document.createElement("form");
      element.action = "https://ads.example/post";
      element.target = target;
      return element;
    }

    it("blocks submit() to a new tab with no click behind it", () => {
      form("_blank").submit();
      expect(nativeSubmit).not.toHaveBeenCalled();
      expect(reports).toEqual([{ kind: "window-open", url: "https://ads.example/post", clicked: false }]);
    });

    it("lets submit() to the same tab through", () => {
      form("").submit();
      expect(nativeSubmit).toHaveBeenCalledTimes(1);
      expect(reports).toEqual([]);
    });

    it("checks requestSubmit() against the submitter's formtarget", () => {
      const element = form("");
      const submitter = document.createElement("button");
      submitter.setAttribute("formtarget", "_blank");
      element.append(submitter);
      element.requestSubmit(submitter);
      expect(nativeRequestSubmit).not.toHaveBeenCalled();
      expect(reports).toHaveLength(1);

      element.requestSubmit();
      expect(nativeRequestSubmit).toHaveBeenCalledTimes(1);
    });

    it("lets a new-tab submit through right after a click", () => {
      userActive = true;
      form("_blank").submit();
      expect(nativeSubmit).toHaveBeenCalledTimes(1);
    });
  });

  describe("same-origin frames", () => {
    it("guards a frame's own window.open the moment the page reaches into it", () => {
      const frame = document.createElement("iframe");
      document.body.append(frame);
      const child = frame.contentWindow!;
      expect(child.open("https://ads.example/via-frame")).toBeNull();
      expect(reports).toEqual([{ kind: "window-open", url: "https://ads.example/via-frame", clicked: false }]);
    });

    it("guards it through contentDocument too", () => {
      const frame = document.createElement("iframe");
      document.body.append(frame);
      const child = frame.contentDocument!.defaultView!;
      expect(child.open("https://ads.example/via-doc")).toBeNull();
      expect(reports).toHaveLength(1);
    });
  });
});

describe("hello to the bridge", () => {
  it("says hello again when the bridge loads second, and only once", async () => {
    vi.resetModules();
    vi.stubGlobal("__MOAT_FRAMES_ONLY__", false);
    vi.stubGlobal("__MOAT_POPUP_SITES__", []);
    await import("./mainWorldGuard"); // nobody takes this first hello

    const hellos: Event[] = [];
    const take = (event: Event) => {
      hellos.push(event);
      event.preventDefault();
    };
    document.addEventListener(POPUP_GUARD_HELLO_EVENT, take);
    document.dispatchEvent(new Event(BRIDGE_READY_EVENT));
    document.dispatchEvent(new Event(BRIDGE_READY_EVENT)); // a page faking it later gets nothing
    document.removeEventListener(POPUP_GUARD_HELLO_EVENT, take);

    expect(hellos).toHaveLength(1);
    expect((hellos[0] as StandInMessageEvent).ports).toEqual([{ label: "bridge end" }]);
  });
});
