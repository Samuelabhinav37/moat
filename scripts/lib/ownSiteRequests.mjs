// A site's own requests load, even when a tracker list names them
// (user decision 2026-12-14). Tracker lists block Etsy's beacon, Spotify's
// event service, Instagram's logging and Akamai's bot check on the site's own
// address; each broke the site until Moat was paused. Brave does the same:
// no first-party network blocking by default. The cookies stay: they are the
// site's own, and stripping them breaks sign-in and bot checks the same way
// blocking does. Requests to other sites stay blocked. Ads lists are untouched.

/** Tracker rulesets whose block rules apply to other sites only. */
export const OWN_SITE_GROUPS = new Set(["trackers"]);
export const OWN_SITE_RULESETS = new Set(["ruleset_oisd-trackers"]);

/** Block rules with no party setting become third-party only. */
export function thirdPartyOnly(rules) {
  return rules.map((rule) =>
    rule.action?.type === "block" && !rule.condition.domainType ? { ...rule, condition: { ...rule.condition, domainType: "thirdParty" } } : rule
  );
}
