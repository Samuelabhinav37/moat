import { describe, expect, it } from "vitest";
import { isSiteHostname } from "./siteHostname";

describe("isSiteHostname", () => {
  it("only takes finished hostnames", () => {
    expect(isSiteHostname("en.wikipedia.org")).toBe(true);
    expect(isSiteHostname("Example.com")).toBe(false);
    expect(isSiteHostname("%2A.google.com")).toBe(false);
    expect(isSiteHostname(42)).toBe(false);
    expect(isSiteHostname("x".repeat(254))).toBe(false);
  });
});
