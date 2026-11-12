// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { isClickCatcher } from "./clickCatcher";

function mockRect(el: Element, width: number, height: number): void {
  el.getBoundingClientRect = () =>
    ({ width, height, top: 0, left: 0, right: width, bottom: height, x: 0, y: 0, toJSON() {} }) as DOMRect;
}

function add(tag: string, width: number, height: number, style: Partial<CSSStyleDeclaration> = {}, parent: Element = document.body): HTMLElement {
  const el = document.createElement(tag);
  Object.assign(el.style, style);
  parent.append(el);
  mockRect(el, width, height);
  return el;
}

beforeEach(() => {
  document.body.innerHTML = "";
  Object.defineProperty(window, "innerWidth", { value: 1000, configurable: true });
  Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
});

describe("isClickCatcher", () => {
  it("is false for no target", () => {
    expect(isClickCatcher(null)).toBe(false);
    expect(isClickCatcher(document.createTextNode("hi"))).toBe(false);
  });

  it("is false for a normal button or plain text", () => {
    expect(isClickCatcher(add("button", 120, 36))).toBe(false);
    expect(isClickCatcher(add("p", 600, 20))).toBe(false);
  });

  it("is false for a large element that is visible (a real modal)", () => {
    expect(isClickCatcher(add("div", 1000, 800, { opacity: "1" }))).toBe(false);
  });

  it("is false for a small invisible element", () => {
    expect(isClickCatcher(add("button", 40, 20, { opacity: "0.01" }))).toBe(false);
  });

  it.each([
    ["opacity", { opacity: "0" }],
    ["visibility", { visibility: "hidden" }],
    ["clip", { clip: "rect(0px, 0px, 0px, 0px)" }],
  ])("is true for an invisible full-viewport overlay (%s)", (_name, style) => {
    expect(isClickCatcher(add("div", 1000, 800, style))).toBe(true);
  });

  it("is true for a click inside an invisible full-viewport overlay", () => {
    const overlay = add("div", 1000, 800, { opacity: "0" });
    expect(isClickCatcher(add("span", 10, 10, {}, overlay))).toBe(true);
  });

  it("stops at body", () => {
    mockRect(document.body, 1000, 800);
    document.body.style.opacity = "0";
    expect(isClickCatcher(add("p", 600, 20))).toBe(false);
    document.body.style.opacity = "";
  });
});
