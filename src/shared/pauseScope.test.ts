import { describe, expect, it } from "vitest";
import { isPausedOn, keepRealPauses, pauseEndFor, pauseEntriesFor, pauseSiteFor, sitePausePatch } from "./pauseScope";

const empty = { disabledSites: [] as string[], pausedUntil: {} as Record<string, number>, pauseInfo: {} };

describe("pauseSiteFor", () => {
  it("pauses the whole site, not the one address", () => {
    expect(pauseSiteFor("www.example.com")).toBe("example.com");
    expect(pauseSiteFor("shop.example.com")).toBe("example.com");
    expect(pauseSiteFor("news.bbc.co.uk")).toBe("bbc.co.uk");
    expect(pauseSiteFor("example.com")).toBe("example.com");
  });

  it("keeps one person's site on a shared host to itself", () => {
    expect(pauseSiteFor("alice.github.io")).toBe("alice.github.io");
    expect(pauseSiteFor("docs.alice.github.io")).toBe("alice.github.io");
  });

  it("leaves addresses and localhost as they are", () => {
    expect(pauseSiteFor("192.168.1.10")).toBe("192.168.1.10");
    expect(pauseSiteFor("localhost")).toBe("localhost");
    expect(pauseSiteFor("WWW.Example.COM.")).toBe("example.com");
  });
});

describe("pauseEntriesFor and pauseEndFor", () => {
  it("finds the host and its parents, not its neighbours", () => {
    expect(pauseEntriesFor("www.example.com", ["example.com", "www.example.com", "shop.example.com", "other.com"])).toEqual(["example.com", "www.example.com"]);
  });

  it("says when a pause ends, null when there's none and undefined when it lasts", () => {
    expect(pauseEndFor("www.example.com", { disabledSites: [], pausedUntil: {} })).toBeNull();
    expect(pauseEndFor("www.example.com", { disabledSites: ["example.com"], pausedUntil: { "example.com": 5 } })).toBe(5);
    expect(pauseEndFor("www.example.com", { disabledSites: ["example.com", "www.example.com"], pausedUntil: { "example.com": 5 } })).toBeUndefined();
    expect(pauseEndFor("www.example.com", { disabledSites: ["example.com", "www.example.com"], pausedUntil: { "example.com": 5, "www.example.com": 9 } })).toBe(9);
  });
});

describe("sitePausePatch", () => {
  it("pauses the site for the time given, recording where it came from", () => {
    const patch = sitePausePatch(empty, "www.example.com", true, { until: 3_600_000, from: "popup", now: 1 });
    expect(patch).toEqual({ disabledSites: ["example.com"], pausedUntil: { "example.com": 3_600_000 }, pauseInfo: { "example.com": { at: 1, from: "popup" } } });
  });

  it("takes over narrower pauses under the site so it comes back in one piece", () => {
    const current = {
      disabledSites: ["www.example.com", "shop.example.com", "other.com"],
      pausedUntil: { "shop.example.com": 99 },
      pauseInfo: { "www.example.com": { at: 50 }, "shop.example.com": { at: 20, from: "sites" as const } },
    };
    const patch = sitePausePatch(current, "www.example.com", true, { until: 500, from: "popup", now: 100 })!;
    expect(patch.disabledSites).toEqual(["other.com", "example.com"]);
    expect(patch.pausedUntil).toEqual({ "example.com": 500 });
    // The pause started when the first of them did.
    expect(patch.pauseInfo).toEqual({ "example.com": { at: 20, from: "sites" } });
  });

  it("changes how long a pause lasts without moving when it started", () => {
    const current = { disabledSites: ["example.com"], pausedUntil: { "example.com": 500 }, pauseInfo: { "example.com": { at: 10, from: "popup" as const } } };
    expect(sitePausePatch(current, "www.example.com", true, { now: 200 })).toEqual({
      disabledSites: ["example.com"],
      pausedUntil: {},
      pauseInfo: { "example.com": { at: 10, from: "popup" } },
    });
  });

  it("resumes every pause that covers the page, and only those", () => {
    const current = {
      disabledSites: ["example.com", "www.example.com", "mail.example.com"],
      pausedUntil: { "example.com": 500 },
      pauseInfo: { "example.com": { at: 1 }, "www.example.com": { at: 2 }, "mail.example.com": { at: 3 } },
    };
    expect(sitePausePatch(current, "www.example.com", false, { now: 9 })).toEqual({
      disabledSites: ["mail.example.com"],
      pausedUntil: {},
      pauseInfo: { "mail.example.com": { at: 3 } },
    });
  });

  it("changes nothing when resuming a site that isn't paused", () => {
    expect(sitePausePatch(empty, "www.example.com", false, { now: 1 })).toBeNull();
  });
});

describe("one-word hosts and frames", () => {
  it("isPausedOn: off, a parent, a frame's top page, and one-word hosts only for themselves", () => {
    const on = { enabled: true, disabledSites: ["shop.test", "nas"] };
    expect(isPausedOn({ ...on, enabled: false }, "a.test")).toBe(true);
    expect(isPausedOn(on, "www.shop.test")).toBe(true);
    expect(isPausedOn(on, "pay.test", "www.shop.test")).toBe(true);
    expect(isPausedOn(on, "pay.test")).toBe(false);
    expect(isPausedOn(on, "nas")).toBe(true);
    expect(isPausedOn(on, "other.nas")).toBe(false);
    expect(isPausedOn(on, "localhost")).toBe(true);
  });

  it("keeps a recorded one-word pause and drops old junk", () => {
    expect(keepRealPauses(["a.com", "nas", "settings", ".com"], { nas: { at: 1 } })).toEqual(["a.com", "nas"]);
    expect(keepRealPauses(["a.com", "nas"], undefined)).toEqual(["a.com"]);
  });
});
