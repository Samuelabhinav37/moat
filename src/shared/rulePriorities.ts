// declarativeNetRequest priority bands. DNR applies the highest-priority rule
// that matches, and an allowAllRequests rule on a page's frame at priority P
// lets every request in that frame through unless a rule above P matches.
// So the order of these bands is the whole policy:
//
//   bundled ads / trackers / annoyances   <= 1,100,201 (AdGuard's own range),
//                                            Moat's own fixes up to 1,150,000
//   tags a site adds to its own address      1,000 (allow; above every rule
//                                            that removes tags)
//   live quick fixes (block or allow)        1,150,000
//   new lookalike sites (warning page)       1,190,000
//   user "Never block" (allow)               1,200,000
//   paused site (allowAllRequests)           1,300,000
//   bundled security lists                   original + 2,000,000
//   "Open anyway" on the block page          3,500,000
//   enterprise managed blocks                4,000,000
//
// Pausing a site or adding it to "Never block" beats every ad and tracker
// rule, but known phishing/malware/scam domains stay blocked either way,
// and an organisation's own policy beats everything. scripts/update-filters.mjs
// shifts the security rulesets into their band at build time, and
// scripts/validate-rules.mjs fails the build if any bundled rule lands in the
// wrong band.

/** Tags a site adds to its own address stay (selfAddedTags.ts). Just above
 * the rules that remove tags, checked by scripts/validate-rules.mjs. */
export const SELF_TAG_PRIORITY = 1_000;
/** Live quick fixes (quickFixRules.ts): above every bundled ad/tracker rule,
 * so an allow fix really unbreaks a site, but below your own "Never block"
 * and pause, and far below the security lists it can never unblock. */
export const QUICK_FIX_PRIORITY = 1_150_000;
/** Highest priority any bundled non-security rule may have. Moat's own
 * compatibility allows sit at the quick-fix level; nothing bundled may
 * reach the lookalike warning, or a bundled allow would silence it. */
export const BUNDLED_NON_SECURITY_MAX_PRIORITY = QUICK_FIX_PRIORITY;
/** New sites dressed up as a brand (liveLookalikeRules.ts): a warning, so
 * "Never block" and pausing a site step past it, but a quick fix doesn't. */
export const LOOKALIKE_PRIORITY = 1_190_000;
export const NEVER_BLOCK_PRIORITY = 1_200_000;
export const PAUSE_PRIORITY = 1_300_000;
/** Added to every rule in a "security" category ruleset at build time. */
export const SECURITY_PRIORITY_OFFSET = 2_000_000;
/** "Open anyway" on Moat's block page (proceedRules.ts): one site, one tab,
 * one visit. Above every list, including the security lists you chose to
 * step past, and below an organization's policy, which still wins. */
export const USER_PROCEED_PRIORITY = 3_500_000;
export const ENTERPRISE_PRIORITY = 4_000_000;
