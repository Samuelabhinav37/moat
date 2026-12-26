import { describe, expect, it } from "vitest";
import { arrivalsOnly } from "./arrivalTags.mjs";

describe("arrivalsOnly", () => {
  it("limits every tag rule to arrivals from other sites and leaves the rest alone", () => {
    const rules = [
      { id: 1, action: { type: "redirect", redirect: { transform: { queryTransform: { removeParams: ["utm_source"] } } } }, condition: { urlFilter: "^utm_source=" } },
      { id: 2, action: { type: "redirect", redirect: { transform: { query: "" } } }, condition: { urlFilter: "||a.com^" } },
      { id: 3, action: { type: "redirect", redirect: { extensionPath: "/noop.js" } }, condition: { urlFilter: "||ga.com^" } },
      { id: 4, action: { type: "block" }, condition: { urlFilter: "||ads.com^" } },
    ];
    const out = arrivalsOnly(rules);
    expect(out[0].condition).toEqual({ urlFilter: "^utm_source=", domainType: "thirdParty" });
    expect(out[1].condition.domainType).toBe("thirdParty");
    expect(out.slice(2)).toEqual(rules.slice(2));
    expect(rules[0].condition.domainType).toBeUndefined();
  });
});
