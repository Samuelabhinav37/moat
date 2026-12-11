// Writes rules/dnr/scriptlet-rules.json: the site-specific scriptlet rules
// from uBlock Origin's and AdGuard's lists (scripts/lib/scriptletRules.mjs).
// Part of `npm run filters:update`; scripts/build.mjs turns it into the
// page bundles (one per scriptlet).
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fetchWithRetry } from "./lib/fetchWithRetry.mjs";
import { parseScriptletRules, scriptletSources } from "./lib/scriptletRules.mjs";

const texts = [];
for (const url of scriptletSources()) {
  const response = await fetchWithRetry(url);
  // A yearly uBO file that doesn't exist yet (early January) is skipped.
  if (response.status === 404 && /filters-\d{4}\.txt$/.test(url)) continue;
  if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  texts.push(await response.text());
}
const parsed = parseScriptletRules(texts);
const hosts = Object.keys(parsed.rules).length;
// About 20,000 sites in 2026-12: far fewer means a source changed format.
if (hosts < 3000) throw new Error(`Only ${hosts} sites with scriptlet rules parsed; check the sources' format`);
writeFileSync(join("rules", "dnr", "scriptlet-rules.json"), JSON.stringify(parsed));
console.log(`scriptlet-rules.json: ${hosts} sites, ${parsed.names.length} scriptlets`);
