// The worker's half of dark mode (content/darkMode.ts): reads stylesheets and
// background pictures from other sites, which a page script may not, and
// starts it in tabs that were open before it was switched on.
import browser from "webextension-polyfill";
import { isLoopbackHost } from "../shared/loopback";
import { QUICK_FIX_PRIORITY } from "../shared/rulePriorities";
import type { DarkFetchResponse } from "../types";

const MAX_BYTES = 5_000_000;
/** A session rule: gone when the browser closes. */
export const DARK_FETCH_RULE_ID = 992_000;
const MAX_HOSTS = 500;
let allowing: Promise<unknown> = Promise.resolve();

/** Moat's lists apply to its own requests too, and some name a company's
 * style server for everyone but that company (LinkedIn's licdn.com), so its
 * pages stayed light. This lets only Moat's own requests through, only to
 * servers a page already loaded a stylesheet from, and never past the
 * dangerous-site lists. */
function allowOwnRequests(host: string): Promise<void> {
  const result = allowing.then(async () => {
    const rules = await browser.declarativeNetRequest.getSessionRules();
    const hosts = rules.find((rule) => rule.id === DARK_FETCH_RULE_ID)?.condition.requestDomains ?? [];
    if (hosts.includes(host)) return;
    await browser.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [DARK_FETCH_RULE_ID],
      addRules: [
        {
          id: DARK_FETCH_RULE_ID,
          priority: QUICK_FIX_PRIORITY,
          action: { type: "allow" },
          condition: { requestDomains: [...hosts, host].slice(-MAX_HOSTS), initiatorDomains: [new URL(browser.runtime.getURL("")).hostname], resourceTypes: ["xmlhttprequest"] },
        },
      ],
    });
  });
  allowing = result.catch(() => {});
  return result;
}

/** Never this computer or the home or office network: a page must not get to
 * read those through Moat. */
function isPublicWebUrl(raw: string): boolean {
  if (!URL.canParse(raw)) return false;
  const { protocol, hostname } = new URL(raw);
  if (protocol !== "https:" && protocol !== "http:") return false;
  if (isLoopbackHost(hostname) || !hostname.includes(".") || hostname.startsWith("[")) return false;
  return !/^(0|10|127|169\.254|192\.168|172\.(1[6-9]|2\d|3[01])|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.[\d.]+$/.test(hostname) && !/\.(local|internal|lan|home|arpa)\.?$/.test(hostname);
}

/** Only stylesheets and pictures, and without the person's cookies. */
export async function darkFetch(url: unknown, loaded = false): Promise<DarkFetchResponse | null> {
  if (typeof url !== "string" || !isPublicWebUrl(url)) return null;
  try {
    if (loaded) await allowOwnRequests(new URL(url).hostname);
    const response = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", cache: "force-cache" });
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !isPublicWebUrl(response.url) || !/^(text\/css|image\/)/i.test(type)) return null;
    if (Number(response.headers.get("content-length")) > MAX_BYTES) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length > MAX_BYTES) return null;
    let text = "";
    for (let i = 0; i < bytes.length; i += 32_768) text += String.fromCharCode(...bytes.subarray(i, i + 32_768));
    return { type, data: btoa(text) };
  } catch {
    return null;
  }
}

export async function startInOpenTabs(): Promise<void> {
  const tabs = await browser.tabs.query({ url: ["http://*/*", "https://*/*"], discarded: false });
  // Pages the browser keeps extensions out of just refuse.
  await Promise.allSettled(tabs.map((tab) => browser.scripting.executeScript({ target: { tabId: tab.id! }, files: ["dark-mode.js"] })));
}
