import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Runtime } from "webextension-polyfill";
import { popularHash } from "../shared/popularSites";

const store: Record<string, unknown> = {};
const sendMessage = vi.fn(async (..._args: unknown[]): Promise<unknown> => undefined);
vi.mock("webextension-polyfill", () => ({
  default: {
    runtime: { getURL: (path: string) => path },
    tabs: { sendMessage },
    storage: { local: { get: async (keys: string | string[]) => Object.fromEntries([keys].flat().map((k) => [k, store[k]])), set: async (v: object) => void Object.assign(store, structuredClone(v)) } },
  },
}));
vi.stubGlobal("__MOAT_ACCOUNTS__", [["Google", ["google.com", "youtube.com"]], ["Microsoft", ["microsoft.com", "live.com", "microsoftonline.com"]]]);
const popular = Uint32Array.from([popularHash(".famous.example")]);
vi.stubGlobal("fetch", async () => new Response(popular.buffer));

const { passwordAccepted, passwordTyped } = await import("./passwordGuard");
const from = (url: string, extra: { tabUrl?: string; frameId?: number; origin?: string; incognito?: boolean; tab?: number } = {}): Runtime.MessageSender =>
  ({ url, origin: extra.origin ?? (url.startsWith("http") ? new URL(url).origin : undefined), frameId: extra.frameId ?? 0, tab: { id: extra.tab ?? 1, url: extra.tabUrl ?? url, incognito: extra.incognito ?? false } }) as unknown as Runtime.MessageSender;
const SECRET = "correct-horse-9";
const type = (url: string, password = SECRET, done = false, extra = {}): Promise<boolean> => passwordTyped([password], done, from(url, extra));
async function signIn(url: string, password = SECRET, extra = {}): Promise<void> {
  await type(url, password, true, extra);
  await passwordAccepted(from(url, extra));
}

describe("password guard", () => {
  beforeEach(async () => {
    for (const key of Object.keys(store)) delete store[key];
    sendMessage.mockClear();
    vi.useRealTimers();
    await signIn("https://accounts.google.com/signin");
  });

  it("blocks the Google password on a site never signed in to", async () => {
    expect(await type("https://mail-check.example/login")).toBe(true);
    expect(sendMessage).toHaveBeenCalledWith(1, { type: "password-block", name: "Google", site: "google.com" }, { frameId: 0 });
  });
  it("leaves any other password alone", async () => {
    expect(await type("https://mail-check.example/login", "another-password")).toBe(false);
    expect(sendMessage).not.toHaveBeenCalled();
  });
  it("stays quiet on the account's own sites, other accounts and popular sites", async () => {
    for (const url of ["https://myaccount.google.com/", "https://www.youtube.com/", "https://login.live.com/", "https://shop.famous.example/login"]) expect(await type(url), url).toBe(false);
  });
  it("doesn't trust a page anyone can publish on Google", async () => {
    expect(await type("https://sites.google.com/view/sign-in")).toBe(true);
  });
  it("stays quiet on the home network", async () => {
    for (const url of ["http://192.168.1.1/", "http://router/", "http://nas.local/"]) expect(await type(url), url).toBe(false);
    expect(await type("http://93.184.215.14/login")).toBe(true);
  });
  it("learns only a password the account accepted", async () => {
    await type("https://accounts.google.com/signin", "wrong-guess-1", true);
    expect(await type("https://mail-check.example/login", "wrong-guess-1")).toBe(false);
  });
  it("never keeps the password, or learns in a private window", async () => {
    await signIn("https://login.live.com/", "private-secret-1", { incognito: true });
    expect(await type("https://mail-check.example/login", "private-secret-1")).toBe(false);
    expect(JSON.stringify(store)).not.toContain(SECRET);
  });
  it("doesn't learn a work Microsoft password: companies use it on their own sites", async () => {
    await signIn("https://login.microsoftonline.com/", "work-password-1");
    expect(await type("https://portal.company.example/", "work-password-1")).toBe(false);
  });
  it("still blocks when a fake asks twice, and trusts a site signed in to a day ago", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const forum = "https://forum.example/login";
    await type(forum, "mistyped-password", true);
    expect(await type(forum)).toBe(true);
    vi.setSystemTime(Date.now() + 25 * 3600e3);
    expect(await type(forum)).toBe(false);
  });
  it("leaves a site allowed from the popup", async () => {
    store.signInAllowed = ["mail-check.example"];
    expect(await type("https://mail-check.example/login")).toBe(false);
  });
  it("judges a blank frame by the page that made it", async () => {
    expect(await type("about:blank", SECRET, false, { origin: "https://mail-check.example", tabUrl: "https://mail-check.example/", frameId: 3 })).toBe(true);
    expect(await type("about:srcdoc", SECRET, false, { origin: "null", tabUrl: "https://mail-check.example/", frameId: 3 })).toBe(true);
  });
  it("scrambles a site's name once, not at every key", async () => {
    await type("https://slow-page.example/", "first-try-1");
    const scramble = vi.spyOn(crypto.subtle, "deriveBits");
    await type("https://slow-page.example/", "first-try-12");
    expect(scramble).toHaveBeenCalledTimes(1);
    scramble.mockRestore();
  });
  it("checks a password a script filled in, a few times only", async () => {
    const fill = (password: string, tab: number): Promise<boolean> => passwordTyped([password], false, from("https://filled.example/", { tab }), true);
    expect(await fill(SECRET, 20)).toBe(true);
    for (const guess of ["page-guess-1", "page-guess-2", "page-guess-3"]) await fill(guess, 21);
    expect(await fill(SECRET, 21)).toBe(false);
  });
  it("stops answering a page that tries many passwords", async () => {
    for (let i = 0; i < 120; i++) await type("https://guesser.example/", `guess-number-${i}`, false, { tab: 9 });
    expect(await type("https://guesser.example/", SECRET, false, { tab: 9 })).toBe(false);
  }, 60_000);
});
