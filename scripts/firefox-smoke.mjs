// Firefox runtime check: loads dist/firefox with web-ext (the same way as
// about:debugging's "Load Temporary Add-on") in headless Firefox, and checks
// that requests to well-known ad and tracker hosts are blocked.
//
// Why it exists: until 0.11.183 nothing ran the Firefox build. Firefox gives
// each extension 30,000 static rules, Moat's default needs ~68,000, and the
// old fallback switched off everything but the security lists, so Firefox
// blocked almost no ads for weeks with CI green.
//
// No internet needed: Firefox's network.dns.forceResolve sends every
// hostname to 127.0.0.1, where this script's server answers. A request that
// fails was stopped by Moat; one that succeeds reached the local server.
//
//   npm run smoke:firefox            (FIREFOX=/path/to/firefox to override)
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { appendFileSync, cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const firefox =
  process.env.FIREFOX ??
  (process.platform === "win32" && existsSync("C:/Program Files/Mozilla Firefox/firefox.exe")
    ? "C:/Program Files/Mozilla Firefox/firefox.exe"
    : "firefox");

// Must be blocked by the lists Firefox keeps (ads, trackers, pop-ups, scam,
// badware), whatever else doesn't fit.
const MUST_BLOCK = [
  "pagead2.googlesyndication.com", // ads
  "securepubads.g.doubleclick.net", // ads
  "c.amazon-adsystem.com", // ads
  "ads.pubmatic.com", // ads
  "www.googletagmanager.com", // trackers
  "www.google-analytics.com", // trackers
  "static.hotjar.com", // trackers
  "cdn.taboola.com", // trackers
  "bat.bing.com", // trackers
];
// Must load: proves the page, the server and Firefox's networking work, so a
// blocked result above means Moat and nothing else.
const MUST_LOAD = ["moat-smoke-control.example"];

// A copy of the build that starts with one site paused: a frame there must be
// free to open its window. Firefox before 148 has no location.ancestorOrigins,
// and a frame with referrerpolicy=no-referrer never says where it is, so both
// are tried: "hidden" on this Firefox, everything on an older one
// (MOAT_OLD_FIREFOX=1 takes the property away).
const PAUSED = "paused-shop.example";
const FRAMES = { plain: "pay-plain.example", hidden: "pay-hidden.example" };
const extension = mkdtempSync(join(tmpdir(), "moat-firefox-"));
cpSync("dist/firefox", extension, { recursive: true });
appendFileSync(join(extension, "background.js"), `
;setTimeout(async () => {
  const stored = (await chrome.storage.local.get("settings")).settings ?? {};
  if (!stored.disabledSites?.length) await chrome.storage.local.set({ settings: { ...stored, disabledSites: ["${PAUSED}"] } });
}, 5000);`);
if (process.env.MOAT_OLD_FIREFOX) {
  for (const file of readdirSync(extension).filter((f) => f.endsWith(".js"))) {
    const path = join(extension, file);
    writeFileSync(path, readFileSync(path, "utf8").replaceAll("ancestorOrigins", "ancestorOriginsMissing"));
  }
}

let port = 0;
// Opens a window with no click, which is what the frame guard stops, and says
// whether it opened (Firefox's own pop-up blocker is off below).
const frame = () => `<!doctype html><script>setTimeout(() => {
  let opened = false;
  try { opened = !!window.open("http://ad-window.example:${port}/blank"); } catch {}
  parent.postMessage({ [location.hostname]: opened }, "*");
}, 2000);</script>`;
const framed = (next) => `<!doctype html><script>
const opened = {};
addEventListener("message", async (e) => {
  Object.assign(opened, e.data);
  if (Object.keys(opened).length < 2) return;
  await fetch("/frames", { method: "POST", body: JSON.stringify({ [location.hostname]: opened }) });
  ${next ? `location.href = "${next}";` : ""}
});
</script><iframe src="http://${FRAMES.plain}:${port}/frame"></iframe><iframe referrerpolicy="no-referrer" src="http://${FRAMES.hidden}:${port}/frame"></iframe>`;
// The page reloads once: the Admiral guard is a registered content script
// (background/optionalContentScripts.ts), so it only reaches pages loaded
// after Moat's first start-up registers it.
const page = () => `<!doctype html><title>firefox smoke</title><script>
if (!sessionStorage.moatReloaded) {
  sessionStorage.moatReloaded = "1";
  setTimeout(() => location.reload(), 12000);
} else setTimeout(async () => {
  const hosts = ${JSON.stringify([...MUST_BLOCK, ...MUST_LOAD])};
  const results = await Promise.all(hosts.map((h) =>
    fetch("http://" + h + ":${port}/script.js", { mode: "no-cors", cache: "no-store" }).then(() => [h, "loaded"], () => [h, "blocked"])
  ));
  let admiral = "loaded";
  try { window.admiral = function () {}; } catch { admiral = "blocked"; }
  results.push(["admiral-guard", admiral]);
  await fetch("/result", { method: "POST", body: JSON.stringify(results) });
  location.href = "http://${PAUSED}:${port}/framed";
}, 3000);
</script>`;

let report;
const reported = new Promise((resolve) => (report = resolve));
const RUNNING = "running-shop.example";
let results = null;
const frames = {};
const server = createServer((req, res) => {
  if (req.method === "POST") {
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      res.end("ok");
      if (req.url === "/result") results = JSON.parse(body);
      else Object.assign(frames, JSON.parse(body));
      if (results && frames[PAUSED] && frames[RUNNING]) report();
    });
    return;
  }
  if (req.url === "/script.js") {
    res.setHeader("content-type", "text/javascript");
    res.end("/* reached the local server */");
    return;
  }
  res.setHeader("content-type", "text/html");
  const host = req.headers.host.split(":")[0];
  if (req.url === "/framed") return res.end(framed(host === PAUSED ? `http://${RUNNING}:${port}/framed` : ""));
  res.end(req.url === "/frame" ? frame() : req.url === "/blank" ? "" : page());
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
port = server.address().port;

const child = spawn(
  process.execPath,
  [
    "node_modules/web-ext/bin/web-ext.js",
    "run",
    "--target=firefox-desktop",
    `--source-dir=${extension}`,
    `--firefox=${firefox}`,
    "--arg=-headless",
    "--no-reload",
    "--no-input",
    "--pref=network.dns.forceResolve=127.0.0.1",
    "--pref=network.proxy.type=0",
    "--pref=dom.disable_open_during_load=false",
    `--start-url=http://moat-smoke-page.example:${port}/`,
  ],
  { stdio: ["ignore", "pipe", "pipe"] }
);
let log = "";
child.stdout.on("data", (d) => (log += d));
child.stderr.on("data", (d) => (log += d));

const timer = setTimeout(report, 120_000);
await reported;
clearTimeout(timer);
child.kill();
if (process.platform === "win32") spawn("taskkill", ["/F", "/T", "/PID", String(child.pid)], { stdio: "ignore" });
server.close();
rmSync(extension, { recursive: true, force: true });

if (!results) {
  console.error("FAIL  Firefox never reported back. web-ext output:\n" + log.slice(-2000));
  process.exit(1);
}
const outcome = Object.fromEntries(results);
let failed = 0;
for (const host of MUST_BLOCK) {
  const ok = outcome[host] === "blocked";
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  blocked: ${host}`);
}
for (const host of MUST_LOAD) {
  const ok = outcome[host] === "loaded";
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  loaded (control): ${host}`);
}
{
  const ok = outcome["admiral-guard"] === "blocked";
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  Admiral's anti-adblock bootstrap can't start (window.admiral)`);
}
let total = results.length;
for (const [site, want, what] of [[PAUSED, true, "paused site: a frame's pop-up opens"], [RUNNING, false, "Moat on: a frame's pop-up is blocked"]]) {
  for (const [kind, host] of Object.entries(FRAMES)) {
    const got = frames[site]?.[host];
    const ok = got === want;
    total++;
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${what} (${kind} frame)${got === undefined ? "  (no answer)" : ""}`);
  }
}
console.log(`\n${total - failed}/${total} Firefox checks passed`);
process.exit(failed ? 1 : 0);
