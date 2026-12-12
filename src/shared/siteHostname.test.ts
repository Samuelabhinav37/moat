import { describe, expect, it } from "vitest";
import { isSiteHostname, siteFromInput } from "./siteHostname";

describe("siteFromInput", () => {
  it("accepts what people type or paste", () => {
    expect(siteFromInput("Example.COM")).toBe("example.com");
    expect(siteFromInput("  HTTP://Example.COM/path?x=1#y ")).toBe("example.com");
    expect(siteFromInput("https://sub.example.co.uk")).toBe("sub.example.co.uk");
    expect(siteFromInput("münchen.de")).toBe("xn--mnchen-3ya.de");
    expect(siteFromInput("例子.测试")).toMatch(/^xn--/);
    expect(siteFromInput("localhost")).toBe("localhost");
    expect(siteFromInput("192.168.1.1")).toBe("192.168.1.1");
    expect(siteFromInput("example.com.")).toBe("example.com");
  });

  it("refuses junk that would sit in a list and never work", () => {
    for (const bad of ["", "   ", "chrome://settings", "javascript:alert(1)", ".com", "com", "*.google.com", "ex ample.com", "<img src=x>", "a".repeat(70) + ".com", "-bad-.com", "1.2.3", "999.1.1.1", "ftp://a.com", "a..com"]) {
      expect(siteFromInput(bad), bad).toBeNull();
    }
  });
});

describe("isSiteHostname", () => {
  it("only takes finished hostnames", () => {
    expect(isSiteHostname("en.wikipedia.org")).toBe(true);
    expect(isSiteHostname("Example.com")).toBe(false);
    expect(isSiteHostname("%2A.google.com")).toBe(false);
    expect(isSiteHostname(42)).toBe(false);
    expect(isSiteHostname("x".repeat(254))).toBe(false);
  });
});
