import { describe, expect, it } from "vitest";
import { onListedSite } from "./listedSite";

describe("onListedSite", () => {
  const sites = ["aniwave.to", "putlocker.to", "streamsgate.co"].sort();
  it("finds a listed site and its subdomains", () => {
    expect(onListedSite("aniwave.to", sites)).toBe(true);
    expect(onListedSite("www.putlocker.to", sites)).toBe(true);
    expect(onListedSite("a.b.streamsgate.co", sites)).toBe(true);
  });
  it("ignores other sites, lookalikes and bare endings", () => {
    expect(onListedSite("example.com", sites)).toBe(false);
    expect(onListedSite("aniwave.to.evil.net", sites)).toBe(false);
    expect(onListedSite("notaniwave.to", sites)).toBe(false);
    expect(onListedSite("to", sites)).toBe(false);
    expect(onListedSite("", sites)).toBe(false);
  });
});
