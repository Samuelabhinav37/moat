// Where Moat's time goes on one page: records a Chrome trace with and without
// an extension and sums main-thread work by source (extension scripts, page
// scripts, style, layout) before first paint and before the load event.
//
//   node scripts/perf/trace-cost.mjs <url> [--ext dist/chrome] [--runs 3] [--throttle 4]
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import puppeteer from "puppeteer-core";
import { chromePath } from "../chrome-for-testing.mjs";
import { median } from "../lib/pageCostStats.mjs";

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args.splice(i, 2)[1] : d; };
const ext = flag("ext", "dist/chrome");
const runs = Number(flag("runs", 3));
const throttle = Number(flag("throttle", 4));
const url = args[0] ?? "https://en.wikipedia.org/wiki/Moat";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exe = await chromePath(resolve("."));

// What a trace event counts as. Top-level tasks only, so nothing is counted twice.
function bucket(e) {
  const d = e.args?.data ?? {};
  const src = d.url || d.scriptName || d.stackTrace?.[0]?.url || "";
  if (src.startsWith("chrome-extension://")) return `ext:${src.split("/").pop()}`;
  switch (e.name) {
    case "EvaluateScript": case "FunctionCall": case "TimerFire": case "EventDispatch": case "v8.compile": case "V8.CompileCode": return "page script";
    case "UpdateLayoutTree": case "ScheduleStyleRecalculation": case "ParseAuthorStyleSheet": return "style";
    case "Layout": return "layout";
    case "Paint": case "PaintImage": case "CompositeLayers": return "paint";
    case "ParseHTML": return "parse html";
    default: return null;
  }
}

async function traceOnce(withExt) {
  const browser = await puppeteer.launch({
    executablePath: exe, headless: true, pipe: true,
    userDataDir: mkdtempSync(join(tmpdir(), "tc-")),
    ...(withExt ? { enableExtensions: [resolve(ext)] } : {}),
  });
  if (withExt) { await browser.waitForTarget((t) => t.type() === "service_worker"); await sleep(8000); }
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const cdp = await page.createCDPSession();
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  await page.tracing.start({ categories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "v8.execute", "blink.user_timing", "loading"] });
  await page.goto(url, { waitUntil: "load", timeout: 90000 }).catch(() => {});
  await sleep(1500);
  const raw = await page.tracing.stop();
  await browser.close();
  const events = JSON.parse(Buffer.from(raw).toString("utf8")).traceEvents;
  // The main frame's navigation; its renderer main thread is where the page's work runs.
  const host = new URL(url).host;
  const nav = events.filter((e) => e.name === "navigationStart" && e.args?.data?.isLoadingMainFrame && (e.args.data.documentLoaderURL ?? "").includes(host)).pop();
  const frame = nav?.args?.frame;
  const main = events.filter((e) => e.pid === nav?.pid && e.tid === nav?.tid);
  const t0 = nav.ts;
  const fcp = events.find((e) => e.name === "firstContentfulPaint" && e.args?.frame === frame);
  const load = events.find((e) => e.name === "MarkLoad" && e.args?.data?.frame === frame);
  const marks = { fcp: fcp ? (fcp.ts - t0) / 1000 : NaN, load: load ? (load.ts - t0) / 1000 : NaN };
  const sums = { fcp: {}, load: {} };
  // Top-level: complete events that are not inside another counted event.
  const counted = main.filter((e) => e.ph === "X" && e.dur && bucket(e)).sort((a, b) => a.ts - b.ts);
  let until = 0;
  for (const e of counted) {
    if (e.ts < until) continue;
    until = e.ts + e.dur;
    const at = (e.ts - t0) / 1000;
    for (const k of ["fcp", "load"]) if (at < marks[k]) sums[k][bucket(e)] = (sums[k][bucket(e)] ?? 0) + e.dur / 1000;
  }
  return { marks, sums };
}

const result = { url, ext, throttle, none: [], ext_: [] };
for (let i = 0; i < runs; i++) { result.none.push(await traceOnce(false)); result.ext_.push(await traceOnce(true)); console.error(`run ${i + 1}/${runs}`); }
writeFileSync(".cache/benchmark/trace-cost.json", JSON.stringify(result, null, 1));
const keys = [...new Set([...result.none, ...result.ext_].flatMap((r) => [...Object.keys(r.sums.fcp), ...Object.keys(r.sums.load)]))].sort();
for (const k of ["fcp", "load"]) {
  console.log(`\nbefore ${k}: none ${Math.round(median(result.none.map((r) => r.marks[k])))} ms, with extension ${Math.round(median(result.ext_.map((r) => r.marks[k])))} ms`);
  for (const key of keys) {
    const a = median(result.none.map((r) => r.sums[k][key] ?? 0)), b = median(result.ext_.map((r) => r.sums[k][key] ?? 0));
    if (Math.max(a, b) >= 2) console.log(`  ${key.padEnd(28)} ${String(Math.round(a)).padStart(5)} -> ${String(Math.round(b)).padStart(5)} ms`);
  }
}
