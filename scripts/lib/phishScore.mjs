// Scoring for scripts/benchmark/phish-scorecard.mjs: which matched rules block
// a page load, and the day's catch rate and false alarms.

/** True when any matched rule stops the page: a block, or a redirect (Moat's
 * warning page). Allow rules match too and don't count. `only` narrows it to
 * some rules, e.g. the security lists. */
export function blocksPage(matchedRules, actionOf, only = () => true) {
  return matchedRules.some((m) => only(m.rulesetId, m.ruleId) && ["block", "redirect"].includes(actionOf(m.rulesetId, m.ruleId)));
}

/** The security lists: phishing, malware, scams, and the live security and
 * lookalike rules (background/liveSecurityRules.ts, shared/liveLookalikes.ts). */
export function isSecurityRule(rulesetId, ruleId) {
  if (rulesetId === "_dynamic") return (ruleId >= 930_000 && ruleId < 930_050) || ruleId === 935_000;
  return /^ruleset_(phishing-urls|malicious-urls|scam|badware)/.test(rulesetId);
}

/** Caught = any Moat rule stops the phishing page. False alarm = a security
 * list stops a popular site (ad and tracker lists block ad servers on purpose).
 * @param {{ url: string, blocked: boolean }[]} phish @param {{ url: string, security: boolean }[]} normal */
export function scorecard(phish, normal) {
  const caught = phish.filter((r) => r.blocked).length;
  const falseAlarms = normal.filter((r) => r.security).map((r) => r.url);
  return {
    phish: phish.length,
    caught,
    catchPct: phish.length ? Math.round((caught / phish.length) * 1000) / 10 : 0,
    normal: normal.length,
    falseAlarms: falseAlarms.length,
    falseAlarmUrls: falseAlarms,
  };
}
