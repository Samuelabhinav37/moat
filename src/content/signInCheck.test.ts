// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

const store: Record<string, unknown> = {};
let onMessage: (message: unknown) => Promise<unknown> | undefined;
vi.mock("webextension-polyfill", () => ({
  default: {
    i18n: { getMessage: () => "" },
    runtime: { sendMessage: vi.fn().mockResolvedValue(undefined), onMessage: { addListener: (l: typeof onMessage) => (onMessage = l) } },
    storage: { local: { get: async (key: string) => ({ [key]: store[key] }), set: async (v: object) => void Object.assign(store, v) } },
  },
}));

// A visit ends with its page: stop the timers it left.
const timers: ReturnType<typeof setInterval>[] = [];
const every = globalThis.setInterval;
globalThis.setInterval = ((...args: Parameters<typeof every>) => {
  const id = every(...args);
  timers.push(id);
  return id;
}) as typeof setInterval;

let roots: ShadowRoot[] = [];
const attach = Element.prototype.attachShadow;
Element.prototype.attachShadow = function (init) {
  const root = attach.call(this, init);
  roots.push(root);
  return root;
};
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 20));
const card = (): ShadowRoot | undefined => roots.filter((r) => r.host.isConnected).at(-1);
const buttons = (): (string | null)[] => [...(card()?.querySelectorAll("button") ?? [])].map((b) => b.textContent);

/** Opens a page the way a visit does: address, title and body, then the script. */
async function visit(host: string, title: string, body: string): Promise<void> {
  vi.resetModules();
  timers.splice(0).forEach(clearInterval);
  document.querySelectorAll("html > div").forEach((e) => e.remove());
  roots = [];
  vi.stubGlobal("location", { hostname: host, pathname: "/", assign: vi.fn() });
  vi.stubGlobal("__MOAT_SIGN_IN_BRANDS__", [["PayPal", ["paypal"], ["paypal.com"]]]);
  vi.stubGlobal("__MOAT_KAI_WORRIED__", "");
  document.title = title;
  document.body.inert = false;
  document.body.innerHTML = body;
  await import("./signInCheck");
  await settle();
}
const PASSWORD = "<form><input type=email><input type=password></form>";

describe("sign-in block on free hosting", () => {
  beforeEach(() => {
    for (const key of Object.keys(store)) delete store[key];
  });

  it("blocks a fake company sign-in with no way past it on the page", async () => {
    await visit("paypal-help.weebly.com", "PayPal", PASSWORD);
    expect(card()?.querySelector("h1")?.textContent).toBe("This isn't PayPal");
    expect(buttons()).toEqual(["Go to paypal.com"]);
    expect(document.body.inert).toBe(true);
  });
  it("comes back when the page takes the card away", async () => {
    await visit("paypal-help.weebly.com", "PayPal", PASSWORD);
    card()!.host.remove();
    document.body.inert = false;
    await new Promise((r) => setTimeout(r, 600));
    expect(card()).toBeDefined();
    expect(document.body.inert).toBe(true);
  });
  it("opens from Moat's popup, and stays open on the next visit", async () => {
    await visit("paypal-help.weebly.com", "PayPal", PASSWORD);
    expect(await onMessage({ type: "sign-in-block-status" })).toBe(true);
    await onMessage({ type: "allow-sign-in" });
    await settle();
    expect(card()).toBeUndefined();
    expect(document.body.inert).toBe(false);
    await visit("paypal-help.weebly.com", "PayPal", PASSWORD);
    expect(card()).toBeUndefined();
  });
  it("only warns while the page asks for nothing, then blocks once a password box is used", async () => {
    await visit("paypal-help.weebly.com", "PayPal", "<a>Continue</a>");
    expect(buttons()).toEqual(["Go to paypal.com", "It's the real site"]);
    expect(onMessage({ type: "sign-in-block-status" })).toBeUndefined();
    card()!.querySelectorAll("button")[1]!.click();
    await settle();
    expect(card()).toBeUndefined();
    document.body.innerHTML = PASSWORD;
    document.querySelector<HTMLInputElement>("input[type=password]")!.focus();
    await settle();
    expect(buttons()).toEqual(["Go to paypal.com"]);
  });
  it("blocks a password asked for in a plain text box, as Weebly fakes do", async () => {
    await visit("paypal-help.weebly.com", "PayPal", '<form><label for=a>Email *</label><input id=a type=text><label for=b>Enter your Passvvord *</label><input id=b type=text></form>');
    expect(buttons()).toEqual(["Go to paypal.com"]);
    await visit("paypal-help.weebly.com", "PayPal", '<input type=text placeholder="Password">');
    expect(buttons()).toEqual(["Go to paypal.com"]);
  });
  it("counts a site's own pages, so a school page about a company is left alone", async () => {
    const links = ["home", "maths", "science", "home#top"].map((p) => `<a href="https://club.weebly.com/${p}">x</a>`).join("");
    await visit("club.weebly.com", "PayPal for school clubs", links);
    expect(card()).toBeUndefined();
    await visit("club.weebly.com", "PayPal for school clubs", links.slice(0, links.indexOf("</a>") + 4));
    expect(buttons()).toContain("It's the real site");
  });
  it("blocks a copy of Meta's help centre on any site, even before it asks for anything", async () => {
    await visit("support148.businesspartnerpage.com", "Meta Business Help Centre", "<button>Appeal</button>");
    expect(card()?.querySelector("h1")?.textContent).toBe("This isn't Meta");
    expect(buttons()).toEqual(["Go to facebook.com"]);
  });
  it("blocks when the password guard says so, over a warning already up", async () => {
    await visit("paypal-help.weebly.com", "PayPal", "<button>Continue</button>");
    expect(buttons()).toContain("It's the real site");
    onMessage({ type: "password-block", name: "Google", site: "google.com" });
    expect(card()?.querySelector("h1")?.textContent).toBe("This isn't Google");
    expect(buttons()).toEqual(["Go to google.com"]);
    expect(await onMessage({ type: "sign-in-block-status" })).toBe(true);
  });
  it("leaves real apps on free hosting and guides that only name a company", async () => {
    await visit("money-guard.vercel.app", "Money Guard", PASSWORD);
    expect(card()).toBeUndefined();
    await visit("someone.github.io", "My notes on the PayPal API", "<input type=search>");
    expect(card()).toBeUndefined();
    // An article about wallet phrases, with a search box: a warning at most.
    await visit("someone.github.io", "PayPal wallet tips", "<p>Never share your recovery phrase</p><input type=text>");
    expect(buttons()).toContain("It's the real site");
  });
  it("keeps the softer card off free hosting", async () => {
    await visit("paypal-verify-login.com", "PayPal", PASSWORD);
    expect(buttons()).toEqual(["Go to paypal.com", "It's the real site"]);
  });
});
