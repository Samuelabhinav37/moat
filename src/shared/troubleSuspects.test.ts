import { describe, expect, it } from "vitest";
import { rankSuspects } from "./troubleSuspects";
import type { TrackerTable } from "./trackerDomains";
import type { TroubleEntry } from "./troubleState";

const table: TrackerTable = {
  o: ["Shop Inc", "AdCo", "Chatty"],
  c: ["advertising", "utilities", "customer_interaction", "site_analytics"],
  d: { "shop.com": [0, 3], "ads.example": [1, 0], "chat.example": [2, 2], "stats.example": [1, 3] },
};
const entry = (site: string, blocked: string[], signal: TroubleEntry["signal"] = "pause"): TroubleEntry => ({ site, signal, at: 1, v: "1", blocked });

describe("trouble suspects", () => {
  it("names a host that broke other sites first", () => {
    const log = [entry("a.com", ["stats.example"]), entry("b.com", ["stats.example"])];
    expect(rankSuspects(["ads.example", "stats.example", "chat.example"], "c.com", log, table).map((s) => s.host)).toEqual(["stats.example", "chat.example"]);
  });

  it("counts the page's own site and company, never ad servers alone", () => {
    const ranked = rankSuspects(["cdn.shop.com", "ads.example"], "shop.com", [], table);
    expect(ranked).toEqual([{ host: "cdn.shop.com", score: 2, company: "Shop Inc" }]);
  });

  it("ignores missed-ad moments and needs a score of 2", () => {
    const log = [entry("a.com", ["stats.example"], "hide")];
    expect(rankSuspects(["stats.example"], "c.com", log, table)).toEqual([]);
  });
});
