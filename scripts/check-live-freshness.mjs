// Fails when the published live lists are older than a limit, so GitHub
// emails the owner about the failed scheduled run.
//   node scripts/check-live-freshness.mjs [max hours, default 48]
import { ageHours } from "./lib/liveFreshness.mjs";

const URL = "https://samuelabhinav37.github.io/moat/live/manifest.json";
const max = Number(process.argv[2] ?? 48);
const manifest = await (await fetch(URL, { cache: "no-store" })).json();
const age = ageHours(manifest);
console.log(`Published live lists: generated ${manifest.generated}, ${age === null ? "unknown age" : `${Math.round(age)} hours old`} (limit ${max})`);
if (age === null || age > max) {
  console.log(`::error::Installed copies haven't had new lists for ${age === null ? "an unknown time" : `${Math.round(age)} hours`}. Look for an open "live: daily lists need review" pull request.`);
  process.exitCode = 1;
}
