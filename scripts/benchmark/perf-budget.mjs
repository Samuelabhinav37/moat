// Performance budget: Moat vs uBO Lite, whole-Chrome CPU and memory.
//   npm run build && node scripts/benchmark/fetch-competitors.mjs   (once, for uBO Lite)
//   node scripts/benchmark/perf-budget.mjs [--rounds=3] [--only=moat] [--ext=dir]   budget check, ~4 min a round
//   node scripts/benchmark/perf-budget.mjs --soak=240 --tabs=30   long session, Moat only
// Budget run: per round, uBO Lite then Moat each get a fresh profile, open 6 ad-heavy
// sites in 6 tabs, scroll them, then sit 60 s with the tabs open. CPU = OS kernel+user
// seconds of every Chrome process; memory = their working set at the end; "worker
// asleep" = share of 2 s polls with no extension service worker running. Fails (exit 1)
// when Moat's medians break scripts/benchmark/perf-budget.json.
// Soak run: N tabs over a longer site list, 3 reloaded every 5 minutes; fails when
// memory keeps growing after warm-up. Live sites: treat single-digit % as noise.
// Results: .cache/benchmark/perf-budget-<date>.json, perf-soak-<date>.json.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { chromePath } from "../chrome-for-testing.mjs";
import { perfVerdict, soakVerdict, summarizeRuns } from "../lib/perfVerdict.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const outDir = join(root, ".cache", "benchmark");
const flags = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => { const [k, v] = a.slice(2).split("="); return [k, v ?? "true"]; }));
const budget = JSON.parse(readFileSync(join(root, "scripts", "benchmark", "perf-budget.json"), "utf8"));
const EXT = { moat: flags.ext ? resolve(flags.ext) : join(root, "dist", "chrome"), ubol: join(outDir, "ext", "ubol") };
const SITES = ["https://www.cnn.com/", "https://weather.com/", "https://www.theverge.com/", "https://www.allrecipes.com/", "https://www.dailymail.co.uk/home/index.html", "https://www.forbes.com/"];
const SOAK_SITES = [...SITES, "https://www.bbc.com/news", "https://www.nytimes.com/", "https://www.reddit.com/r/news/", "https://www.youtube.com/", "https://en.wikipedia.org/wiki/Special:Random", "https://www.espn.com/", "https://www.accuweather.com/", "https://www.imdb.com/", "https://www.foxnews.com/", "https://www.washingtonpost.com/"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exe = await chromePath(root);
const today = new Date().toISOString().slice(0, 10);

// Every process under the browser: CPU seconds, memory MB, and its kind.
function snapshot(rootPid) {
  let rows;
  if (process.platform === "win32") {
    const ps = "Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,CommandLine,KernelModeTime,UserModeTime,WorkingSetSize | ConvertTo-Json -Compress";
    rows = JSON.parse(execFileSync("pwsh", ["-NoProfile", "-Command", ps], { maxBuffer: 64 << 20 }).toString()).map((r) => ({
      pid: r.ProcessId, ppid: r.ParentProcessId, args: r.CommandLine ?? "",
      cpu: (Number(r.KernelModeTime) + Number(r.UserModeTime)) / 1e7, mb: Number(r.WorkingSetSize) / 1048576,
    }));
  } else {
    // procps: times = cumulative CPU seconds, rss in KiB (Linux only).
    rows = execFileSync("ps", ["-A", "-o", "pid=,ppid=,rss=,times=,args="], { maxBuffer: 64 << 20 }).toString().trim().split("\n").map((l) => {
      const [pid, ppid, rss, times, ...args] = l.trim().split(/\s+/);
      return { pid: Number(pid), ppid: Number(ppid), args: args.join(" "), cpu: Number(times), mb: Number(rss) / 1024 };
    });
  }
  const kids = new Map();
  for (const r of rows) (kids.get(r.ppid) ?? kids.set(r.ppid, []).get(r.ppid)).push(r);
  const out = new Map();
  const add = (r) => {
    const kind = r.args.includes("--extension-process") ? "extension" : r.args.includes("--type=renderer") ? "renderer" : r.args.includes("--type=gpu") ? "gpu" : r.args.includes("--type=") ? "utility" : "browser";
    out.set(r.pid, { kind, cpu: r.cpu, mb: r.mb });
    for (const k of kids.get(r.pid) ?? []) add(k);
  };
  const self = rows.find((r) => r.pid === rootPid);
  if (self) add(self);
  return out;
}

const cpuBetween = (a, b) => [...b].reduce((s, [pid, v]) => s + v.cpu - (a.get(pid)?.cpu ?? 0), 0);
const memOf = (s) => [...s.values()].reduce((t, v) => t + v.mb, 0);
const memByKind = (s) => { const o = {}; for (const v of s.values()) o[v.kind] = Math.round((o[v.kind] ?? 0) + v.mb); return o; };

async function launch(name) {
  const browser = await puppeteer.launch({
    executablePath: exe, headless: true, pipe: true,
    userDataDir: mkdtempSync(join(tmpdir(), "perf-")),
    args: ["--window-size=1280,900"],
    enableExtensions: [EXT[name]],
  });
  await sleep(15000);
  for (const p of await browser.pages()) if (p.url().startsWith("chrome-extension://")) await p.close();
  // Polls the target list (no attach, so it can't keep the worker alive).
  const polls = { awake: 0, total: 0 };
  const timer = setInterval(async () => {
    const awake = browser.targets().some((t) => t.type() === "service_worker" && t.url().startsWith("chrome-extension://"));
    polls.total++; if (awake) polls.awake++;
  }, 2000);
  return { browser, pid: browser.process().pid, polls, stop: () => clearInterval(timer) };
}

async function openTab(browser, url) {
  const p = await browser.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  await p.setUserAgent((await browser.userAgent()).replace("HeadlessChrome", "Chrome"));
  await p.goto(url, { waitUntil: "load", timeout: 45000 }).catch(() => {});
  for (let y = 0; y < 8; y++) { await p.evaluate(() => window.scrollBy(0, 900)).catch(() => {}); await sleep(400); }
  return p;
}

async function budgetRun(name) {
  const s = await launch(name);
  const s0 = snapshot(s.pid);
  for (const url of SITES) await openTab(s.browser, url);
  await sleep(60000);
  const s1 = snapshot(s.pid);
  s.stop();
  await s.browser.close();
  return { cpuS: Math.round(cpuBetween(s0, s1) * 10) / 10, memMB: Math.round(memOf(s1)), workerAsleepPct: s.polls.total ? Math.round((1 - s.polls.awake / s.polls.total) * 100) : 100, memByKind: memByKind(s1) };
}

async function soak(minutes, tabs) {
  const s = await launch("moat");
  const s0 = snapshot(s.pid);
  const pages = [];
  for (let i = 0; i < tabs; i++) pages.push(await openTab(s.browser, SOAK_SITES[i % SOAK_SITES.length]));
  const t0 = Date.now();
  const samples = [];
  let next = 0;
  for (;;) {
    const min = Math.round((Date.now() - t0) / 60000);
    const snap = snapshot(s.pid);
    samples.push({ min, memMB: Math.round(memOf(snap)), cpuS: Math.round(cpuBetween(s0, snap)), workerAsleepPct: s.polls.total ? Math.round((1 - s.polls.awake / s.polls.total) * 100) : 100, memByKind: memByKind(snap) });
    console.log(JSON.stringify(samples.at(-1)));
    if (min >= minutes) break;
    for (let k = 0; k < 3; k++) { const p = pages[next++ % pages.length]; await p.reload({ waitUntil: "load", timeout: 45000 }).catch(() => {}); }
    await sleep(5 * 60000);
  }
  s.stop();
  await s.browser.close();
  return samples;
}

mkdirSync(outDir, { recursive: true });
if (flags.soak) {
  const minutes = Number(flags.soak === "true" ? 240 : flags.soak);
  const samples = await soak(minutes, Number(flags.tabs ?? 30));
  writeFileSync(join(outDir, `perf-soak-${today}.json`), JSON.stringify({ minutes, tabs: Number(flags.tabs ?? 30), samples }, null, 2));
  const reasons = soakVerdict(samples, budget);
  console.log(reasons.length ? `SOAK OVER BUDGET\n- ${reasons.join("\n- ")}` : "soak inside budget");
  process.exit(reasons.length ? 1 : 0);
}

const runs = { moat: [], ubol: [] };
const rounds = Number(flags.rounds ?? 3);
for (let round = 1; round <= rounds; round++) {
  for (const name of flags.only ? [flags.only] : ["ubol", "moat"]) {
    const r = await budgetRun(name);
    runs[name].push(r);
    console.log(`round ${round} ${name.padEnd(4)} cpu ${r.cpuS} s  mem ${r.memMB} MB  worker asleep ${r.workerAsleepPct}%  ${JSON.stringify(r.memByKind)}`);
  }
}
// One side only: an experiment, no verdict and no results file overwritten.
if (flags.only) process.exit(0);
const reasons = perfVerdict(runs.moat, runs.ubol, budget);
writeFileSync(join(outDir, `perf-budget-${today}.json`), JSON.stringify({ budget, runs, medians: { moat: summarizeRuns(runs.moat), ubol: summarizeRuns(runs.ubol) }, reasons }, null, 2));
console.log(reasons.length ? `OVER BUDGET\n- ${reasons.join("\n- ")}` : "inside budget");
process.exit(reasons.length ? 1 : 0);
