// tldts-experimental (a dev dependency, never bundled) carries the public
// suffix list, so these tests can hold the heuristic to it.
import { getDomain } from "tldts-experimental";
import { describe, expect, it } from "vitest";
import { KNOWN_PUBLIC_SUFFIXES, SHARED_HOST_SUFFIXES, isKnownPublicSuffix, siteOf } from "./siteOf";

const psl = (host: string) => getDomain(host, { allowPrivateDomains: true });

describe("siteOf", () => {
  it.each([
    ["docs.google.com", "google.com"],
    ["news.bbc.co.uk", "bbc.co.uk"],
    ["shop.example.com.au", "example.com.au"],
    ["alice.github.io", "alice.github.io"],
    ["cdn.alice.github.io", "alice.github.io"],
    ["x.y.s3.amazonaws.com", "y.s3.amazonaws.com"],
    ["Example.COM.", "example.com"],
    ["192.168.1.1", "192.168.1.1"],
    ["localhost", "localhost"],
    ["github.io", "github.io"],
  ])("%s is %s", (host, site) => {
    expect(siteOf(host)).toBe(site);
  });

  it("treats strangers on a shared host as different sites", () => {
    expect(siteOf("alice.github.io")).not.toBe(siteOf("bob.github.io"));
    expect(siteOf("a.pages.dev")).not.toBe(siteOf("b.pages.dev"));
  });

  it("lists only real public suffixes", () => {
    for (const suffix of [...SHARED_HOST_SUFFIXES, ...KNOWN_PUBLIC_SUFFIXES]) expect(psl(`x.${suffix}`), suffix).toBe(`x.${suffix}`);
  });

  it.each([
    "docs.google.com", "news.bbc.co.uk", "shop.example.com.au", "a.b.c.vercel.app", "www.amazon.co.jp",
    "m.facebook.com", "ads.doubleclick.net", "tpc.googlesyndication.com", "www.gov.uk", "my-shop.myshopify.com",
    "en.wikipedia.org", "static.xx.fbcdn.net", "foo.pages.dev", "d111111abcdef8.cloudfront.net", "www.mercadolivre.com.br",
  ])("agrees with the public suffix list on %s", (host) => {
    expect(siteOf(host)).toBe(psl(host));
  });
});

describe("isKnownPublicSuffix", () => {
  it("knows listed suffixes and nothing that is a site", () => {
    expect(isKnownPublicSuffix("co.uk")).toBe(true);
    expect(isKnownPublicSuffix("GitHub.io.")).toBe(true);
    for (const site of ["go.ly", "bbc.co.uk", "alice.github.io", "example.com", "com"]) expect(isKnownPublicSuffix(site), site).toBe(false);
  });
});
