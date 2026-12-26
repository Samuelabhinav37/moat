// Rebuilds rules/popular-sites.bin: the 500,000 most visited sites in Chrome,
// from Google's Chrome UX Report (CC BY 4.0, see NOTICE.md), by way of the
// monthly copy at zakird/crux-top-lists. Run by hand every few months:
// node scripts/update-popular-sites.mjs. Format: src/shared/popularSites.ts.
import { build } from "esbuild";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { getDomain } from "tldts";

const SOURCE = "https://raw.githubusercontent.com/zakird/crux-top-lists/main/data/global/current.csv.gz";
const TOP = 500_000;
/** Where anyone can publish, only a very popular address counts, and only itself. */
const TOP_PUBLISHED = 100_000;
// Anyone can put a page of their own here, and neither the public suffix list
// nor FREE_HOST says so. Fakes seen on the first line (feeds of 2026-12-26).
const PUBLISHED = new Set([
  "sslip.io", "nip.io", "wasmer.app", "systeme.io", "bolt.host", "edgeone.dev", "ct.ws", "dpdns.org", "backblazeb2.com",
  "lovable.app", "site.com", "itch.io", "odoo.com", "tistory.com", "cafe24.com", "shop-pro.jp", "mitiendanube.com", "yupoo.com",
  "blog.jp", "fc2.com", "zendesk.com", "freshdesk.com", "azurefd.net", "b2clogin.com", "tilda.ws", "webnode.com", "webnode.page",
  "jotform.com", "typeform.com", "formstack.com", "123formbuilder.com", "cognitoforms.com", "wufoo.com", "clickfunnels.com",
  "hubspotpagebuilder.com", "hs-sites.com", "leadpages.co", "unbouncepages.com", "neocities.org", "altervista.org", "angelfire.com",
  "tripod.com", "over-blog.com", "livejournal.com", "free.fr", "hostingersite.com", "infinityfreeapp.com", "rf.gd", "great-site.net",
  "kesug.com", "wuaze.com",
]);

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

const published = (site) => PUBLISHED.has(site) || FREE_HOST.test(site) || getDomain(`a.${site}`, { allowPrivateDomains: true }) !== site;

const names = new Set();
for (const [origin, rank] of rows) {
  if (Number(rank) > TOP) continue;
  const host = plainHost(new URL(origin).hostname);
  const site = siteOf(host);
  if (!published(site)) names.add(`.${site}`);
  else if (Number(rank) <= TOP_PUBLISHED) names.add(host);
}
const hashes = Uint32Array.from(new Set([...names].map(popularHash))).sort();
const out = new DataView(new ArrayBuffer(hashes.length * 4));
hashes.forEach((hash, i) => out.setUint32(i * 4, hash, true));
writeFileSync(resolve(root, "rules", "popular-sites.bin"), out);
console.log(`${names.size} names, ${out.byteLength} bytes`);
