import { describe, expect, it } from "vitest";
import { thirdPartyOnly } from "./ownSiteRequests.mjs";

describe("thirdPartyOnly", () => {
  it("limits plain block rules to other sites and leaves the rest alone", () => {
    const rules = [
      { id: 1, action: { type: "block" }, condition: { urlFilter: "/akam/13/*" } },
      { id: 2, action: { type: "block" }, condition: { urlFilter: "/x", domainType: "firstParty" } },
      { id: 3, action: { type: "allow" }, condition: { urlFilter: "||a.com^" } },
      { id: 4, action: { type: "redirect" }, condition: { urlFilter: "||ga.com^" } },
    ];
    const out = thirdPartyOnly(rules);
    expect(out[0].condition).toEqual({ urlFilter: "/akam/13/*", domainType: "thirdParty" });
    expect(out.slice(1)).toEqual(rules.slice(1));
    expect(rules[0].condition.domainType).toBeUndefined();
  });
});
