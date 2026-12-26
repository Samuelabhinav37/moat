// Tracking tags come off an address only when you arrive from another site.
// A site that adds tags to its own address and finds them gone adds them
// again, forever: a test page reloaded 844 times in 2.5 seconds (2026-12-26).
// Tags within one site tell it nothing it doesn't know. Brave and Firefox
// leave same-site moves alone for the same reason. A site that redirects to
// itself needs one more step: src/background/selfAddedTags.ts.

/** Whether a rule rewrites an address's query, like AdGuard's $removeparam. */
export const removesTags = (rule) => rule.action?.type === "redirect" && rule.action.redirect?.transform !== undefined;

/** Tag rules with no party setting apply to arrivals from other sites only. */
export function arrivalsOnly(rules) {
  return rules.map((rule) =>
    removesTags(rule) && !rule.condition.domainType ? { ...rule, condition: { ...rule.condition, domainType: "thirdParty" } } : rule
  );
}
