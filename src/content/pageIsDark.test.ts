// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { pageIsDark } from "./pageIsDark";

beforeEach(() => {
  document.documentElement.removeAttribute("style");
  document.body.removeAttribute("style");
  document.head.replaceChildren();
});

describe("pageIsDark", () => {
  it("reads the body, then the page behind it", () => {
    expect(pageIsDark()).toBe(false);
    document.documentElement.style.backgroundColor = "rgb(13, 17, 23)";
    expect(pageIsDark()).toBe(true);
    document.body.style.backgroundColor = "rgb(255, 255, 255)";
    expect(pageIsDark()).toBe(false);
  });

  it("measures the page, not Moat's own waiting style, and puts that back", () => {
    const cover = document.createElement("style");
    cover.textContent = "body{background-color:rgb(24, 26, 27)!important}";
    document.head.append(cover);
    document.body.style.backgroundColor = "rgb(255, 255, 255)";
    expect(pageIsDark(cover)).toBe(false);
    expect(cover.textContent).toContain("rgb(24, 26, 27)");
  });
});
