import { describe, expect, it } from "vitest";
import {
  LIVE_SECURITY_FORMAT,
  MAX_LIVE_SECURITY_DOMAINS_PER_GROUP,
  cleanSecurityDomains,
  isAllowedSecurityHost,
  parseDomainList,
  parseLiveSecurityPayload,
  securityChangeNeedsReview,
} from "./liveSecurity";

describe("parseDomainList", () => {
  it("reads plain, wildcard and hosts-file lines, skipping comments", () => {
    expect(parseDomainList("# comment\r\n! also\nbad.example\n*.wild.example\n0.0.0.0 hosts.example\n\n")).toEqual([
      "bad.example",
      "wild.example",
      "hosts.example",
    ]);
  });
});

describe("isAllowedSecurityHost", () => {
  it("takes well-formed host names", () => {
    expect(isAllowedSecurityHost("login-verify.example.xyz")).toBe(true);
    expect(isAllowedSecurityHost("xn--80ak6aa92e.com")).toBe(true);
  });

  it("refuses public suffixes, which would block every site under them", () => {
    for (const suffix of ["co.uk", "com.br", "github.io", "pages.dev", "s3.amazonaws.com", "blogspot.com"]) {
      expect(isAllowedSecurityHost(suffix), suffix).toBe(false);
    }
    // Sites under a suffix stay blockable, www. included (www.wixsite.com is
    // in today's list and is one site, not all of wixsite.com).
    for (const site of ["evil.github.io", "www.github.io", "www.wixsite.com", "phish.co.uk", "go.ly"]) {
      expect(isAllowedSecurityHost(site), site).toBe(true);
    }
  });

  it("refuses IP addresses and malformed names", () => {
    expect(isAllowedSecurityHost("192.168.1.1")).toBe(false);
    expect(isAllowedSecurityHost("localhost")).toBe(false);
    expect(isAllowedSecurityHost("bad_host.example")).toBe(false);
    expect(isAllowedSecurityHost("-lead.example")).toBe(false);
  });

  it("never lets a list block a protected site or its www.", () => {
    expect(isAllowedSecurityHost("google.com")).toBe(false);
    expect(isAllowedSecurityHost("www.github.com")).toBe(false);
    expect(isAllowedSecurityHost("paypal.com")).toBe(false);
    // Lookalikes are exactly what these lists are for.
    expect(isAllowedSecurityHost("paypal.com.account-check.example")).toBe(true);
    expect(isAllowedSecurityHost("g00gle.com")).toBe(true);
  });

  it("never blocks a link host every customer of an email service shares, but does block one sender's", () => {
    expect(isAllowedSecurityHost("click.pstmrk.it")).toBe(false);
    expect(isAllowedSecurityHost("a.rs6.net")).toBe(false);
    expect(isAllowedSecurityHost("u106654694.ct.sendgrid.net")).toBe(true);
  });
});

describe("cleanSecurityDomains", () => {
  it("lowercases, trims, dedupes, sorts and drops what isn't allowed", () => {
    expect(cleanSecurityDomains(["B.example ", "a.example.", "b.example", "google.com", 42, "1.2.3.4"])).toEqual([
      "a.example",
      "b.example",
    ]);
  });

  it("caps a list", () => {
    const many = Array.from({ length: MAX_LIVE_SECURITY_DOMAINS_PER_GROUP + 10 }, (_, i) => `d${i}.example`);
    expect(cleanSecurityDomains(many)).toHaveLength(MAX_LIVE_SECURITY_DOMAINS_PER_GROUP);
  });
});

describe("parseLiveSecurityPayload", () => {
  it("keeps only known lists, cleaned again", () => {
    const groups = parseLiveSecurityPayload({
      format: LIVE_SECURITY_FORMAT,
      generated: "2026-09-27T00:00:00Z",
      groups: { "phishing-urls": ["Evil.example", "google.com"], scam: ["scam.example"], ads: ["x.example"] },
    });
    expect(groups).toEqual({ "phishing-urls": ["evil.example"], scam: ["scam.example"] });
  });

  it("rejects anything else", () => {
    expect(parseLiveSecurityPayload(null)).toBeNull();
    expect(parseLiveSecurityPayload(["a.example"])).toBeNull();
    expect(parseLiveSecurityPayload({ format: 99, groups: {} })).toBeNull();
    expect(parseLiveSecurityPayload({ format: LIVE_SECURITY_FORMAT, groups: null })).toBeNull();
  });
});

describe("securityChangeNeedsReview", () => {
  const list = (n: number, prefix = "d") => Array.from({ length: n }, (_, i) => `${prefix}${i}.example`);

  it("lets an ordinary day through", () => {
    expect(securityChangeNeedsReview(list(40000), [...list(39000), ...list(1500, "new")])).toBeNull();
    expect(securityChangeNeedsReview([], list(40000))).toBeNull();
  });

  it("stops a list that shrank by more than half", () => {
    expect(securityChangeNeedsReview(list(40000), list(15000))).toMatch(/shrank/);
  });

  it("stops more additions than max(5,000, 50%)", () => {
    expect(securityChangeNeedsReview(list(40000), [...list(40000), ...list(20001, "new")])).toMatch(/added/);
    expect(securityChangeNeedsReview(list(40000), [...list(40000), ...list(19000, "new")])).toBeNull();
    expect(securityChangeNeedsReview(list(1000), [...list(1000), ...list(4000, "new")])).toBeNull();
    expect(securityChangeNeedsReview(list(1000), [...list(1000), ...list(5001, "new")])).toMatch(/added/);
  });

  it("lets normal churn through: many old sites gone, a few new ones (stuck since 18 Nov 2026)", () => {
    expect(securityChangeNeedsReview(list(18847), [...list(10038), ...list(564, "new")])).toBeNull();
    expect(securityChangeNeedsReview(list(19004), [...list(13378), ...list(2584, "new")])).toBeNull();
  });
});
