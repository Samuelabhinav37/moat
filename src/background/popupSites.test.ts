import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("webextension-polyfill", () => ({ default: { runtime: { getURL: (p: string) => `chrome-extension://moat/${p}` } } }));

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => ["putlocker.to"] })));
});

describe("frameHasGuard", () => {
  it("is true for a listed site's frames and for a frame from another site", async () => {
    const { frameHasGuard } = await import("./popupSites");
    expect(await frameHasGuard("www.putlocker.to", "www.putlocker.to")).toBe(true);
    expect(await frameHasGuard("ads.adnet.example", "news.example")).toBe(true);
  });

  it("is false for an unlisted page and its own frames, or a frame with no host", async () => {
    const { frameHasGuard } = await import("./popupSites");
    expect(await frameHasGuard("news.example", "news.example")).toBe(false);
    expect(await frameHasGuard("cdn.news.example", "news.example")).toBe(false);
    expect(await frameHasGuard("", "news.example")).toBe(false);
  });

  it("treats an unreadable list as empty", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("gone"); }));
    const { frameHasGuard, loadPopupSites } = await import("./popupSites");
    expect(await loadPopupSites()).toBeNull();
    expect(await frameHasGuard("www.putlocker.to", "www.putlocker.to")).toBe(false);
  });
});
