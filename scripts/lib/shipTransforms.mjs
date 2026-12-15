// Changes made to bundled rulesets as the extension is built, so what ships
// differs from the upstream lists in rules/dnr/ in two deliberate ways:
//
// - Tracker lists block only other sites' requests (ownSiteRequests.mjs).
// - The cookie-notice list keeps its allow rules but loses its block and
//   redirect rules (2026-12-15). Every one of those targets a consent tool
//   (OneTrust, Osano, Cookiebot, Didomi, TrustArc, ...). Sites wait on that
//   tool before they show content: on Abercrombie, blocking OneTrust removed
//   a carousel of about 20 products, and 23 of the owner's 56 most-used sites
//   had their consent tool blocked. It also kept Moat's own Reject clicker
//   (src/content/consentRejector.ts) from working, since there was no banner
//   left to answer. uBlock Origin Lite and AdGuard ship this list off.
//   Banners are now answered with Reject; the list's hiding rules still hide
//   the ones without a Reject button.
import { OWN_SITE_GROUPS, OWN_SITE_RULESETS, thirdPartyOnly } from "./ownSiteRequests.mjs";

export const CONSENT_TOOL_RULESETS = new Set(["ruleset_cookie-notices"]);

/** Allow rules only: consent tools load so a banner can be answered. */
export function withoutConsentToolBlocks(rules) {
  return rules.filter((rule) => rule.action?.type !== "block" && rule.action?.type !== "redirect");
}

/** The rules to ship for a ruleset, or null to ship the file as it is. */
export function shippedRules(entry, rules) {
  if (CONSENT_TOOL_RULESETS.has(entry.id)) return withoutConsentToolBlocks(rules);
  if (OWN_SITE_GROUPS.has(entry.group) || OWN_SITE_RULESETS.has(entry.id)) return thirdPartyOnly(rules);
  return null;
}

/** Whether shippedRules changes this ruleset. */
export function isTransformed(entry) {
  return CONSENT_TOOL_RULESETS.has(entry.id) || OWN_SITE_GROUPS.has(entry.group) || OWN_SITE_RULESETS.has(entry.id);
}
