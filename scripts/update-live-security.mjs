// Writes live/security-domains.json: today's phishing, malicious-URL and
// scam domain lists (sources in src/shared/liveSecurity.ts), for the
// extension to apply daily on top of the bundled copies. Run by
// .github/workflows/security-live.yml once a day.
//
// Also writes the same lists in two parts, live/security-base.json and
// live/security-changes.json, so an installed copy downloads only what changed
// since the base. The full file stays for copies up to 0.11.410, which know
// nothing else.
//
// Guardrails (see liveSecurity.ts): only well-formed host names, never an
// IP address, a public suffix (blocking "github.io" would take down every
// site on it), a protected site or one of the Tranco top 10,000 as a whole
// (scripts/lib/popularSites.mjs); and a day's change that's too big to
// trust unattended is flagged for review instead of published. So is a
// day that would have blocked more than a few popular sites, since that
// usually means a bad upstream list.
//
// Dead hosts (scripts/lib/deadDomains.mjs): once a day every listed host is
// looked up in DNS, and one whose name hasn't existed for 14 days in a row
// is left out. The state lives in DEAD_STATE (the workflow keeps it in the
// Actions cache); without it nothing is left out until 14 days have passed.
//
// Exit codes: 0 = written (or unchanged), 3 = written but needs a person
// to review it (the workflow opens a pull request instead of publishing),
// 1 = failed (nothing written; the published file stays as it is).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchWithRetry } from "./lib/fetchWithRetry.mjs";
import { answersTrustworthy, checkHosts, dropDead, nextDeadState } from "./lib/deadDomains.mjs";
import { loadPopularSites, dropPopularSites, newPopularSites } from "./lib/popularSites.mjs";
import { loadPsl, registrableDomain } from "./lib/publicSuffixList.mjs";
import {
  LIVE_SECURITY_FORMAT,
  LIVE_SECURITY_GROUPS,
  LIVE_SECURITY_SOURCES,
  MAX_SECURITY_CHANGES,
  cleanSecurityDomains,
  countSecurityDomains,
  diffSecurityGroups,
  parseDomainList,
  securityChangeNeedsReview,
} from "../src/shared/liveSecurity.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outPath = join(root, "live", "security-domains.json");

const previous = existsSync(outPath) ? JSON.parse(readFileSync(outPath, "utf8")) : { groups: {} };
const psl = await loadPsl();
const popular = await loadPopularSites(psl);
const MAX_POPULAR_DROPS = 5;

const statePath = process.env.DEAD_STATE ?? join(root, ".cache", "live", "dead-since.json");
const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, "utf8")) : { checked: null, deadSince: {} };
const today = new Date().toISOString().slice(0, 10);

const groups = {};
const popularLeftOut = {};
const reviews = [];
for (const group of LIVE_SECURITY_GROUPS) {
  const sources = [LIVE_SECURITY_SOURCES[group]].flat();
  const texts = await Promise.all(sources.map(async (url) => (await fetchWithRetry(url)).text()));
  const cleaned = cleanSecurityDomains([...new Set(texts.flatMap((text) => parseDomainList(text)))]);
  const registrable = cleaned.filter((domain) => registrableDomain(domain, psl) !== null);
  const dropped = cleaned.length - registrable.length;
  const { kept: domains, dropped: popularDropped } = dropPopularSites(registrable, popular);
  popularLeftOut[group] = popularDropped;
  groups[group] = domains;
  console.log(`${group}: ${domains.length} domains${dropped ? ` (${dropped} public suffixes dropped)` : ""}`);
  if (popularDropped.length > 0) console.log(`  popular sites left out: ${popularDropped.join(", ")}`);
}

if (state.checked !== today) {
  const hosts = [...new Set(LIVE_SECURITY_GROUPS.flatMap((group) => groups[group]))];
  const started = Date.now();
  const answers = await checkHosts(hosts);
  const counts = { alive: 0, dead: 0, unknown: 0 };
  for (const answer of answers.values()) counts[answer]++;
  console.log(`DNS check of ${hosts.length} hosts in ${Math.round((Date.now() - started) / 1000)} s: ${counts.alive} alive, ${counts.dead} dead, ${counts.unknown} no answer`);
  if (answersTrustworthy(answers)) {
    state.deadSince = nextDeadState(state.deadSince, answers, today);
    state.checked = today;
    mkdirSync(dirname(statePath), { recursive: true });
    writeFileSync(statePath, JSON.stringify(state));
  } else console.log("::warning::DNS answers look wrong today; dead-host state left as it was");
}
for (const group of LIVE_SECURITY_GROUPS) {
  const before = groups[group].length;
  groups[group] = dropDead(groups[group], state.deadSince, today);
  if (groups[group].length < before) console.log(`${group}: ${before - groups[group].length} hosts dead for 14 days left out`);
  // After pruning, so hosts left out yesterday don't count as added today.
  let review = securityChangeNeedsReview(previous.groups?.[group] ?? [], groups[group]);
  const newPopular = newPopularSites(previous.popularLeftOut?.[group], popularLeftOut[group]);
  if (!review && newPopular.length > MAX_POPULAR_DROPS) review = `${newPopular.length} new popular sites listed`;
  if (review) {
    reviews.push(`${group}: ${review}`);
    console.log(`${group}: NEEDS REVIEW: ${review}`);
  }
}

const unchanged = LIVE_SECURITY_GROUPS.every(
  (group) => JSON.stringify(previous.groups?.[group] ?? []) === JSON.stringify(groups[group])
);
if (unchanged) {
  console.log("No change since the published lists.");
  process.exit(0);
}
const generated = new Date().toISOString();
const full = JSON.stringify({ format: LIVE_SECURITY_FORMAT, generated, groups, popularLeftOut });
writeFileSync(outPath, full);
const basePath = join(root, "live", "security-base.json");
let changes = existsSync(basePath) ? diffSecurityGroups(JSON.parse(readFileSync(basePath, "utf8")).groups, groups) : null;
if (!changes || countSecurityDomains(changes.added) + countSecurityDomains(changes.removed) > MAX_SECURITY_CHANGES) {
  writeFileSync(basePath, full);
  changes = diffSecurityGroups(groups, groups);
  console.log("New live/security-base.json");
}
writeFileSync(join(root, "live", "security-changes.json"), JSON.stringify({ format: LIVE_SECURITY_FORMAT, generated, ...changes }));
console.log(`Wrote live/security-domains.json, ${countSecurityDomains(changes.added)} added and ${countSecurityDomains(changes.removed)} removed since the base`);
if (reviews.length > 0) {
  console.log(`Needs review before publishing:\n  ${reviews.join("\n  ")}`);
  process.exit(3);
}
