import browser from "webextension-polyfill";
import type { DiagnosticsHeuristicRow, GetLogEntriesMessage, LogEntriesResponse } from "../types";
import { LIVE_DYNAMIC_RULE_ID_START, MAX_LIVE_DYNAMIC_RULES } from "../background/liveRedirectRules";
import { HEURISTIC_DEFS } from "../shared/heuristicScope";
import { applyStaticI18n, getMessageOrFallback } from "../shared/i18n";

function tFallback(key: string, fallback: string, substitutions?: string | string[]): string {
  return getMessageOrFallback((k, s) => browser.i18n.getMessage(k, s), key, fallback, substitutions);
}

applyStaticI18n(document, (key, subs) => browser.i18n.getMessage(key, subs));


async function getDiagnostics(): Promise<LogEntriesResponse> {
  const message: GetLogEntriesMessage = { type: "get-log-entries" };
  return browser.runtime.sendMessage(message) as Promise<LogEntriesResponse>;
}

function formatTime(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleTimeString(undefined, { hour12: false }) + "." + String(d.getMilliseconds()).padStart(3, "0");
}

/** Whether this rule id fell within the live-update channel's reserved dynamic-rule range
 * (see liveRedirectRules.ts) -- distinct from the custom block/allow ranges below it. */
function isLiveRule(ruleId: number): boolean {
  return ruleId >= LIVE_DYNAMIC_RULE_ID_START && ruleId < LIVE_DYNAMIC_RULE_ID_START + MAX_LIVE_DYNAMIC_RULES;
}

/** What a page check did, as a plain sentence ("Said no to the cookie banner"). */
function firedSentence(id: DiagnosticsHeuristicRow["id"]): string {
  switch (id) {
    case "grayscaleAds":
      return tFallback("diagnosticsDidGrayscale", "Dimmed YouTube ads");
    case "feedAdRemoval":
      return tFallback("diagnosticsDidFeed", "Hid sponsored posts");
    case "cookieBannerReject":
      return tFallback("diagnosticsDidConsent", "Said no to the cookie banner");
    case "searchSlop":
      return tFallback("diagnosticsDidSearchSlop", "Hid low-quality search results");
    case "leakedPasswordCheck":
      return tFallback("diagnosticsDidLeakedPassword", "Checked a password for leaks");
    case "fingerprint":
      return tFallback("diagnosticsDidFingerprint", "Stopped the site recognizing your device");
    case "cnameUncloak":
      return tFallback("diagnosticsDidCname", "Caught hidden trackers");
  }
}

/** Hedged, never a confirmed-error claim -- "hasn't run" is an inference. A feed
 * scanner that hasn't fired may mean the site's markup changed, or may just
 * mean the user hasn't scrolled past a sponsored post yet. */
function silentDetailFor(id: DiagnosticsHeuristicRow["id"]): string {
  switch (id) {
    case "grayscaleAds":
      return tFallback(
        "diagnosticsSilentGrayscale",
        "No ad to dim yet. If that seems wrong, YouTube's player markup may have changed."
      );
    case "feedAdRemoval":
      return tFallback(
        "diagnosticsSilentFeed",
        "Nothing sponsored has shown up in the feed yet. Could also mean the site's markup changed."
      );
    case "cookieBannerReject":
      return tFallback("diagnosticsSilentConsent", "This page probably didn't show a cookie banner.");
    case "searchSlop":
      return tFallback("diagnosticsSilentSearchSlop", "None of this search's results matched the filter.");
    case "leakedPasswordCheck":
      return tFallback(
        "diagnosticsSilentLeakedPassword",
        "Only runs once you actually type a password into a field on this page."
      );
    case "fingerprint":
      return tFallback("diagnosticsSilentFingerprint", "Nothing needed disguising on this page load.");
    case "cnameUncloak":
      return tFallback("diagnosticsSilentCname", "This page probably has no disguised trackers to catch.");
  }
}

function plainRow(text: string, detail?: string, state?: string): HTMLElement {
  const row = document.createElement("div");
  row.className = "gm-row";
  const t = document.createElement("span");
  t.className = "t";
  const main = document.createElement("span");
  main.textContent = text;
  t.append(main);
  if (detail) {
    const small = document.createElement("small");
    small.textContent = detail;
    t.append(small);
  }
  row.append(t);
  if (state) {
    const v = document.createElement("span");
    v.className = "v";
    v.textContent = state;
    row.append(v);
  }
  return row;
}

/** The page's rows: what Moat did, then the checks that apply here but haven't run. */
export function pageRows(response: Pick<LogEntriesResponse, "blocked" | "heuristics">): HTMLElement[] {
  const blocked = response.blocked ?? 0;
  const rows = [
    plainRow(
      blocked > 0
        ? tFallback("diagnosticsDidBlock", `Blocked ${blocked.toLocaleString()} ads and trackers`, blocked.toLocaleString())
        : tFallback("diagnosticsDidBlockNone", "Nothing blocked yet")
    ),
  ];
  const byId = new Map(response.heuristics.map((row) => [row.id, row]));
  const watched = HEURISTIC_DEFS.map((def) => ({ def, row: byId.get(def.id) })).filter(({ row }) => row?.on && row.appliesHere);
  for (const { def, row } of watched) if (row!.fired) rows.push(plainRow(firedSentence(def.id)));
  for (const { def, row } of watched) if (!row!.fired) rows.push(plainRow(tFallback(...def.titleKey), silentDetailFor(def.id), tFallback("diagnosticsHasntRun", "Hasn't run")));
  return rows;
}

// Rules that match without stopping anything (allow exceptions, header
// edits, URL cleaning): the same list the popup leaves out of its count.
// With "Blocked requests only" on (the default) the log leaves them out
// too, so it shows what was actually stopped.
let uncounted: Map<string, Set<number>> | null = null;

