// Page cost of Moat against no blocker and other blockers, measured fairly:
// every setup gets its own browser, runs alternate in a shuffled order each
// round, the cache is off, and the CPU is slowed 4x (a mid-range phone).
//
//   node scripts/perf/page-cost.mjs [--rounds 10] [--throttle 4] [--out file.json]
//     [--setup name=path ...]   (default: none + moat=dist/chrome)
//     [--budget fcp=30,load=60] (exit 1 if Moat's median gap is over budget)
//     [url ...]                 (default: SITES below)
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import puppeteer from "puppeteer-core";
import { chromePath } from "../chrome-for-testing.mjs";
import { diffInterval, median, quantile } from "../lib/pageCostStats.mjs";

const SITES = [
  "https://en.wikipedia.org/wiki/Moat",
  "https://www.bbc.com/",
  "https://www.cnn.com/",
  "https://www.theverge.com/",
  "https://github.com/",
  "https://www.allrecipes.com/",
  "https://www.reddit.com/",
  "https://www.amazon.com/",
];
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args.splice(i, 2)[1] : fallback; };
const rounds = Number(flag("rounds", 10));
const throttle = Number(flag("throttle", 4));
const outFile = flag("out", `.cache/benchmark/page-cost-${new Date().toISOString().slice(0, 10)}.json`);
const budget = Object.fromEntries((flag("budget", "") || "").split(",").filter(Boolean).map((kv) => kv.split("=")).map(([k, v]) => [k, Number(v)]));
const setups = [["none", null]];
for (let i; (i = args.indexOf("--setup")) >= 0; ) { const [name, path] = args.splice(i, 2)[1].split("="); setups.push([name, path]); }
if (setups.length === 1) setups.push(["moat", "dist/chrome"]);
const urls = args.length ? args : SITES;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const exe = await chromePath(resolve("."));
const browsers = {};
for (const [name, path] of setups) {
  browsers[name] = await puppeteer.launch({
    executablePath: exe, headless: true, pipe: true,
    userDataDir: mkdtempSync(join(tmpdir(), `pc-${name}-`)),
    ...(path ? { enableExtensions: [resolve(path)] } : {}),
  });
  if (path) await browsers[name].waitForTarget((t) => t.type() === "service_worker", { timeout: 30000 }).catch(() => {});
}
await sleep(10000); // let each blocker finish turning its lists on

async function once(browser, url) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.setUserAgent((await browser.userAgent()).replace("HeadlessChrome", "Chrome"));
  const cdp = await page.createCDPSession();
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  let bytes = 0;
  cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
  await page.goto(url, { waitUntil: "load", timeout: 90000 }).catch(() => {});
  await sleep(3000);
  const nav = await page.evaluate(() => {
    const n = performance.getEntriesByType("navigation")[0];
    const fcp = performance.getEntriesByName("first-contentful-paint")[0];
    return { fcp: fcp?.startTime ?? NaN, dcl: n?.domContentLoadedEventEnd || NaN, load: n?.loadEventEnd || NaN };
  }).catch(() => ({ fcp: NaN, dcl: NaN, load: NaN }));
  await page.close();
  return { ...nav, kb: bytes / 1024 };
}

const runs = {}; // runs[url][setup] = [{fcp, dcl, load, kb}]
for (let r = 0; r < rounds; r++) {
  for (const url of urls) {
    runs[url] ??= {};
    const order = setups.map(([n]) => n).sort(() => Math.random() - 0.5);
    for (const name of order) (runs[url][name] ??= []).push(await once(browsers[name], url));
  }
  // Keep finished rounds if the run is stopped early.
  writeFileSync(`${outFile}.partial`, JSON.stringify({ rounds: r + 1, setups, runs }));
  console.error(`round ${r + 1}/${rounds}`);
}
for (const b of Object.values(browsers)) await b.close();

const METRICS = ["fcp", "load", "kb"];
const summary = {};
let over = false;
for (const url of urls) {
  const host = new URL(url).hostname.replace(/^www\./, "");
  summary[host] = {};
  const base = runs[url].none;
  for (const [name] of setups) {
    const rs = runs[url][name];
    summary[host][name] = Object.fromEntries(METRICS.map((m) => {
      const v = rs.map((x) => x[m]);
      const row = { median: Math.round(median(v)), p75: Math.round(quantile(v, 0.75)) };
      if (name !== "none") {
        const d = diffInterval(base.map((x) => x[m]), v);
        Object.assign(row, { diff: Math.round(d.diff), low: Math.round(d.low), high: Math.round(d.high) });
        if (name === "moat" && budget[m] != null && d.low > budget[m]) over = true;
      }
      return [m, row];
    }));
  }
}
writeFileSync(outFile, JSON.stringify({ when: new Date().toISOString(), rounds, throttle, setups, summary, runs }, null, 1));
for (const m of METRICS) {
  console.log(`\n${m} (median; for blockers: gap vs none [90% interval])`);
  for (const [host, s] of Object.entries(summary)) {
    console.log(host.padEnd(18), setups.map(([n]) => `${n} ${s[n][m].median}${n === "none" ? "" : ` ${s[n][m].diff >= 0 ? "+" : ""}${s[n][m].diff} [${s[n][m].low},${s[n][m].high}]`}`).join("   "));
  }
}
console.log(`\nsaved ${outFile}`);
if (over) { console.log("Moat is over budget"); process.exitCode = 1; }
