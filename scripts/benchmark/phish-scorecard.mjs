// Phishing scorecard: what share of today's live phishing Moat stops, and how
// many popular sites it would wrongly stop. Same measurement every day, so each
// protection change is judged by catch rate and false alarms together.
//   npm run build && node scripts/benchmark/phish-scorecard.mjs [--feed=file] [--normal=1000]
// Loads dist/chrome in Chrome, pulls the signed live lists the way Settings'
// "Check for filter fixes" does, then asks Chrome's own matcher
// (declarativeNetRequest.testMatchOutcome) about each address as a page load.
// Phishing: the OpenPhish public feed (or --feed, one URL a line). Normal: the
// Tranco top sites' home pages; a false alarm is one a security list stops
// (ad and tracker lists stop ad servers on purpose). Addresses only, no page
// is opened.
// Moat's live phishing list takes Phishing Army, which itself takes OpenPhish:
// the catch rate mostly measures how fast the lists are. The "missed" list in
// the results is the zero-day set, what page checks have to catch.
// Results: .cache/benchmark/phish-scorecard-<date>.json, one line a run in
// .cache/benchmark/phish-history.jsonl.
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { chromePath } from "../chrome-for-testing.mjs";
import { blocksPage, isSecurityRule, scorecard } from "../lib/phishScore.mjs";
import { loadPopularSites } from "../lib/popularSites.mjs";
import { loadPsl } from "../lib/publicSuffixList.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const ext = join(root, "dist", "chrome");
const outDir = join(root, ".cache", "benchmark");
const flags = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => { const [k, v] = a.slice(2).split("="); return [k, v ?? "true"]; }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const today = new Date().toISOString().slice(0, 10);

const feedText = flags.feed ? readFileSync(flags.feed, "utf8") : await (await fetch("https://openphish.com/feed.txt")).text();
const phishUrls = [...new Set(feedText.split(/\r?\n/).map((l) => l.trim()).filter((l) => /^https?:\/\//.test(l)))];
const normalUrls = [...(await loadPopularSites(await loadPsl(), Number(flags.normal ?? 1000)))].map((d) => `https://${d}/`);
if (phishUrls.length === 0) throw new Error("phishing feed is empty");

// Static rule actions, by ruleset id and rule id, from the built package.
const manifest = JSON.parse(readFileSync(join(ext, "manifest.json"), "utf8"));
const staticActions = new Map();
for (const { id, path } of manifest.declarative_net_request.rule_resources) {
  for (const rule of JSON.parse(readFileSync(join(ext, path), "utf8"))) staticActions.set(`${id}/${rule.id}`, rule.action.type);
}

const browser = await puppeteer.launch({ executablePath: await chromePath(root), headless: true, pipe: true, userDataDir: mkdtempSync(join(tmpdir(), "phish-score-")), enableExtensions: [ext] });
try {
  const target = await browser.waitForTarget((t) => t.type() === "service_worker" && t.url().startsWith("chrome-extension://"));
  const worker = await target.worker();
  // A fresh install waits 30-180 min for its first live download: ask now.
  const page = await browser.newPage();
  await page.goto(`chrome-extension://${new URL(target.url()).host}/options.html`);
  await sleep(1500);
  await page.evaluate(() => chrome.runtime.sendMessage({ type: "check-for-live-updates" })).catch(() => {});
  let dynamic = 0;
  for (let i = 0, last = -1; i < 60; i++) {
    dynamic = await worker.evaluate(async () => (await chrome.declarativeNetRequest.getDynamicRules()).length);
    if (dynamic > 0 && dynamic === last) break;
    last = dynamic;
    await sleep(2000);
  }
  if (dynamic === 0) throw new Error("live lists never arrived: no dynamic rules");
  const dynamicActions = new Map(await worker.evaluate(async () => [...(await chrome.declarativeNetRequest.getDynamicRules()), ...(await chrome.declarativeNetRequest.getSessionRules())].map((r) => [r.id, r.action.type])));
  const actionOf = (rulesetId, ruleId) => (rulesetId === "_dynamic" || rulesetId === "_session" ? dynamicActions.get(ruleId) : staticActions.get(`${rulesetId}/${ruleId}`));

  const check = async (urls) => {
    const out = [];
    for (const url of urls) {
      const matched = await worker.evaluate((u) => chrome.declarativeNetRequest.testMatchOutcome({ url: u, type: "main_frame", tabId: -1 }).then((r) => r.matchedRules).catch(() => []), url);
      out.push({ url, blocked: blocksPage(matched, actionOf), security: blocksPage(matched, actionOf, isSecurityRule) });
    }
    return out;
  };
  const phish = await check(phishUrls);
  const normal = await check(normalUrls);
  const score = { date: today, version: manifest.version, dynamicRules: dynamic, ...scorecard(phish, normal), caughtBySecurityLists: phish.filter((r) => r.security).length };
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, `phish-scorecard-${today}.json`), JSON.stringify({ ...score, missed: phish.filter((r) => !r.blocked).map((r) => r.url) }, null, 2));
  const { falseAlarmUrls, ...line } = score;
  appendFileSync(join(outDir, "phish-history.jsonl"), JSON.stringify(line) + "\n");
  console.log(`Moat ${score.version}: caught ${score.caught} of ${score.phish} live phishing addresses (${score.catchPct}%; ${score.caughtBySecurityLists} by the security lists), false alarms ${score.falseAlarms} of ${score.normal} popular sites`);
  if (falseAlarmUrls.length) console.log(`false alarms: ${falseAlarmUrls.join(" ")}`);
} finally {
  browser.process()?.kill();
}
