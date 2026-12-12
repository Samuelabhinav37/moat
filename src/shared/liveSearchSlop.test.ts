import { describe, expect, it } from "vitest";
import { LIVE_SEARCH_SLOP_FORMAT, parseLiveSearchSlopPayload, parseUBlacklist, searchSlopChangeNeedsReview } from "./liveSearchSlop";

describe("parseUBlacklist", () => {
  it("keeps whole-site entries and skips headers, comments and single paths", () => {
    const text = ["name: Bad sites", "# comment", "! comment", "*://*.Farm.example/*", "*://copy.example/*", "*://*.kaspersky.com/blog/*", "/regex/", ""].join("\n");
    expect(parseUBlacklist(text)).toEqual(["farm.example", "copy.example"]);
  });
});

describe("parseLiveSearchSlopPayload", () => {
  it("cleans the domains again and refuses a wrong format", () => {
    expect(parseLiveSearchSlopPayload({ format: LIVE_SEARCH_SLOP_FORMAT, domains: ["b.example", "A.example", "1.2.3.4", 5] })).toEqual(["a.example", "b.example"]);
    expect(parseLiveSearchSlopPayload({ format: 99, domains: [] })).toBeNull();
    expect(parseLiveSearchSlopPayload(null)).toBeNull();
  });
});

describe("searchSlopChangeNeedsReview", () => {
  it("passes a normal day and stops a big swing", () => {
    const many = Array.from({ length: 400 }, (_, i) => `s${i}.example`);
    expect(searchSlopChangeNeedsReview(["a.example"], ["a.example", "b.example"])).toBeNull();
    expect(searchSlopChangeNeedsReview(many, [])).toMatch(/400 search-result sites changed/);
  });
});
