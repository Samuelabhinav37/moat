// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { buildReachRows, companyBlurb, purposeLabel, purposeShares } from "./insightsView";

const t = (_key: string, fallback: string) => fallback;
const span = () => document.createElement("span");

describe("purposes", () => {
  it("orders purposes largest first with shares that add up to one", () => {
    const shares = purposeShares({ site_analytics: 1, advertising: 3, social_media: 0 });
    expect(shares.map((s) => s.category)).toEqual(["advertising", "site_analytics"]);
    expect(shares.reduce((a, s) => a + s.share, 0)).toBeCloseTo(1);
    expect(purposeShares({})).toEqual([]);
  });

  it("names TrackerDB categories in plain words, and unknown ones as Other", () => {
    expect(purposeLabel("site_analytics", t).name).toBe("Analytics");
    expect(purposeLabel("something_new", t).name).toBe("Other");
  });
});

describe("purposeShares", () => {
  it("shows Other once: a category with no label of its own joins misc", () => {
    const shares = purposeShares({ advertising: 5, misc: 2, extensions: 3 });
    expect(shares.map((s) => [s.category, s.count])).toEqual([["advertising", 5], ["misc", 5]]);
  });
});

describe("companyBlurb", () => {
  it("puts back a missing name and keeps it short", () => {
    expect(companyBlurb("Imgur", "is an online image sharing community and image host.")).toBe("Imgur is an online image sharing community and image host.");
    const long = "First sentence here. " + "Another long sentence that keeps going on and on about the company. ".repeat(6);
    expect(companyBlurb("X", long).length).toBeLessThanOrEqual(260);
    expect(companyBlurb("X", "")).toBe("");
  });
});

describe("buildReachRows", () => {
  it("says how many blocked, with no line under the name, and links to the company", () => {
    const seenOn = [{ hostname: "jack-reacher.fandom.com", icon: span() }, { hostname: "www.linkedin.com", icon: span() }];
    const node = buildReachRows(document, [{ company: "Google", icon: span(), sites: 2, ofSites: 7, blocks: 1335, description: "", seenOn, url: "https://about.google/" }], t);
    expect(node.querySelector(".rr-sub")).toBeNull();
    expect(node.querySelector(".rr-pct b")!.textContent).toBe("1,335");
    const learn = node.querySelector<HTMLAnchorElement>(".rr-learn")!;
    expect(learn.textContent).toBe("Learn more about Google");
    expect(learn.href).toBe("https://about.google/");
  });

  it("opens to the sites it was on, each opening that site", () => {
    const opened: string[] = [];
    const node = buildReachRows(document, [{ company: "Google", icon: span(), sites: 41, ofSites: 58, blocks: 1268, description: "Ads and analytics.", seenOn: [{ hostname: "www.fandom.com", icon: span() }] }], t, (h) => opened.push(h));
    const btn = node.querySelector<HTMLButtonElement>(".rr-btn")!;
    btn.click();
    expect(node.querySelector<HTMLElement>(".rr")!.dataset.open).toBe("true");
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    const site = node.querySelector<HTMLButtonElement>(".rr-site")!;
    expect(site.textContent).toBe("Fandom");
    site.click();
    expect(opened).toEqual(["www.fandom.com"]);
    expect(node.querySelector(".rr-site-more")!.textContent).toBe("and 40 more");
  });
});
