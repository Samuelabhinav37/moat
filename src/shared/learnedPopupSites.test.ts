import { describe, expect, it } from "vitest";
import { learnedPopupSites } from "./learnedPopupSites";
import type { TroubleEntry } from "./troubleState";

const closed = (site: string, popupHost: string): TroubleEntry => ({ site, signal: "popup-closed", at: 1, v: "0", blocked: [], popupHost });

describe("learnedPopupSites", () => {
  it("learns a site after three quick closes of pop-ups to other sites", () => {
    const log = [closed("aniwavetv.live", "clear-vine.com"), closed("aniwavetv.live", "www.gamerhit.co")];
    expect(learnedPopupSites(log)).toEqual([]);
    expect(learnedPopupSites([...log, closed("aniwavetv.live", "net.geo.opera.com")])).toEqual(["aniwavetv.live"]);
  });

  it("ignores pop-ups to the site's own pages and other signals", () => {
    const own = closed("studentbeans.com", "www.studentbeans.com");
    const reload: TroubleEntry = { site: "x.com", signal: "reload", at: 1, v: "0", blocked: [] };
    expect(learnedPopupSites([own, own, own, reload, reload, reload])).toEqual([]);
  });

  it("doesn't learn from one-off closes across different sites", () => {
    expect(learnedPopupSites([closed("notion.com", "a.xyz"), closed("youtube.com", "b.com"), closed("firecrawl.dev", "www.youtube.com")])).toEqual([]);
  });
});
