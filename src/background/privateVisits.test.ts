import { beforeEach, describe, expect, it, vi } from "vitest";

const b = vi.hoisted(() => {
  const store: Record<string, unknown> = {};
  return {
    store,
    tabs: [] as { url: string; incognito?: boolean }[],
    history: [] as { url: string; at: number }[],
    granted: true,
    remove: vi.fn(async (..._args: unknown[]) => {}),
    alarm: undefined as number | undefined,
  };
});
vi.mock("webextension-polyfill", () => ({
  default: {
    runtime: {},
    permissions: { contains: async () => b.granted },
    storage: {
      local: {
        get: async (key: string) => (key in b.store ? { [key]: structuredClone(b.store[key]) } : {}),
        set: async (values: object) => void Object.assign(b.store, structuredClone(values)),
        remove: async (key: string) => void delete b.store[key],
      },
    },
    tabs: { query: async () => b.tabs },
    alarms: { create: async (_: string, o: { when: number }) => void (b.alarm = o.when), clear: async () => void (b.alarm = undefined) },
    browsingData: { remove: b.remove },
    history: {
      search: async ({ startTime }: { startTime: number }) => b.history.filter((h) => h.at >= startTime),
      deleteUrl: async ({ url }: { url: string }) => void (b.history = b.history.filter((h) => h.url !== url)),
    },
  },
}));

let mod: typeof import("./privateVisits");
const T = 1_800_000_000_000;
beforeEach(async () => {
  for (const key of Object.keys(b.store)) delete b.store[key];
  Object.assign(b, { tabs: [], history: [], granted: true, alarm: undefined });
  b.remove.mockReset().mockResolvedValue(undefined);
  vi.useFakeTimers({ now: T, toFake: ["Date"] });
  vi.resetModules();
  mod = await import("./privateVisits");
});

describe("private visits", () => {
  it("deletes the visit 30 seconds after the last tab closes, and nothing else", async () => {
    b.history = [
      { url: "https://shop.example.com/old", at: T - 5000 },
      { url: "https://www.example.com/open", at: T - 1000 },
    ];
    b.tabs = [{ url: "https://www.example.com/open" }, { url: "https://other.org/" }];
    expect(await mod.setPrivate("www.example.com", true)).toBe(true);
    await mod.notePrivatePage("https://shop.example.com/cart");
    b.history.push({ url: "https://shop.example.com/cart", at: T + 1 }, { url: "https://other.org/", at: T + 2 }, { url: "https://notexample.com/", at: T + 3 });

    b.tabs = [{ url: "https://other.org/" }];
    await mod.checkPrivateVisits(T + 60_000);
    expect(b.remove).not.toHaveBeenCalled();
    expect(b.alarm).toBe(T + 90_000);

    await mod.checkPrivateVisits(T + 90_000);
    const { origins } = b.remove.mock.calls[0]![0] as { origins: string[] };
    expect(origins).toEqual(expect.arrayContaining(["https://www.example.com", "https://shop.example.com", "https://example.com"]));
    expect(origins.some((o) => o.includes("other.org"))).toBe(false);
    expect(b.history.map((h) => h.url)).toEqual(["https://shop.example.com/old", "https://other.org/", "https://notexample.com/"]);
    // Nothing left that says the site was private.
    expect(JSON.stringify(b.store)).toBe("{}");
    expect(await mod.isPrivate("example.com")).toBe(false);
  });

  it("keeps everything when the tab comes back in time", async () => {
    b.tabs = [{ url: "https://example.com/" }];
    await mod.setPrivate("example.com", true);
    b.tabs = [];
    await mod.checkPrivateVisits(T);
    b.tabs = [{ url: "https://example.com/again" }];
    await mod.checkPrivateVisits(T + 20_000);
    await mod.checkPrivateVisits(T + 40_000);
    expect(b.remove).not.toHaveBeenCalled();
    expect(await mod.isPrivate("www.example.com")).toBe(true);
  });

  it("finishes after the browser was closed before the wait was over", async () => {
    b.tabs = [{ url: "https://example.com/" }];
    await mod.setPrivate("example.com", true);
    b.tabs = [];
    vi.resetModules();
    mod = await import("./privateVisits");
    await mod.checkPrivateVisits(T);
    await mod.checkPrivateVisits(T + 30_000);
    expect(b.remove).toHaveBeenCalledOnce();
  });

  it("switching it off deletes nothing", async () => {
    b.tabs = [{ url: "https://example.com/" }];
    await mod.setPrivate("example.com", true);
    await mod.setPrivate("example.com", false);
    b.tabs = [];
    await mod.checkPrivateVisits(T + 90_000);
    expect(b.remove).not.toHaveBeenCalled();
  });

  it("an incognito tab doesn't keep the visit open", async () => {
    b.tabs = [{ url: "https://example.com/" }];
    await mod.setPrivate("example.com", true);
    b.tabs = [{ url: "https://example.com/", incognito: true }];
    await mod.checkPrivateVisits(T);
    await mod.checkPrivateVisits(T + 30_000);
    expect(b.remove).toHaveBeenCalledOnce();
  });

  it("stays off without permission, and tries again when a wipe fails", async () => {
    b.granted = false;
    expect(await mod.setPrivate("example.com", true)).toBe(false);
    expect(await mod.isPrivate("example.com")).toBe(false);
    b.granted = true;
    b.tabs = [{ url: "https://example.com/" }];
    await mod.setPrivate("example.com", true);
    b.tabs = [];
    b.remove.mockRejectedValueOnce(new Error("no"));
    await mod.checkPrivateVisits(T);
    await mod.checkPrivateVisits(T + 30_000);
    expect(await mod.isPrivate("example.com")).toBe(true);
    await mod.checkPrivateVisits(T + 31_000);
    expect(await mod.isPrivate("example.com")).toBe(false);
  });
});
