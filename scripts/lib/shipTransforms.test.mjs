import { describe, expect, it } from "vitest";
import { shippedRules, withoutConsentToolBlocks } from "./shipTransforms.mjs";

const rules = [
  { id: 1, action: { type: "block" }, condition: { urlFilter: "||cdn.cookielaw.org^" } },
  { id: 2, action: { type: "redirect", redirect: { extensionPath: "/noop.js" } }, condition: { urlFilter: "||cmp.osano.com^" } },
  { id: 3, action: { type: "allow" }, condition: { urlFilter: "||cdn.cookielaw.org/consent/" } },
];

describe("withoutConsentToolBlocks", () => {
  it("keeps the cookie list's allow rules and drops its blocks and redirects", () => {
    expect(withoutConsentToolBlocks(rules)).toEqual([rules[2]]);
  });
});

describe("shippedRules", () => {
  it("lets consent tools load", () => {
    expect(shippedRules({ id: "ruleset_cookie-notices", group: "cookie-notices" }, rules)).toEqual([rules[2]]);
  });

  it("makes tracker lists third-party only", () => {
    const out = shippedRules({ id: "ruleset_trackers-1", group: "trackers" }, [rules[0]]);
    expect(out[0].condition.domainType).toBe("thirdParty");
  });

  it("leaves the ad lists' blocks as they are", () => {
    expect(shippedRules({ id: "ruleset_ads-1", group: "ads" }, rules)).toEqual(rules);
  });

  it("removes tags only on arrival from another site, in any list", () => {
    const tag = { id: 4, action: { type: "redirect", redirect: { transform: { queryTransform: { removeParams: ["utm_id"] } } } }, condition: { urlFilter: "^utm_id=" } };
    for (const group of ["url-tracking", "ads", "trackers", "popups"]) {
      expect(shippedRules({ id: `ruleset_${group}`, group }, [tag])[0].condition.domainType).toBe("thirdParty");
    }
  });
});
