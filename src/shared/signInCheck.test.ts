import { describe, expect, it } from "vitest";
import { blocksSignIn, claimedBrand, fakeMetaHelp, linksGoElsewhere, signInWarning, type Brand, type PageFacts } from "./signInCheck";

const BRANDS: Brand[] = [
  ["PayPal", ["paypal"], ["paypal.com", "paypalobjects.com"]],
  ["Microsoft", ["microsoft", "office365"], ["microsoft.com", "live.com"]],
  ["Amazon", ["amazon"], ["amazon.com"], ["amazonas"]],
  ["Telstra", ["telstra"], ["telstra.com"]],
  ["Roblox", ["roblox"], ["roblox.com"]],
  ["KuCoin", ["kucoin"], ["kucoin.com"]],
];
const page = (p: Partial<PageFacts>): PageFacts => ({ host: "example.com", title: "", linkHosts: [], hasPassword: false, asksSeed: false, asksField: false, ownPages: 0, ...p });
const name = (b: Brand | null): string | null => b?.[0] ?? null;

describe("sign-in check", () => {
  it("warns on a brand's sign-in page on free hosting", () => {
    expect(name(signInWarning(page({ host: "paypal-secure-login.netlify.app", title: "Log in to your PayPal account", hasPassword: true }), BRANDS))).toBe("PayPal");
  });
  it("warns on a lure that leads with the brand and asks for nothing yet", () => {
    expect(name(signInWarning(page({ host: "too-telstra-webmail.weebly.com", title: "Telstra" }), BRANDS))).toBe("Telstra");
  });
  it("leaves the brand's own sites alone", () => {
    expect(signInWarning(page({ host: "www.paypal.com", title: "Log in to PayPal", hasPassword: true }), BRANDS)).toBeNull();
    expect(signInWarning(page({ host: "www.paypalobjects.com", title: "PayPal", hasPassword: true }), BRANDS)).toBeNull();
  });
  it("leaves a page that names a brand in passing, on a normal site", () => {
    expect(signInWarning(page({ host: "news.example.com", title: "PayPal earnings beat estimates", linkHosts: ["news.example.com"] }), BRANDS)).toBeNull();
  });
  it("warns on Roblox's name with another ending, not on companies with sites in many countries", () => {
    for (const host of ["www.roblox.com.pt", "roblox.ss", "www.roblox.com.kz"]) expect(name(signInWarning(page({ host, title: "Free Game - Roblox" }), BRANDS)), host).toBe("Roblox");
    for (const host of ["www.amazon.it", "amazon.com.mx"]) expect(signInWarning(page({ host, title: "Amazon: sign in", hasPassword: true }), BRANDS), host).toBeNull();
    expect(signInWarning(page({ host: "roblox.fandom.com", title: "Roblox Wiki" }), BRANDS)).toBeNull();
  });
  it("reads a brand written in odd letters", () => {
    expect(name(signInWarning(page({ host: "kucoinprologin.gitbook.io", title: "Welcome" , asksField: true }), BRANDS))).toBe("KuCoin");
    expect(name(signInWarning(page({ host: "mlogenkucon.webflow.io", title: "Ku\u0106\u014din\u00ae | \u2113\u00f3\u210ain" }), BRANDS))).toBe("KuCoin");
  });
  it("needs a sign-in when the brand is further along the title", () => {
    const portfolio = page({ host: "someone.github.io", title: "Jane Doe - Software Engineer @Microsoft" });
    expect(signInWarning(portfolio, BRANDS)).toBeNull();
    expect(name(signInWarning({ ...portfolio, hasPassword: true }, BRANDS))).toBe("Microsoft");
  });
  it("skips words that only contain a brand", () => {
    expect(claimedBrand("siafamazonas.blogspot.com", "REGION AMAZONAS", BRANDS)).toBeNull();
  });
  it("warns on a brand-and-lure address on an ordinary ending", () => {
    // User test Dec 23: the same page warned on .xyz but not on .com.
    const fake = page({ host: "paypal-account-restore-login.com", title: "PayPal: Log in to your account", hasPassword: true });
    expect(name(signInWarning(fake, BRANDS))).toBe("PayPal");
    expect(name(signInWarning({ ...fake, host: "secure.paypal-verify.net" }, BRANDS))).toBe("PayPal");
  });
  it("leaves ordinary addresses that only name a brand, or hold a lure word inside a longer word", () => {
    expect(signInWarning(page({ host: "microsoftpressstore.com", title: "Sign In | Microsoft Press Store", hasPassword: true }), BRANDS)).toBeNull();
    expect(signInWarning(page({ host: "paypal-accountants.com", title: "PayPal accountants: sign in", hasPassword: true }), BRANDS)).toBeNull();
    expect(signInWarning(page({ host: "amazon-reviews.com", title: "Amazon review tracker: log in", hasPassword: true }), BRANDS)).toBeNull();
  });
  it("counts a page whose links mostly go to another site as risky", () => {
    expect(linksGoElsewhere("paypal-help.de", ["evil.example", "evil.example", "paypal-help.de"])).toBe(true);
    expect(linksGoElsewhere("shop.example", ["shop.example", "www.shop.example", "cdn.other.example"])).toBe(false);
    expect(linksGoElsewhere("shop.example", [])).toBe(false);
  });
  it("blocks a sign-in on someone's free site, never on the host's own pages or an ordinary site", () => {
    for (const host of ["telstra-mail.weebly.com", "icloud-hook.accounts.workers.dev", "WWW.shop.pages.dev"]) expect(blocksSignIn(host, true)).toBe(true);
    for (const host of ["wordpress.com", "www.weebly.com", "paypal-login.com"]) expect(blocksSignIn(host, true)).toBe(false);
  });
  it("leaves a real site on free hosting that writes about a brand", () => {
    // A school's Weebly page (2026-12-26): it links to its own other pages. A fake is one page.
    const school = page({ host: "going-technology.weebly.com", title: "PayPal for school clubs", ownPages: 16 });
    expect(signInWarning(school, BRANDS)).toBeNull();
    expect(name(signInWarning({ ...school, ownPages: 1 }, BRANDS))).toBe("PayPal");
    expect(name(signInWarning({ ...school, hasPassword: true }, BRANDS))).toBe("PayPal");
    // Off free hosting nothing changes: links to its own pages cost a scammer nothing.
    expect(name(signInWarning(page({ host: "paypal-center.top", title: "PayPal Help Centre", ownPages: 16 }), BRANDS))).toBe("PayPal");
  });
  it("leaves a free page with the brand only in its address, unless it has something to fill in", () => {
    const waking = page({ host: "telstra-usage-app.onrender.com", title: "Render - Application loading" });
    expect(signInWarning(waking, BRANDS)).toBeNull();
    expect(name(signInWarning({ ...waking, title: "Home", asksField: true }, BRANDS))).toBe("Telstra");
  });
  it("leaves a company's own GitHub pages, not a stranger's", () => {
    expect(signInWarning(page({ host: "microsoft.github.io", title: "Microsoft Graph Toolkit" }), BRANDS)).toBeNull();
    expect(name(signInWarning(page({ host: "microsoft-help.github.io", title: "Microsoft Support" }), BRANDS))).toBe("Microsoft");
  });
  it("knows Meta's help centre title anywhere but on Meta's own sites", () => {
    expect(fakeMetaHelp("support148.businesspartnerpage.com", "Meta Business Help Centre")?.[0]).toBe("Meta");
    expect(fakeMetaHelp("ads45.example.com", " Meta Business Help Center ")?.[0]).toBe("Meta");
    for (const host of ["www.facebook.com", "business.facebook.com", "www.meta.com"]) expect(fakeMetaHelp(host, "Meta Business Help Centre"), host).toBeNull();
    expect(fakeMetaHelp("blog.example.com", "How to use the Meta Business Help Centre")).toBeNull();
  });
  it("doesn't block a free page that asks for nothing, like a guide about the brand", () => {
    expect(blocksSignIn("microsoft.github.io", false)).toBe(false);
  });
});
