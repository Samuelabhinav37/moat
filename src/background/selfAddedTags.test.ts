import { beforeEach, describe, expect, it, vi } from "vitest";

const updateSessionRules = vi.fn(async (_: { removeRuleIds: number[]; addRules: { id: number; priority: number; condition: Record<string, unknown> }[] }) => {});
let onRedirect: (details: { url: string; redirectUrl: string }) => void = () => {};
const addListener = vi.fn((fn: typeof onRedirect, _filter: unknown) => (onRedirect = fn));
vi.mock("webextension-polyfill", () => ({
  default: { declarativeNetRequest: { updateSessionRules }, webRequest: { onBeforeRedirect: { addListener } } },
}));
const { selfAddedTag, startSelfAddedTags } = await import("./selfAddedTags");

describe("selfAddedTag", () => {
  it("finds the tag a site adds to its own address", () => {
    expect(selfAddedTag("https://www.ssa.gov/myaccount/", "https://www.ssa.gov/myaccount?utm_source=de&utm_id=sm1")).toEqual({ host: "www.ssa.gov", tag: "utm_source" });
    expect(selfAddedTag("https://www.shop.co.uk/", "https://uk.shop.co.uk/?ref=www")).toEqual({ host: "uk.shop.co.uk", tag: "ref" });
  });

  it("ignores tags that came from another site", () => {
    expect(selfAddedTag("https://news.example/out", "https://shop.example/?utm_source=news")).toBeNull();
  });

  it("ignores Moat's own removals, tags already there and moves without tags", () => {
    expect(selfAddedTag("https://a.example/?utm_source=x&utm_id=1", "https://a.example/?utm_id=1")).toBeNull();
    expect(selfAddedTag("http://a.example/?fbclid=1", "https://a.example/?fbclid=1")).toBeNull();
    expect(selfAddedTag("http://a.example/", "https://a.example/")).toBeNull();
  });

  it("ignores names that would change what the rule matches, and unreadable addresses", () => {
    expect(selfAddedTag("https://a.example/", "https://a.example/?*=1")).toBeNull();
    expect(selfAddedTag("https://a.example/", "https://a.example/?%7C%7Cb=1&ok_tag=2")).toEqual({ host: "a.example", tag: "ok_tag" });
    expect(selfAddedTag("https://a.example/", "nonsense")).toBeNull();
  });
});

describe("startSelfAddedTags", () => {
  beforeEach(() => updateSessionRules.mockClear());

  it("keeps that tag on that site only, for pages and frames", () => {
    startSelfAddedTags();
    expect(addListener.mock.calls[0]![1]).toEqual({ urls: ["<all_urls>"], types: ["main_frame", "sub_frame"] });
    onRedirect({ url: "https://www.ssa.gov/myaccount/", redirectUrl: "https://www.ssa.gov/myaccount?utm_source=de" });
    const { removeRuleIds, addRules } = updateSessionRules.mock.calls[0]![0];
    expect(addRules).toHaveLength(1);
    expect(removeRuleIds).toEqual([addRules[0]!.id]);
    expect(addRules[0]).toMatchObject({ action: { type: "allow" }, condition: { requestDomains: ["www.ssa.gov"], urlFilter: "^utm_source=", resourceTypes: ["main_frame", "sub_frame"] } });
  });

  it("reuses the same rule on a repeat and does nothing for a normal redirect", () => {
    onRedirect({ url: "https://a.example/", redirectUrl: "https://a.example/?ref=1" });
    onRedirect({ url: "https://a.example/", redirectUrl: "https://a.example/?ref=2" });
    onRedirect({ url: "http://a.example/", redirectUrl: "https://a.example/" });
    expect(updateSessionRules).toHaveBeenCalledTimes(2);
    expect(updateSessionRules.mock.calls[0]![0].addRules[0]!.id).toBe(updateSessionRules.mock.calls[1]![0].addRules[0]!.id);
  });
});
