// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";

const sendMessage = vi.fn().mockResolvedValue(undefined);
vi.mock("webextension-polyfill", () => ({
  default: { i18n: { getMessage: () => "" }, runtime: { sendMessage, onMessage: { addListener: () => {} } } },
}));

const { showPopupNotice } = await import("./popupNotice");

describe("popup notice", () => {
  // The root is closed, so the test reaches it the way Chrome's own tools
  // would not: by catching attachShadow.
  const roots: ShadowRoot[] = [];
  const attach = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (init) {
    const root = attach.call(this, init);
    roots.push(root);
    return root;
  };

  let clickHandler: ((event: MouseEvent) => void) | undefined;
  const listen = HTMLButtonElement.prototype.addEventListener;
  HTMLButtonElement.prototype.addEventListener = function (type: string, handler: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) {
    if (type === "click") clickHandler = handler as (event: MouseEvent) => void;
    listen.call(this, type, handler, options);
  };

  it("shows once, ignores a scripted click, and allows on a real one", () => {
    showPopupNotice("https://share.example/x");
    showPopupNotice("https://share.example/y");
    expect(roots).toHaveLength(1);
    const root = roots[0]!;
    expect(root.querySelector("span")!.textContent).toBe("Pop-up blocked");
    expect(root.querySelector("svg")).not.toBeNull();
    const allow = root.querySelector("button")!;

    allow.click(); // untrusted, as a page's script would make it
    expect(sendMessage).not.toHaveBeenCalled();

    // jsdom can't make a trusted event, so call the handler with one.
    clickHandler!({ isTrusted: true } as MouseEvent);
    expect(sendMessage).toHaveBeenCalledWith({ type: "allow-popups", url: "https://share.example/x" });
    expect(root.querySelector("span")!.textContent).toBe("Pop-ups allowed here");
  });
});
