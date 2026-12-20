// Which Moat rule breaks a site (zero-day plan, phase 4). Give it the page and
// what "working" means; it finds the blocked request or page script to blame.
//   npm run build && node scripts/benchmark/breakage-bisect.mjs --url=https://site/page --check="video" [--js="expr"] [--wait=6000]
// --check: a CSS selector that must be on the page and visible; --js: an
// expression that must be truthy instead. Steps:
//   1. Without Moat: if the check fails here too, the site is broken anyway.
//   2. With Moat (dist/chrome): if the check passes, Moat isn't breaking it.
//   3. The requests Moat blocked or swapped for a stand-in on that load, allowed back a half at a time
//      (session allow rules) until the one or two that matter are left; then
//      Chrome's own matcher names the rule (ruleset and rule id).
//   4. If no request is to blame, the same with Moat's registered page scripts.
// Results: printed, and .cache/benchmark/bisect-<host>.json.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { chromePath } from "../chrome-for-testing.mjs";
import { findCulprits } from "../lib/bisect.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const flags = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => { const i = a.indexOf("="); return i < 0 ? [a.slice(2), "true"] : [a.slice(2, i), a.slice(i + 1)]; }));
if (!flags.url || (!flags.check && !flags.js)) {
  console.error('Usage: node scripts/benchmark/breakage-bisect.mjs --url=https://... --check="css selector" | --js="expression" [--wait=6000]');
  process.exit(1);
}
const wait = Number(flags.wait ?? 6000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ALLOW_PRIORITY = 2_000_000_000;

const launch = async (withMoat) =>
  puppeteer.launch({
    executablePath: await chromePath(root),
    headless: true,
    pipe: true,
    userDataDir: mkdtempSync(join(tmpdir(), "bisect-")),
    ...(withMoat ? { enableExtensions: [join(root, "dist", "chrome")] } : {}),
  });

/** Loads the page once; returns whether the check passed and what Moat blocked. */
async function load(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const blocked = new Set();
  const cdp = await page.createCDPSession();
  await cdp.send("Network.enable");
  const urls = new Map();
  cdp.on("Network.requestWillBeSent", (e) => {
    // Moat swaps some scripts for a harmless stand-in: a redirect to its own package.
    if (e.redirectResponse && e.request.url.startsWith("chrome-extension://")) blocked.add(e.redirectResponse.url.split("#")[0]);
    else urls.set(e.requestId, e.request.url);
  });
  cdp.on("Network.loadingFailed", (e) => {
    if (e.errorText === "net::ERR_BLOCKED_BY_CLIENT" && urls.has(e.requestId)) blocked.add(urls.get(e.requestId).split("#")[0]);
  });
  await page.goto(flags.url, { waitUntil: "domcontentloaded", timeout: 45000 }).catch(() => {});
  await sleep(wait);
  const ok = await page
    .evaluate(
      (check, js) => {
        if (js) return !!(0, eval)(js);
        const el = document.querySelector(check);
        if (!el) return false;
        const box = el.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && getComputedStyle(el).visibility !== "hidden";
      },
      flags.check ?? "",
      flags.js ?? ""
    )
    .catch(() => false);
  await page.close();
  return { ok, blocked: [...blocked] };
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const plain = await launch(false);
const baseline = await load(plain);
await plain.close();
if (!baseline.ok) {
  console.log("The check fails without Moat too: the site is broken anyway, or the check is wrong.");
  process.exit(2);
}

const browser = await launch(true);
const report = { url: flags.url, check: flags.check ?? flags.js, when: new Date().toISOString() };
try {
  const target = await browser.waitForTarget((t) => t.type() === "service_worker" && t.url().startsWith("chrome-extension://"));
  const worker = await target.worker();
  await sleep(4000); // first-run settings and rule setup
  const first = await load(browser);
  report.blockedRequests = first.blocked.length;
  if (first.ok) {
    console.log("The check passes with Moat: Moat isn't breaking this page (or not every time).");
    process.exit(0);
  }
  console.log(`Broken with Moat. ${first.blocked.length} requests blocked on the page.`);

  // Step 3: blocked requests.
  let probes = 0;
  const requestCulprits = await findCulprits(first.blocked, async (allowed) => {
    probes++;
    await worker.evaluate(
      async (rules) => {
        const old = (await chrome.declarativeNetRequest.getSessionRules()).map((r) => r.id);
        await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: old, addRules: rules });
      },
      allowed.map((url, i) => ({ id: 900_000 + i, priority: ALLOW_PRIORITY, action: { type: "allow" }, condition: { regexFilter: `^${escapeRegex(url)}$`.slice(0, 2000) } }))
    );
    return (await load(browser)).ok;
  });
  await worker.evaluate(async () => chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: (await chrome.declarativeNetRequest.getSessionRules()).map((r) => r.id) }));
  if (requestCulprits.length) {
    report.requests = await worker.evaluate(
      async (list) =>
        Promise.all(
          list.map(async (url) => {
            const out = await chrome.declarativeNetRequest.testMatchOutcome({ url, type: "script", tabId: -1 }).catch(() => ({ matchedRules: [] }));
            const other = out.matchedRules.length ? out : await chrome.declarativeNetRequest.testMatchOutcome({ url, type: "xmlhttprequest", tabId: -1 }).catch(() => ({ matchedRules: [] }));
            return { url, rules: other.matchedRules.map((r) => `${r.rulesetId}/${r.ruleId}`) };
          })
        ),
      requestCulprits
    );
    console.log(`Found in ${probes} reloads. Blocked requests that break it:`);
    for (const r of report.requests) console.log(`  ${r.url}\n    rule: ${r.rules.join(", ") || "(type other than script/xhr; check by hand)"}`);
  } else {
    // Step 4: Moat's registered page scripts.
    const scripts = await worker.evaluate(() => chrome.scripting.getRegisteredContentScripts());
    const ids = scripts.map((s) => s.id);
    const scriptCulprits = await findCulprits(ids, async (off) => {
      probes++;
      await worker.evaluate(async (offIds, all) => {
        const now = (await chrome.scripting.getRegisteredContentScripts()).map((s) => s.id);
        const back = all.filter((s) => !offIds.includes(s.id) && !now.includes(s.id));
        if (back.length) await chrome.scripting.registerContentScripts(back);
        const drop = offIds.filter((id) => now.includes(id));
        if (drop.length) await chrome.scripting.unregisterContentScripts({ ids: drop });
      }, off, scripts);
      return (await load(browser)).ok;
    });
    report.scripts = scriptCulprits;
    if (scriptCulprits.length) console.log(`Found in ${probes} reloads. Page scripts that break it: ${scriptCulprits.join(", ")}`);
    else console.log(`Not a blocked request or a registered page script (${probes} reloads). Look at the hiding rules and the manifest's own scripts.`);
  }
} finally {
  await browser.close();
}
mkdirSync(join(root, ".cache", "benchmark"), { recursive: true });
writeFileSync(join(root, ".cache", "benchmark", `bisect-${new URL(flags.url).hostname}.json`), JSON.stringify(report, null, 2));
