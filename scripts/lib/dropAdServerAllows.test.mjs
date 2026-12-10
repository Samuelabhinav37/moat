import { describe, expect, it } from "vitest";
import { dropAdServerAllows, filterHost } from "./dropAdServerAllows.mjs";

const allow = (condition) => ({ id: 1, priority: 1, action: { type: "allow" }, condition });

describe("dropAdServerAllows", () => {
  it("drops allows that open an ad server on a named site", () => {
    const rules = [
      allow({ urlFilter: "://www3.doubleclick.net^|", resourceTypes: ["xmlhttprequest"] }),
      allow({ requestDomains: ["c.amazon-adsystem.com"] }),
    ];
    expect(dropAdServerAllows(rules).dropped).toHaveLength(2);
  });

  it("turns an allow for Google's ad loader into the empty stand-in", () => {
    const { kept, dropped } = dropAdServerAllows([
      allow({ urlFilter: "||pagead2.googlesyndication.com/pagead/js/adsbygoogle.js", initiatorDomains: ["thesun.co.uk"] }),
      allow({ urlFilter: "||securepubads.g.doubleclick.net/tag/js/gpt.js", initiatorDomains: ["a.com"] }),
    ]);
    expect(dropped).toHaveLength(0);
    expect(kept.map((r) => r.action.redirect.extensionPath)).toEqual([
      "/web-accessible-resources/redirects/googlesyndication-adsbygoogle.js",
      "/web-accessible-resources/redirects/googletagservices-gpt.js",
    ]);
    expect(kept[0].condition.initiatorDomains).toEqual(["thesun.co.uk"]);
  });

  it("keeps allows for anything else, whole-page allows and block rules", () => {
    const rules = [
      allow({ urlFilter: "||example.com/ads/player.js" }),
      allow({ urlFilter: "/adsbygoogle.js" }),
      allow({ requestDomains: ["doubleclick.net", "cdn.example.com"] }),
      { id: 2, priority: 1, action: { type: "allowAllRequests" }, condition: { urlFilter: "||doubleclick.net^" } },
      { id: 3, priority: 1, action: { type: "block" }, condition: { urlFilter: "||doubleclick.net^" } },
    ];
    expect(dropAdServerAllows(rules).kept).toHaveLength(5);
  });

  it("does not take a lookalike for the real server", () => {
    expect(dropAdServerAllows([allow({ urlFilter: "||notdoubleclick.net^" })]).dropped).toHaveLength(0);
    expect(filterHost("||A.Doubleclick.net/x")).toBe("a.doubleclick.net");
  });
});
