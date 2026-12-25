// Isolated-world content script, scoped only to Google/Bing/DuckDuckGo
// search-results pages (see scripts/manifest.ts). Thin wiring layer over the
// pure matching logic in searchSlopFilter.ts -- this file owns the settings
// gate, the curated-domain-list fetch, and run scheduling; it's the one that
// imports "webextension-polyfill", so it's deliberately NOT unit-tested
// directly (same split as adCollapse.ts/cosmeticFilter.ts).
import browser from "webextension-polyfill";
import { engineConfigFor, runSearchSlopPass } from "./searchSlopFilter";
import { getEffectiveSettingsHere, isDisabled } from "./siteDisabled";
import { effectiveValue } from "../shared/perSiteOverrides";
import type { RecordUsageSignalMessage } from "../types";
import { LIVE_SEARCH_SLOP_KEY } from "../shared/liveSearchSlop";
import { cleanSecurityDomains } from "../shared/liveSecurity";

function reportHidden(count: number): void {
  if (count <= 0) return;
  const message: RecordUsageSignalMessage = {
    type: "record-usage-signal",
    signal: "searchSlop",
    hostname: location.hostname,
    count,
  };
  browser.runtime.sendMessage(message).catch(() => {});
}

/** The list shipped with this version plus the one fetched since. */
async function readSeoSpamDomains(): Promise<string[]> {
  const bundled = fetch(browser.runtime.getURL("rules/seo-spam-domains.json"))
    .then((r) => r.json() as Promise<unknown>)
    .catch(() => []);
  const live = browser.storage.local
    .get(LIVE_SEARCH_SLOP_KEY)
    .then((s) => s[LIVE_SEARCH_SLOP_KEY])
    .catch(() => []);
  const [a, b] = await Promise.all([bundled, live]);
  return cleanSecurityDomains([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]);
}

async function isEnabled(): Promise<boolean> {
  const effective = await getEffectiveSettingsHere();
  return effectiveValue(effective, location.hostname, "hideSeoSpamResults") && !(await isDisabled(effective));
}

async function run(): Promise<void> {
  const config = engineConfigFor(location.hostname);
  if (!config) return;
  if (!(await isEnabled())) return;

  const domains = await readSeoSpamDomains();
  if (domains.length === 0) return;

  const pass = (): void => {
    try {
      reportHidden(runSearchSlopPass(document, location.href, config, domains));
    } catch {
      // Best-effort; never let a filtering pass break the page.
    }
  };

  if (document.readyState === "complete") pass();
  else window.addEventListener("load", pass, { once: true });
}

void run();
