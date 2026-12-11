// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { KAI_THEME_CACHE_KEY, applyTheme, resolveTheme } from "./theme";

describe("resolveTheme", () => {
  it("uses a picked theme as is", () => {
    expect(resolveTheme("light", false)).toBe("light");
    expect(resolveTheme("dark", true)).toBe("dark");
  });

  it("follows the device for System, or when nothing was picked", () => {
    expect(resolveTheme("system", true)).toBe("light");
    expect(resolveTheme(null, false)).toBe("dark");
    expect(resolveTheme("nonsense", true)).toBe("light");
  });
});

describe("applyTheme", () => {
  it("sets data-theme on <html>", () => {
    applyTheme("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    applyTheme("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});

describe("Kai theme", () => {
  it("puts Kai's stand and outfit on <html>, and the night stand is always dark", () => {
    const root = document.documentElement;
    localStorage.removeItem(KAI_THEME_CACHE_KEY);
    applyTheme("light");
    expect([root.dataset.kaiStand, root.dataset.kaiLook]).toEqual(["plain", "plain"]);
    localStorage.setItem(KAI_THEME_CACHE_KEY, JSON.stringify({ stand: "meadow", look: "cowboy" }));
    applyTheme("light");
    expect([root.dataset.kaiStand, root.dataset.kaiLook, root.dataset.theme]).toEqual(["meadow", "cowboy", "light"]);
    localStorage.setItem(KAI_THEME_CACHE_KEY, JSON.stringify({ stand: "night", look: "ninja" }));
    applyTheme("light");
    expect(root.dataset.theme).toBe("dark");
    localStorage.setItem(KAI_THEME_CACHE_KEY, "not json");
    applyTheme("light");
    expect([root.dataset.kaiStand, root.dataset.theme]).toEqual(["plain", "light"]);
    localStorage.removeItem(KAI_THEME_CACHE_KEY);
  });
});
