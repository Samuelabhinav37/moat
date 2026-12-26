// Real-browser regression checks: does what a person does (clicks a link,
// waits for a page to fill in, pauses a site) for bugs unit tests missed
// (audit, 2026-12-24). Each fix is checked with its opposite, so repairing one
// can't quietly undo the other: a clicked link stays AND an ad pop-up closes.
//
// Same local-server setup as live-smoke.mjs. Part of "npm run smoke".
//   node scripts/regression-smoke.mjs [extension dir]
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { chromePath } from "./chrome-for-testing.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const extension = resolve(process.argv[2] ?? join(root, "dist", "chrome"));
if (!existsSync(join(extension, "manifest.json"))) {
  console.error(`${extension} has no manifest.json. Run "npm run build" first.`);
  process.exit(1);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Local pages ----------

const TRACKER_LINK = "http://track.hubspot.com/e2t/c/1";
const AFFILIATE_LINK = "http://www.jdoqocy.com/click-1-2";
const AD_POPUP = "http://popads.net/landing";
const AD_HOST = "securepubads.g.doubleclick.net";
const IP = "192.168.1.50";
const IDN = "xn--e1afmkfd.xn--p1ai";
const danger = JSON.parse(readFileSync(join(extension, "rules", "security-hosts.json"), "utf8"))["phishing-urls"].hosts.find((h) => /^[a-z0-9-]+\.[a-z]+$/.test(h));

const button = "display:block;width:240px;height:50px;margin:6px";
const PAY = `<button id="pay" style="${button}" onclick="out.textContent = window.open('http://bank.moat-smoke.test/') ? 'opened' : 'blocked'">Pay</button><p id="out"></p>`;
const PAGES = {
  "links.moat-smoke.test": `
    <a id="email" target="_blank" href="${TRACKER_LINK}" style="${button}">Newsletter link</a>
    <a id="shop" target="_blank" rel="noopener" href="${AFFILIATE_LINK}" style="${button}">Shop link</a>
    <a id="hop" target="_blank" href="http://hop.moat-smoke.test/go" style="${button}">Link that redirects</a>
    <a id="plain" target="_blank" href="http://plain.moat-smoke.test/" onclick="window.open('${AD_POPUP}')" style="${button}">Story, with an ad pop-up behind it</a>
    <button id="ad" onclick="window.open('${AD_POPUP}')" style="${button}">Play</button>
    <button id="blank" onclick="const w=window.open('about:blank');w.location='${AD_POPUP}'" style="${button}">Play 2</button>`,
  "classifieds.moat-smoke.test": `<h1>Cars for sale</h1>
    <div class="ads" id="late"></div>
    <div class="ad-wrap" id="empty" style="height:250px"></div>
    <div class="advertisement" id="label" style="height:250px">Advertisement</div>
    <div class="ad-box" id="scripted" style="height:250px"></div>
    <div id="wrap" style="height:250px"><iframe src="http://${AD_HOST}/x" width="300" height="250"></iframe></div>
    <script>setTimeout(() => {
      late.innerHTML = '<h2><a href="/1">Honda Civic 2015</a></h2><p>One owner</p>';
      const s = document.createElement("script"); s.textContent = "window.adScript = 1"; scripted.append(s);
      scripted.insertAdjacentHTML("beforeend", '<iframe src="http://${AD_HOST}/late"></iframe>');
      wrap.insertAdjacentHTML("beforeend", "<p>Related story</p>");
    }, 4500)</script>`,
  "www.shop-smoke.test": `<h1>Shop</h1><iframe src="http://pay.frame-smoke.test/" width="400" height="200"></iframe><iframe src="http://hidden.frame-smoke.test/" referrerpolicy="no-referrer" width="400" height="200"></iframe><iframe src="http://${danger}/"></iframe>`,
  "pay.frame-smoke.test": PAY,
  "hidden.frame-smoke.test": PAY, // never told which page it is in
  // A site that adds tags by script, and one that links to it with a tag.
  "script-tags.moat-smoke.test": `<h1>Offers</h1><script>if (!location.search) location.replace("/?utm_source=self")</script>`,
  "news.tag-smoke.test": `<a id="tagged" href="http://plain.moat-smoke.test/story?utm_source=news&id=7" style="${button}">Story</a>`,
};
let adHits = 0;
let dangerHits = 0;
let scriptTagLoads = 0;
const server = createServer((req, res) => {
  const host = (req.headers.host ?? "").split(":")[0];
  if (host === AD_HOST) adHits++;
  if (host === danger) dangerHits++;
  if (host === "hop.moat-smoke.test") return res.writeHead(302, { location: TRACKER_LINK }).end();
  // Adds tags to its own address, like ssa.gov/myaccount (2026-12-26).
  if (host === "self-tags.moat-smoke.test" && !req.url.includes("utm_")) return res.writeHead(301, { location: "/account?utm_source=de&utm_medium=sms&utm_id=1" }).end();
  if (host === "script-tags.moat-smoke.test" && !req.url.includes("favicon")) scriptTagLoads++;
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  const plain = `<p>${host}</p><script>fetch("http://${AD_HOST}/ping", { mode: "no-cors" }).catch(() => {})</script>`;
  res.end(`<!doctype html><title>${host}</title>${PAGES[host] ?? plain}`);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));

// ---------- Browser ----------

const userDataDir = mkdtempSync(join(tmpdir(), "moat-regression-"));
const browser = await puppeteer.launch({
  executablePath: await chromePath(root),
  headless: true,
  pipe: true,
  userDataDir,
  enableExtensions: [extension],
  args: [
    `--host-resolver-rules=MAP * 127.0.0.1:${server.address().port}`,
    "--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable",
    ...(process.env.CI ? ["--no-sandbox"] : []),
  ],
});

const results = [];
function check(name, ok, detail = "") {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}

async function open(url, wait = 2500) {
  const page = await browser.newPage();
  await page.goto(url).catch(() => {});
  await page.bringToFront();
  await sleep(wait);
  return page;
}

/** Clicks like a person and returns the addresses of the tabs left open by it. */
async function tabsAfterClick(page, selector, options) {
  await page.bringToFront();
  const before = new Set(browser.targets());
  await page.click(selector, options);
  await sleep(2500);
  const opened = browser.targets().filter((t) => t.type() === "page" && !before.has(t));
  const urls = opened.map((t) => t.url());
  for (const target of opened) await (await target.page())?.close().catch(() => {});
  return urls;
}
const explains = (urls, host) => urls.length === 1 && urls[0].includes("/blocked.html") && urls[0].includes(host);

try {
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    target = browser.targets().find((t) => t.type() === "service_worker" && t.url().startsWith("chrome-extension://"));
    if (!target) await sleep(250);
  }
  const extId = new URL(target.url()).host;
  await sleep(6000); // the first enable of every filter list
  const settings = await open(`chrome-extension://${extId}/options.html`, 800);
  const send = (message) => settings.evaluate((m) => chrome.runtime.sendMessage(m), message);
  const pause = (hostname, disabled = true) => send({ type: "toggle-site", hostname, disabled, from: "popup", site: true });

  // ----- Links a person clicks, and pop-ups they didn't ask for -----
  const links = await open("http://links.moat-smoke.test/");
  let tabs = await tabsAfterClick(links, "#email");
  check("clicked email link: Moat's page explains it", explains(tabs, "track.hubspot.com"), tabs.join(" ") || "tab closed");
  tabs = await tabsAfterClick(links, "#shop");
  check("clicked shopping link (noopener): Moat's page explains it", explains(tabs, "jdoqocy"), tabs.join(" ") || "tab closed");
  tabs = await tabsAfterClick(links, "#shop", { button: "middle" });
  check("middle-clicked link: Moat's page explains it", explains(tabs, "jdoqocy"), tabs.join(" ") || "tab closed");
  tabs = await tabsAfterClick(links, "#hop");
  check("clicked link that redirects to a tracker: Moat's page explains it", explains(tabs, "track.hubspot.com"), tabs.join(" ") || "tab closed");
  tabs = await tabsAfterClick(links, "#ad");
  check("ad pop-up: closed", tabs.length === 0, tabs.join(" "));
  tabs = await tabsAfterClick(links, "#blank");
  check("ad pop-up that starts blank: closed", tabs.length === 0, tabs.join(" "));
  tabs = await tabsAfterClick(links, "#plain");
  check("link with an ad pop-up behind it: only the link's page stays", tabs.length === 1 && tabs[0].includes("plain.moat-smoke.test"), tabs.join(" "));

  // ----- Tracking tags in addresses -----
  const selfTags = await open("http://self-tags.moat-smoke.test/account");
  check("site that adds tags to its own address: opens", selfTags.url().startsWith("http://self-tags.moat-smoke.test/account?utm_"), selfTags.url());
  const scriptTags = await open("http://script-tags.moat-smoke.test/");
  check("site that adds tags by script: loads once more, not forever", scriptTagLoads === 2, `${scriptTagLoads} loads`);
  await scriptTags.close();
  const news = await open("http://news.tag-smoke.test/", 800);
  await Promise.all([news.waitForNavigation().catch(() => {}), news.click("#tagged")]);
  check("link from another site: its tag is removed", news.url() === "http://plain.moat-smoke.test/story?id=7", news.url());

  // ----- Boxes named for ads -----
  const classifieds = await open("http://classifieds.moat-smoke.test/", 3500);
  const height = (id) => classifieds.$eval(`#${id}`, (el) => el.offsetHeight);
  check("empty ad boxes: hidden", (await height("empty")) + (await height("label")) + (await height("wrap")) === 0);
  await sleep(3000);
  check("box that fills in late: shown", (await height("late")) > 0);
  check("box around a blocked ad that gets a story: shown", (await height("wrap")) > 0);
  check("empty ad boxes stay hidden, also when an ad script runs in one", (await height("empty")) + (await height("label")) + (await height("scripted")) === 0);

  // ----- Pausing -----
  const payFrame = async (host = "pay.frame-smoke.test") => {
    const page = await open("http://www.shop-smoke.test/");
    const frame = page.frames().find((f) => f.url().includes(host));
    await (await frame.$("#pay")).click();
    await sleep(800);
    const result = await frame.$eval("#out", (el) => el.textContent);
    await page.close();
    return result;
  };
  check("frame from another site: its pop-up is blocked", (await payFrame()) === "blocked");
  check("frame that can't see its page's address: its pop-up is blocked", (await payFrame("hidden.frame-smoke.test")) === "blocked");
  await pause("www.shop-smoke.test");
  await sleep(1200);
  dangerHits = 0;
  check("paused site: a frame's pop-up opens", (await payFrame()) === "opened");
  check("paused site: also from a frame that can't see its page's address", (await payFrame("hidden.frame-smoke.test")) === "opened");
  check("paused site: a known phishing frame is still blocked", dangerHits === 0, danger);

  const homeSwitch = async (host) => {
    await settings.bringToFront();
    await settings.reload();
    await sleep(1000);
    await settings.evaluate((h) => document.dispatchEvent(new CustomEvent("moat-open-site", { detail: h })), host);
    await sleep(500);
    return settings.$eval("#id-d-sw", (el) => el.getAttribute("aria-checked"));
  };
  check("Home shows the paused site as off, for each of its addresses", (await homeSwitch("www.shop-smoke.test")) === "false" && (await homeSwitch("shop-smoke.test")) === "false");
  await homeSwitch("www.shop-smoke.test");
  await settings.$eval("#id-d-sw", (el) => el.click());
  await sleep(1200);
  check("Home's switch turns the site back on", (await homeSwitch("www.shop-smoke.test")) === "true" && (await payFrame()) === "blocked");

  for (const host of [IP, IDN, "nas"]) {
    adHits = 0;
    await (await open(`http://${host}/`, 1200)).close();
    const on = adHits;
    await pause(host);
    await sleep(1000);
    adHits = 0;
    await (await open(`http://${host}/`, 1200)).close();
    const paused = adHits;
    await pause(host, false);
    await sleep(1000);
    adHits = 0;
    await (await open(`http://${host}/`, 1200)).close();
    check(`pausing ${host} lifts blocking, resuming brings it back`, on === 0 && paused > 0 && adHits === 0, `ad requests: ${on} on, ${paused} paused, ${adHits} resumed`);
  }
  await pause("nas");
  await sleep(800);
  adHits = 0;
  await (await open("http://other.nas/", 1200)).close();
  check("pausing nas doesn't pause addresses ending in .nas", adHits === 0, `${adHits} ad requests`);

  // ----- Always block -----
  for (const host of [IP, IDN]) {
    await send({ type: "add-custom-domain", field: "customBlockedDomains", hostname: host });
    await sleep(800);
    const page = await open(`http://${host}/`, 1500);
    check(`Always block stops ${host}`, page.url().includes("/blocked.html"), page.url());
    await page.close();
  }
} catch (error) {
  check("regression run completed", false, error.stack);
} finally {
  await browser.close();
  server.close();
  try {
    rmSync(userDataDir, { recursive: true, force: true });
  } catch {}
}

const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed.`);
process.exit(failed > 0 ? 1 : 0);
