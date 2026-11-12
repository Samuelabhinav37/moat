import { describe, expect, it } from "vitest";
import { parsePopupSites, popupSiteSources, WILDCARD_TLDS } from "./popupSites.mjs";

describe("parsePopupSites", () => {
  it("reads uBO nowoif and AdGuard prevent-window-open rules", () => {
    const ubo = "a.com,b.net##+js(nowoif)\nc.org##+js(no-window-open-if, /ad/)\nd.com##+js(set-constant, x, 1)\n! e.com##+js(nowoif)";
    const ag = "f.com#%#//scriptlet('prevent-window-open')\ng.com#%#//scriptlet(\"ubo-nowoif\")\nh.com#%#//scriptlet('abort-on-property-read', 'x')";
    expect(parsePopupSites([ubo, ag])).toEqual(["a.com", "b.net", "c.org", "f.com", "g.com"]);
  });

  it("skips exceptions, negated domains and path-limited rules", () => {
    const text = "a.com#@#+js(nowoif)\n~b.com,c.com##+js(nowoif)\n[$path=/x]d.com#%#//scriptlet('prevent-window-open')\n##+js(nowoif)";
    expect(parsePopupSites([text])).toEqual(["c.com"]);
  });

  it("expands a wildcard TLD", () => {
    const sites = parsePopupSites(["putlocker.*##+js(nowoif)"]);
    expect(sites).toHaveLength(WILDCARD_TLDS.length);
    expect(sites).toContain("putlocker.to");
  });

  it("lists uBO yearly files through the given year", () => {
    const sources = popupSiteSources(2022);
    expect(sources.filter((u) => u.includes("filters-20"))).toHaveLength(3);
    expect(sources.at(-1)).toMatch(/filter_19_Annoyances_Popups\/filter\.txt$/);
  });
});
