import { describe, expect, it } from "vitest";
import { addPopupClose, learnedPopupSites, readPopupCloses, type PopupClose } from "./learnedPopupSites";

const closed = (site: string, popupHost: string): PopupClose => ({ site, popupHost, at: 1 });

describe("learnedPopupSites", () => {
  it("learns a site after three quick closes of pop-ups to other sites", () => {
    const log = [closed("aniwavetv.live", "clear-vine.com"), closed("aniwavetv.live", "www.gamerhit.co")];
    expect(learnedPopupSites(log)).toEqual([]);
    expect(learnedPopupSites([...log, closed("aniwavetv.live", "net.geo.opera.com")])).toEqual(["aniwavetv.live"]);
  });

  it("ignores pop-ups to the site's own pages", () => {
    const own = closed("studentbeans.com", "www.studentbeans.com");
    expect(learnedPopupSites([own, own, own])).toEqual([]);
  });

  it("doesn't learn from one-off closes across different sites", () => {
    expect(learnedPopupSites([closed("notion.com", "a.xyz"), closed("youtube.com", "b.com"), closed("firecrawl.dev", "www.youtube.com")])).toEqual([]);
  });
});

describe("remembered pop-up closes", () => {
  it("keeps an older version's closed pop-ups and drops everything else it logged", () => {
    const old = [
      { site: "a.com", signal: "pause", at: 1, v: "0.11.409", blocked: ["ads.example"] },
      { site: "b.com", signal: "popup-closed", at: 2, v: "0.11.409", blocked: ["ads.example"], popupHost: "pop.xyz" },
      null,
    ];
    expect(readPopupCloses(old)).toEqual([{ site: "b.com", popupHost: "pop.xyz", at: 2 }]);
    expect(readPopupCloses("x")).toEqual([]);
  });

  it("drops ones over 14 days old and keeps the newest 200", () => {
    const day = 86_400_000;
    const log = Array.from({ length: 205 }, (_, i) => ({ ...closed(`s${i}.com`, "pop.xyz"), at: 100 * day + i }));
    expect(addPopupClose([closed("old.com", "pop.xyz")], log[0]!)).toEqual([log[0]]);
    const kept = addPopupClose(log.slice(0, 204), log[204]!);
    expect([kept.length, kept[0]!.site]).toEqual([200, "s5.com"]);
  });
});
