// Writes live/search-slop-domains.json: low-quality sites that "Hide
// low-quality search results" folds away. Sources:
//   popcar2/BadWebsiteBlocklist (CC0-1.0): AI-written and ad-farm articles,
//     fake download sites. Updated most weeks.
//   quenhus/uBlock-Origin-dev-filter (Unlicense): copycats of Stack
//     Overflow, GitHub, npm and Wikipedia.
// Run by .github/workflows/security-live.yml with the other daily lists:
//   node scripts/update-live-search-slop.mjs
//
// Guardrails: whole-site entries only, well-formed hosts (no IP, public
// suffix or protected site, src/shared/liveSecurity.ts), none of the Tranco
// top 10,000 (popcar2 lists msn.com, for one), and a big day goes to a person.
//
// Exit codes: 0 = written (or unchanged), 3 = written but needs review,
// 1 = failed (nothing written).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchWithRetry } from "./lib/fetchWithRetry.mjs";
import { loadPopularSites, dropPopularSites } from "./lib/popularSites.mjs";
import { loadPsl } from "./lib/publicSuffixList.mjs";
import { cleanSecurityDomains } from "../src/shared/liveSecurity.ts";
import { LIVE_SEARCH_SLOP_FORMAT, MAX_SEARCH_SLOP_DOMAINS, parseUBlacklist, searchSlopChangeNeedsReview } from "../src/shared/liveSearchSlop.ts";

const QUENHUS = "https://raw.githubusercontent.com/quenhus/uBlock-Origin-dev-filter/main/data/";
const SOURCES = [
  // [url, fewest whole-site entries a healthy copy has]
  ["https://raw.githubusercontent.com/popcar2/BadWebsiteBlocklist/main/uBlacklist.txt", 100],
  [`${QUENHUS}stackoverflow_copycats.txt`, 20],
  [`${QUENHUS}github_copycats.txt`, 10],
  [`${QUENHUS}npm_copycats.txt`, 1],
  [`${QUENHUS}wikipedia_copycats.txt`, 1],
  [`${QUENHUS}seo_spam.txt`, 1],
];

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outPath = join(root, "live", "search-slop-domains.json");
const bundledPath = join(root, "rules", "seo-spam-domains.json");

const found = [];
for (const [url, min] of SOURCES) {
  const domains = parseUBlacklist(await (await fetchWithRetry(url)).text());
  if (domains.length < min) {
    console.error(`${url} parsed to only ${domains.length} sites; its format may have changed.`);
    process.exit(1);
  }
  found.push(...domains);
}

const { kept, dropped } = dropPopularSites(cleanSecurityDomains(found), await loadPopularSites(await loadPsl()));
const domains = kept.sort().slice(0, MAX_SEARCH_SLOP_DOMAINS);

const first = !existsSync(outPath);
const previous = first ? [] : (JSON.parse(readFileSync(outPath, "utf8")).domains ?? []);
const review = first ? null : searchSlopChangeNeedsReview(previous, domains);
console.log(`search-result sites listed: ${domains.length}`);
if (dropped.length > 0) console.log(`  popular sites left out: ${dropped.join(", ")}`);

if (JSON.stringify(previous) === JSON.stringify(domains)) {
  console.log("No change since the published list.");
  process.exit(0);
}
writeFileSync(outPath, JSON.stringify({ format: LIVE_SEARCH_SLOP_FORMAT, generated: new Date().toISOString(), domains }));
console.log("Wrote live/search-slop-domains.json");
// The bundled copy is what a fresh install has before its first fetch.
if (process.argv.includes("--bundle")) {
  writeFileSync(bundledPath, JSON.stringify(domains));
  console.log("Wrote rules/seo-spam-domains.json");
}
if (review) {
  console.log(`Needs review before publishing: ${review}`);
  process.exit(3);
}