async function loadUncounted(): Promise<Map<string, Set<number>>> {
  if (uncounted) return uncounted;
  try {
    const data = (await (await fetch(browser.runtime.getURL("rules/uncounted-rules.json"))).json()) as Record<string, number[]>;
    uncounted = new Map(Object.entries(data).map(([id, ruleIds]) => [id, new Set(ruleIds)]));
  } catch {
    uncounted = new Map();
  }
  return uncounted;
}

/** The newest rows first, a page at a time, so a long session doesn't
 * build a page thousands of rows tall. */
const PAGE_SIZE = 200;
let shown = PAGE_SIZE;

/** The answer as the page title: "Moat is working on example.com". */
export function summarize(response: Pick<LogEntriesResponse, "hostname">): string {
  if (!response.hostname) return tFallback("diagnosticsTitleNoSite", "Open a website, then come back and check again");
  return tFallback("diagnosticsTitleWorking", `Moat is working on ${response.hostname}`, response.hostname);
}

/** Copy details: version, browser and what ran. Never the page address. */
export function detailsText(response: Pick<LogEntriesResponse, "blocked" | "heuristics" | "entries">, version: string, userAgent: string): string {
  const lines = [`Moat ${version}`, userAgent, `blocked: ${response.blocked ?? 0}`, `rule matches: ${response.entries.length}`];
  for (const row of response.heuristics) {
    lines.push(`${row.id}: ${!row.on ? "off" : !row.appliesHere ? "n/a" : row.fired ? `ran ${row.fired.count}` : "hasn't run"}`);
  }
  return lines.join("\n");
}

let lastResponse: LogEntriesResponse | null = null;

async function render(): Promise<void> {
  const response = await getDiagnostics();

  lastResponse = response;
  document.getElementById("diag-summary")!.textContent = summarize(response);
  (document.getElementById("diag-page") as HTMLElement).hidden = !response.hostname;
  (document.getElementById("diag-report") as HTMLAnchorElement).href = response.hostname ? `report.html?site=${encodeURIComponent(response.hostname)}` : "report.html";
  document.getElementById("diag-heuristic-rows")!.replaceChildren(...pageRows(response));

  const table = document.getElementById("diag-matches-table") as HTMLElement;
  const empty = document.getElementById("diag-matches-empty") as HTMLElement;
  (document.getElementById("diag-dev") as HTMLElement).hidden = !response.supported;
  if (!response.supported) return;

  const blockedOnly = (document.getElementById("diag-blocked-only") as HTMLInputElement).checked;
  const skip = blockedOnly ? await loadUncounted() : new Map<string, Set<number>>();
  const entries = response.entries.filter((entry) => !skip.get(entry.rulesetId)?.has(entry.ruleId)).reverse();

  const hasEntries = entries.length > 0;
  (document.getElementById("diag-filter") as HTMLElement).hidden = response.entries.length === 0;
  table.hidden = !hasEntries;
  empty.hidden = hasEntries;

  const more = document.getElementById("diag-more") as HTMLButtonElement;
  const remaining = entries.length - shown;
  more.hidden = remaining <= 0;
  if (remaining > 0) {
    const next = String(Math.min(PAGE_SIZE, remaining));
    more.textContent = tFallback("diagnosticsShowMore", `Show ${next} more`, next);
  }

  const body = document.getElementById("diag-matches-body")!;
  body.replaceChildren(
    ...entries
      .slice(0, shown)
      .map((entry) => {
        const row = document.createElement("tr");

        const timeCell = document.createElement("td");
        timeCell.textContent = formatTime(entry.timestamp);

        const ruleCell = document.createElement("td");
        const chip = document.createElement("span");
        chip.className = isLiveRule(entry.ruleId) ? "ruleset-chip live" : "ruleset-chip";
        chip.textContent = isLiveRule(entry.ruleId) ? "live" : `${entry.rulesetId}:${entry.ruleId}`;
        ruleCell.append(chip);

        const typeCell = document.createElement("td");
        typeCell.textContent = entry.type;

        const urlCell = document.createElement("td");
        urlCell.className = "url";
        urlCell.textContent = entry.url;
        urlCell.title = entry.url;

        row.append(timeCell, ruleCell, typeCell, urlCell);
        return row;
      })
  );
}

const refreshButton = document.getElementById("diag-refresh") as HTMLButtonElement;
refreshButton.addEventListener("click", async () => {
  if (refreshButton.disabled) return;
  // A visible beat, so a re-check that finds the same thing still reads as done.
  const label = refreshButton.textContent;
  refreshButton.disabled = true;
  refreshButton.textContent = tFallback("aboutFixesChecking", "Checking…");
  shown = PAGE_SIZE;
  await Promise.all([render(), new Promise((r) => setTimeout(r, 400))]);
  refreshButton.textContent = label;
  refreshButton.disabled = false;
});
document.getElementById("diag-blocked-only")!.addEventListener("change", () => {
  shown = PAGE_SIZE;
  void render();
});
const copyButton = document.getElementById("diag-copy") as HTMLButtonElement;
copyButton.addEventListener("click", () => {
  if (!lastResponse) return;
  const label = copyButton.textContent;
  void navigator.clipboard.writeText(detailsText(lastResponse, browser.runtime.getManifest().version, navigator.userAgent)).then(
    () => {
      copyButton.textContent = tFallback("diagnosticsCopied", "Copied");
      window.setTimeout(() => (copyButton.textContent = label), 1500);
    },
    () => undefined
  );
});
document.getElementById("diag-more")!.addEventListener("click", () => {
  shown += PAGE_SIZE;
  void render();
});

void render();
