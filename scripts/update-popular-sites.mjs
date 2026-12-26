// Rebuilds rules/popular-sites.bin: the 100,000 most visited sites in Chrome,
// from Google's Chrome UX Report (CC BY 4.0, see NOTICE.md), by way of the
// monthly copy at zakird/crux-top-lists. Run by hand every few months:
// node scripts/update-popular-sites.mjs. Format: src/shared/popularSites.ts.
import { build } from "esbuild";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { getDomain } from "tldts";

const SOURCE = "https://raw.githubusercontent.com/zakird/crux-top-lists/main/data/global/current.csv.gz";
const TOP = 100_000;
/** More popular addresses than this under one site: people publish on it (weebly.com). */
const SHARED_FROM = 15;

const root = resolve(import.meta.dirname, "..");
// The extension's own functions, so both sides hash and split addresses alike.
const { outputFiles } = await build({
  stdin: { contents: 'export * from "./src/shared/popularSites"; export { siteOf } from "./src/shared/siteOf"; export { FREE_HOST } from "./src/shared/signInCheck";', resolveDir: root },
  bundle: true, format: "esm", write: false,
});
const { popularHash, plainHost, siteOf, FREE_HOST } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);

const response = await fetch(SOURCE, { signal: AbortSignal.timeout(60_000) });
if (!response.ok) throw new Error(`${SOURCE}: ${response.status}`);
const rows = gunzipSync(Buffer.from(await response.arrayBuffer())).toString().trim().split("\n").slice(1).map((line) => line.trim().split(",")).filter(([origin]) => URL.canParse(origin)); // a few of its addresses aren't valid
if (rows.length < 900_000) throw new Error(`only ${rows.length} rows: the source changed`);

const addresses = new Map();
for (const [origin] of rows) {
  const host = plainHost(new URL(origin).hostname);
  const site = siteOf(host);
  addresses.set(site, (addresses.get(site) ?? new Set()).add(host));
}
const shared = (site) => FREE_HOST.test(site) || getDomain(`a.${site}`, { allowPrivateDomains: true }) !== site || addresses.get(site).size > SHARED_FROM;

const names = new Set();
for (const [origin, rank] of rows) {
  if (Number(rank) > TOP) continue;
  const host = plainHost(new URL(origin).hostname);
  const site = siteOf(host);
  names.add(shared(site) ? host : `.${site}`);
}
const hashes = Uint32Array.from(new Set([...names].map(popularHash))).sort();
const out = new DataView(new ArrayBuffer(hashes.length * 4));
hashes.forEach((hash, i) => out.setUint32(i * 4, hash, true));
writeFileSync(resolve(root, "rules", "popular-sites.bin"), out);
console.log(`${names.size} names, ${out.byteLength} bytes; shared sites: ${[...addresses.keys()].filter((s) => addresses.get(s).size > SHARED_FROM).length}`);
