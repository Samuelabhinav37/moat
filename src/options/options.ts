import { siteFromInput } from "../shared/siteHostname";
import browser, { type Manifest } from "webextension-polyfill";
// The Kai engine, before the costumes and extras that add to it.
import "../ui/kai/kaiLife.js";
import "../ui/kai/kaiCostumes.js";
import "../ui/kai/kaiExtras.js";
import { wearSavedKaiStyle } from "../ui/kai/kaiStyle";
import { initKaiSettings } from "./kaiSettings";
import { getEffectiveSettings } from "../background/settings";
import { getFilterGroupStatus } from "../background/filterGroups";
import { isGroupOn } from "../shared/filterPresets";
import { getUsageSummary } from "../background/usageStats";
import { buildSiteIcon, faviconUrl } from "./siteIcon";
import { buildExceptionRow, exceptionSites, matchesFilter, sharedNames, type ExceptionFilter, type ExceptionHandlers, type ExceptionLabels, type ExceptionSite, type SiteState } from "./exceptionsList";
import { siteName } from "../shared/siteName";
import { initDashboard, pageFromHash, tabFromHash } from "./dashboard";
import { initExplainerPanel } from "./explainerPanel";
import { buildBrandLogo, type BrandId } from "./brandIcons";
import { SITE_URLS } from "../shared/siteUrls";
import { readCachedChoice, rememberTheme } from "../ui/theme";
import { openPauseMenu } from "./pauseMenu";
import { pauseEnd, pauseEndLabel, type PauseLength } from "../shared/pauseDuration";
import { initHelpPanel } from "./helpPanel";
import { closeHomeDetail, fade, openHomeKind, openHomeSite, pickHomeKind, renderAllowedSites, renderHome, renderSearchResults, type HomeKind, type HomePeriod } from "./identityView";
import { createSavedToast } from "./savedToast";
import type {
  PauseSource,
  AddCustomDomainMessage,
  AddCustomDomainResponse,
  CustomDomainListField,
  RemoveCosmeticRuleMessage,
  RemoveCustomDomainMessage,
  RemoveGrayscaleRuleMessage,
  UndoSiteFixMessage,
  SaveCosmeticRuleMessage,
  SaveGrayscaleRuleMessage,
  Settings,
  SetPerSiteOverrideMessage,
  SetSettingsPatchMessage,
  StartElementPickerMessage,
  StartElementPickerResponse,
  ToggleSiteMessage,
  UsageSummaryResponse,
} from "../types";
import { STORAGE_KEY } from "../types";
import { siteOverrideEntries, type SiteOverrideEntry } from "./siteOverrides";
import { applyStaticI18n, getMessageOrFallback } from "../shared/i18n";

// options.html is its own extension page -- a separate realm from the
// background worker, same as bridge.ts was before it started routing
// fingerprint-seed generation through a message instead of calling
// background/settings.ts's mutators directly. These wrappers keep every
// call site below unchanged (same names, same signatures) while actually
// sending the mutation to the one background realm every other settings
// change already goes through -- see SetSettingsPatchMessage's own comment
// in types.ts for why this matters: two realms each computing a change
// from their own separately-read "current settings" can silently discard
// one another's change when both write back.
/** Switches that change a browser setting, and the optional permission each
 * needs (scripts/manifest.ts). Asked for on the click that turns one on. */
const NEEDS_PERMISSION: Partial<Record<keyof Settings, "privacy" | "contentSettings">> = {
  blockThirdPartyCookies: "privacy",
  webrtcLeakProtection: "privacy",
  firefoxResistFingerprinting: "privacy",
  firefoxFirstPartyIsolate: "privacy",
  permissionGuardCamera: "contentSettings",
  permissionGuardMicrophone: "contentSettings",
  permissionGuardLocation: "contentSettings",
};

async function setSettings(patch: Partial<Settings>): Promise<void> {
  const turningOn = (Object.keys(patch) as (keyof Settings)[]).filter((key) => patch[key] === true && NEEDS_PERMISSION[key]);
  if (turningOn.length) {
    const permissions = [...new Set(turningOn.map((key) => NEEDS_PERMISSION[key]!))];
    // The polyfill types lack "contentSettings" (Chrome-only).
    const granted = await browser.permissions.request({ permissions: permissions as Manifest.OptionalPermission[] }).catch(() => false);
    // Declined: the rest of the change still saves, those switches stay off.
    if (!granted) patch = Object.fromEntries(Object.entries(patch).filter(([key]) => !turningOn.includes(key as keyof Settings)));
  }
  const message: SetSettingsPatchMessage = { type: "set-settings-patch", patch };
  await browser.runtime.sendMessage(message);
}

async function setSiteDisabled(hostname: string, disabled: boolean, until?: number, from?: PauseSource): Promise<void> {
  const message: ToggleSiteMessage = { type: "toggle-site", hostname, disabled, ...(until !== undefined ? { until } : {}), ...(from ? { from } : {}) };
  await browser.runtime.sendMessage(message);
}

async function removeCustomCosmeticRule(hostname: string, selector: string): Promise<void> {
  const message: RemoveCosmeticRuleMessage = { type: "remove-cosmetic-rule", hostname, selector };
  await browser.runtime.sendMessage(message);
}

async function saveCosmeticRule(hostname: string, selector: string): Promise<void> {
  const message: SaveCosmeticRuleMessage = { type: "save-cosmetic-rule", hostname, selector };
  await browser.runtime.sendMessage(message);
}

async function saveGrayscaleRule(hostname: string, selector: string): Promise<void> {
  const message: SaveGrayscaleRuleMessage = { type: "save-grayscale-rule", hostname, selector };
  await browser.runtime.sendMessage(message);
}

async function removeGrayscaleRule(hostname: string, selector: string): Promise<void> {
  const message: RemoveGrayscaleRuleMessage = { type: "remove-grayscale-rule", hostname, selector };
  await browser.runtime.sendMessage(message);
}

// The add/remove decision itself (is this hostname already in the list?)
// happens on the background side, inside the same mutateSettings call that
// writes it -- not here from a separately-read snapshot. See
// settings.ts's addCustomDomain/removeCustomDomain for why that matters
// even once the write itself is routed through the right realm: a
// replacement array computed from a stale read can still discard an
// unrelated concurrent change to the same list.
async function sendAddCustomDomain(field: CustomDomainListField, hostname: string): Promise<boolean> {
  const message: AddCustomDomainMessage = { type: "add-custom-domain", field, hostname };
  const response = (await browser.runtime.sendMessage(message)) as AddCustomDomainResponse;
  return response?.ok === true;
}

async function sendRemoveCustomDomain(field: CustomDomainListField, hostname: string): Promise<void> {
  const message: RemoveCustomDomainMessage = { type: "remove-custom-domain", field, hostname };
  await browser.runtime.sendMessage(message);
}

function tFallback(key: string, fallback: string, substitutions?: string | string[]): string {
  return getMessageOrFallback((k, s) => browser.i18n.getMessage(k, s), key, fallback, substitutions);
}

applyStaticI18n(document, (key, subs) => browser.i18n.getMessage(key, subs));
const explainerPanel = initExplainerPanel(document, tFallback);
initDashboard(window, (page) => {
  explainerPanel.showScreen(page);
});
// Help topics still open from links such as the block page's options.html#help/danger.
initHelpPanel(document, {
  t: tFallback,
  currentScreen: () => pageFromHash(window.location.hash),
  report: () => void browser.tabs.create({ url: browser.runtime.getURL("report.html") }),
  docsUrl: SITE_URLS.faq,
  testPageUrl: "https://d3ward.github.io/toolz/adblock.html",
});
// ---------- Search settings and the "Saved" toast ----------

const savedToast = createSavedToast(
  document.getElementById("saved-toast") as HTMLElement,
  document.getElementById("saved-toast-label") as HTMLElement,
  document.getElementById("saved-toast-action") as HTMLButtonElement
);
browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && STORAGE_KEY in changes) savedToast.settingsChanged(tFallback("toastSaved", "Saved, reload pages to see it"));
});

// Set by render(); read by Exceptions and Home so neither needs its own fetch.
let lastSettings: Settings | null = null;
let lastUsage: UsageSummaryResponse | null = null;
/** Days of usage render() reads; Home asks for more only when it needs them. */
let usageRange = 30;

function normalizeHostname(input: string): string | null {
  return siteFromInput(input);
}

// Chrome only: the manifest asks for "favicon" there (see siteIcon.ts).
const faviconsSupported = (browser.runtime.getManifest().permissions ?? []).includes("favicon");
const siteIcon = (hostname: string) =>
  buildSiteIcon(document, hostname, faviconUrl(hostname, (path) => browser.runtime.getURL(path), faviconsSupported));

// ---------- Changed for one site ----------

async function setSiteOverrides(entry: SiteOverrideEntry, restore: boolean): Promise<void> {
  for (const { key, value } of entry.changes) {
    const message: SetPerSiteOverrideMessage = {
      type: "set-per-site-override",
      hostname: entry.hostname,
      key,
      value: restore ? value : null,
    };
    await browser.runtime.sendMessage(message);
  }
}

// ---------- Exceptions: one list of sites (exceptionsList.ts) ----------

const exRows = document.getElementById("ex-rows") as HTMLElement;
const exEmpty = document.getElementById("ex-empty") as HTMLElement;
const exSearch = document.getElementById("ex-search") as HTMLInputElement;
const exFilterGroup = document.getElementById("ex-filter") as HTMLElement;
const exAddForm = document.getElementById("ex-add-form") as HTMLFormElement;
const exAddInput = document.getElementById("ex-add-input") as HTMLInputElement;
const exAddState = document.getElementById("ex-add-state") as HTMLSelectElement;
const exAddOpen = document.getElementById("ex-add-open") as HTMLButtonElement;
const exAddStatus = document.getElementById("ex-add-status") as HTMLElement;
const pickElementButton = document.getElementById("pick-element-button") as HTMLButtonElement;
const pickElementStatus = document.getElementById("pick-element-status") as HTMLElement;

/** Old links (#paused, #hidden, #rules) open the list filtered to match. */
const FILTER_FOR_TAB: Record<string, ExceptionFilter> = { paused: "paused", hidden: "hidden", rules: "all" };
let exFilter: ExceptionFilter = FILTER_FOR_TAB[tabFromHash(location.hash) ?? ""] ?? "all";

const exLabels: ExceptionLabels = {
  menuLabel: (name) => tFallback("exMenuLabel", `What Moat does on ${name}`, name),
  states: {
    protected: { label: tFallback("exStateProtected", "Protected"), desc: tFallback("exStateProtectedDesc", "Moat's usual blocking.") },
    paused: { label: tFallback("exStatePaused", "Paused"), desc: tFallback("exStatePausedDesc", "Ads and trackers load here.") },
    block: { label: tFallback("exStateBlock", "Always block"), desc: tFallback("exStateBlockDesc", "Nothing from this site loads.") },
    allow: { label: tFallback("exStateAllow", "Never block"), desc: tFallback("exStateAllowDesc", "Loads on every site you visit.") },
  },
  hidden: (n) => (n === 1 ? tFallback("exHiddenOne", "1 thing hidden") : tFallback("exHiddenMany", `${n} things hidden`, String(n))),
  grayed: (n) => (n === 1 ? tFallback("exGrayedOne", "1 thing grayed out") : tFallback("exGrayedMany", `${n} things grayed out`, String(n))),
  changed: (n) => (n === 1 ? tFallback("exChangedOne", "1 setting changed here") : tFallback("exChangedMany", `${n} settings changed here`, String(n))),
  // The popup's sentences, without the full stop, ahead of " · Undo".
  fixed: (level) => tFallback(`popupFixed${level}`, "Fixed from Moat's icon").replace(/\.$/, ""),
  allowed: (hosts) => tFallback("exAllowedHere", `Allowed here: ${hosts}`, hosts),
  showAgain: tFallback("exShowAgain", "Show again"),
  reset: tFallback("popupOverrideReset", "Reset"),
  undoFix: tFallback("popupFixUndo", "Undo"),
  remove: tFallback("commonRemove", "Remove"),
};

/** Leaves one state for another: off the old list, onto the new one. */
async function moveSite(hostname: string, from: SiteState, to: SiteState, pauseUntil?: number): Promise<void> {
  if (from === "paused" && to !== "paused") await setSiteDisabled(hostname, false);
  if (from === "block") await sendRemoveCustomDomain("customBlockedDomains", hostname);
  if (from === "allow") await sendRemoveCustomDomain("customAllowedDomains", hostname);
  if (to === "paused") await setSiteDisabled(hostname, true, pauseUntil, "exceptions");
  if (to === "block") await sendAddCustomDomain("customBlockedDomains", hostname);
  if (to === "allow") await sendAddCustomDomain("customAllowedDomains", hostname);
}

/** Changes what Moat does on a site, then offers Undo. Pausing asks for how
 * long first, with the same menu as everywhere else. */
function setSiteState(site: ExceptionSite, to: SiteState, anchor: HTMLElement): void {
  const name = siteName(site.hostname);
  const apply = (until?: number) =>
    void (async () => {
      const before = { state: site.state, until: lastSettings?.pausedUntil[site.hostname] };
      await moveSite(site.hostname, site.state, to, until);
      await render();
      savedToast.offerUndo(tFallback("exStateDone", `${name}: ${exLabels.states[to].label}`, [name, exLabels.states[to].label]), tFallback("toastUndo", "Undo"), () => {
        void moveSite(site.hostname, to, before.state, before.until).then(() => render());
      });
    })();
  if (to !== "paused") return apply();
  openPauseMenu(document, anchor, pauseMenuLabels(name), (choice) => {
    if (choice !== null) apply(pauseEnd(choice, Date.now()));
  });
}

/** Brings back everything hidden or grayed out on a site, with Undo. */
function showSiteAgain(site: ExceptionSite): void {
  const settings = lastSettings;
  if (!settings) return;
  const hidden = [...(settings.customCosmeticRules[site.hostname] ?? [])];
  const grayed = [...(settings.customGrayscaleRules[site.hostname] ?? [])];
  void (async () => {
    for (const selector of hidden) await removeCustomCosmeticRule(site.hostname, selector);
    for (const selector of grayed) await removeGrayscaleRule(site.hostname, selector);
    await render();
    const name = siteName(site.hostname);
    savedToast.offerUndo(tFallback("exShownAgain", `Showing everything on ${name} again`, name), tFallback("toastUndo", "Undo"), () => {
      void (async () => {
        for (const selector of hidden) await saveCosmeticRule(site.hostname, selector);
        for (const selector of grayed) await saveGrayscaleRule(site.hostname, selector);
        await render();
      })();
    });
  })();
}

/** Puts a site's settings changed from Moat's icon back to the usual ones. */
function resetSite(site: ExceptionSite): void {
  const entry = lastSettings ? siteOverrideEntries(lastSettings.perSiteOverrides).find((e) => e.hostname === site.hostname) : undefined;
  if (!entry) return;
  void (async () => {
    await setSiteOverrides(entry, false);
    await render();
    const name = siteName(site.hostname);
    savedToast.offerUndo(tFallback("toastReset", `Reset ${name}`, name), tFallback("toastUndo", "Undo"), () => {
      void setSiteOverrides(entry, true).then(() => render());
    });
  })();
}

/** Takes back "Fix this site" on a site. */
function undoSiteFix(site: ExceptionSite): void {
  const message: UndoSiteFixMessage = { type: "undo-site-fix", hostname: site.hostname };
  void browser.runtime.sendMessage(message).then(() => render());
}

function renderExceptions(settings: Settings): void {
  const all = exceptionSites(settings, (h) => pausedNote(settings, h));
  const query = exSearch.value.trim().toLowerCase();
  const shown = all.filter((site) => matchesFilter(site, exFilter) && (!query || `${siteName(site.hostname)} ${site.hostname}`.toLowerCase().includes(query)));
  const shared = sharedNames(all);
  const handlers: ExceptionHandlers = { setState: setSiteState, showAgain: showSiteAgain, reset: resetSite, undoFix: undoSiteFix };
  exRows.replaceChildren(...shown.map((site) => buildExceptionRow(document, site, exLabels, handlers, siteIcon, shared.has(siteName(site.hostname)))));
  for (const button of exFilterGroup.querySelectorAll<HTMLButtonElement>("[data-filter]")) button.setAttribute("aria-pressed", String(button.dataset.filter === exFilter));
  exEmpty.hidden = shown.length > 0;
  const title = document.getElementById("ex-empty-title")!;
  const hint = document.getElementById("ex-empty-hint")!;
  if (!all.length) {
    title.textContent = tFallback("exEmptyTitle", "No exceptions yet");
    hint.textContent = tFallback("exEmptyHint", "Pause a site, hide part of a page or block a site, and it shows here.");
  } else {
    title.textContent = tFallback("listNoMatches", "No matches.");
    hint.textContent = "";
  }
}

exSearch.addEventListener("input", () => {
  if (lastSettings) renderExceptions(lastSettings);
});
for (const button of exFilterGroup.querySelectorAll<HTMLButtonElement>("[data-filter]")) {
  button.addEventListener("click", () => {
    exFilter = button.dataset.filter as ExceptionFilter;
    if (lastSettings) renderExceptions(lastSettings);
  });
}
window.addEventListener("hashchange", () => {
  const tab = tabFromHash(location.hash);
  if (!tab || !FILTER_FOR_TAB[tab]) return;
  exFilter = FILTER_FOR_TAB[tab]!;
  if (lastSettings) renderExceptions(lastSettings);
});

function closeAddForm(): void {
  exAddForm.hidden = true;
  exAddOpen.hidden = false;
  exAddOpen.setAttribute("aria-expanded", "false");
  exAddStatus.hidden = true;
}
exAddOpen.addEventListener("click", () => {
  exAddForm.hidden = false;
  exAddOpen.hidden = true;
  exAddOpen.setAttribute("aria-expanded", "true");
  exAddInput.focus();
});
document.getElementById("ex-add-cancel")!.addEventListener("click", () => {
  closeAddForm();
  exAddOpen.focus();
});
exAddForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const hostname = normalizeHostname(exAddInput.value);
  if (!hostname) {
    exAddStatus.hidden = false;
    exAddStatus.textContent = tFallback("optionsAddDomainInvalid", "Enter a site address like example.com.");
    return;
  }
  const choice = exAddState.value;
  void (async () => {
    if (choice === "block" || choice === "allow") {
      const ok = await sendAddCustomDomain(choice === "block" ? "customBlockedDomains" : "customAllowedDomains", hostname);
      if (!ok) {
        exAddStatus.hidden = false;
        exAddStatus.textContent = tFallback("optionsAddDomainFailed", "Couldn't add that domain. Try again.");
        return;
      }
    } else {
      await setSiteDisabled(hostname, true, pauseEnd(choice as PauseLength, Date.now()), "exceptions");
    }
    exAddInput.value = "";
    closeAddForm();
    await render();
  })();
});

pickElementButton.addEventListener("click", async () => {
  pickElementStatus.hidden = true;
  const message: StartElementPickerMessage = { type: "start-element-picker" };
  const result = (await browser.runtime.sendMessage(message)) as StartElementPickerResponse;
  if (!result.ok) {
    pickElementStatus.hidden = false;
    pickElementStatus.textContent = tFallback("optionsPickElementFailed", "Couldn't start there. Moat can't run on browser pages or extension stores. Open a website and try again.");
  }
});

/** Refreshes this browser's fast-start copy when the theme changed elsewhere. */
function renderTheme(choice: Settings["theme"]): void {
  if (readCachedChoice() !== choice) rememberTheme(choice);
}

// ---------- Render ----------

/** "Until 3:40 PM" for a timed pause; nothing for one that lasts. */
function pausedUntilNote(until: number | undefined): string | null {
  if (until === undefined) return null;
  const when = pauseEndLabel(until, Date.now(), tFallback("pauseTomorrow", "tomorrow"));
  return tFallback("pauseUntil", `Until ${when}`, when);
}

/** "From the popup, 3 days ago", then "Until 3:40 PM" for a timed pause.
 * Pauses from before Moat recorded this show only the end time. */
function pausedNote(settings: Settings, hostname: string): string | null {
  const info = settings.pauseInfo[hostname];
  const parts: string[] = [];
  if (info) {
    const when = timeAgo(info.at, Date.now());
    const where: Record<PauseSource, string> = {
      popup: tFallback("pausedFromPopup", `From Moat's icon, ${when}`, when),
      sites: tFallback("pausedFromSites", `From Sites, ${when}`, when),
      exceptions: tFallback("pausedFromExceptions", `Added here, ${when}`, when),
      report: tFallback("pausedFromReport", `While reporting a problem, ${when}`, when),
    };
    parts.push(info.from ? where[info.from] : tFallback("pausedAt", `Paused ${when}`, when));
  }
  const until = pausedUntilNote(settings.pausedUntil[hostname]);
  if (until) parts.push(until);
  return parts.length ? parts.join(" · ") : null;
}

/** "just now", "5 minutes ago", "yesterday", "3 days ago", in the page's language. */
function timeAgo(at: number, now: number): string {
  const minutes = Math.round((at - now) / 60_000);
  if (minutes > -1) return tFallback("timeJustNow", "just now");
  const rel = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  if (minutes > -60) return rel.format(minutes, "minute");
  if (minutes > -1440) return rel.format(Math.round(minutes / 60), "hour");
  return rel.format(Math.round(minutes / 1440), "day");
}

function pauseMenuLabels(hostname: string) {
  return {
    title: tFallback("pauseMenuTitle", `Pause Moat on ${hostname}`, hostname),
    hour: tFallback("pauseForHour", "For 1 hour"),
    day: tFallback("pauseForDay", "For 1 day"),
    always: tFallback("pauseUntilResumed", "Until I turn it back on"),
  };
}

async function render(): Promise<void> {
  const settings = await getEffectiveSettings();
  lastSettings = settings;
  lastUsage = await getUsageSummary(usageRange);
  renderOverview(settings, lastUsage);
  renderTheme(settings.theme);
  renderExceptions(settings);
  // The browser's shared rule budget can switch lists off; say so under Protection.
  const filterGroupStatus = await getFilterGroupStatus();
  (document.getElementById("filter-budget-warning") as HTMLElement).hidden = filterGroupStatus === null || filterGroupStatus.ok;
  explainerPanel.refresh();
}

// ---------- Trackers tab ----------


// ---------- Overview ----------

function renderOverview(settings: Settings, usage: UsageSummaryResponse): void {
  const range = usage.range;
  // The summary covers usageRange days; Home asks for more only when it needs them.
  if (homePeriod !== "today" && homePeriod > range) homePeriod = 7;
  renderHome(
    document,
    {
      period: homePeriod,
      dailyKinds: usage.dailyKinds,
      dailyDanger: usage.dailyDanger,
      dailySites: usage.dailySites,
      dailyDangerSites: usage.dailyDangerSites,
      todayHours: usage.todayHours,
      enabled: settings.enabled,
      siteName,
      siteIcon,
      extraSites: settings.disabledSites,
      siteOn: (hostname) => !settings.disabledSites.includes(hostname),
      setSiteOn: (hostname, on) => void setSiteDisabled(hostname, !on).then(() => render()),
      kindSwitch: (kind) => {
        const name = KIND_SWITCH[kind];
        if (!name) return null;
        const label = { ads: tFallback("idBlockAds", "Block ads"), tabs: tFallback("idNewTabs", "Stop sites opening new tabs"), scams: tFallback("idScams", "Warn me about scam sites") }[name];
        return { label, on: idSwitchOn(settings, name), set: (on) => setIdSwitch(settings, name, on) };
      },
    },
    tFallback
  );
  homeKai?.setMood(settings.enabled ? "happy" : "asleep");
  renderIdSettings(settings);
}

// The short Settings: each switch is one or more lists (and a setting) at once.
const ID_SWITCHES: Record<string, { groups: string[]; key?: "cookieBannerAutoReject" }> = {
  ads: { groups: ["ads"] },
  cookies: { groups: ["cookie-notices"], key: "cookieBannerAutoReject" },
  tabs: { groups: ["popups"] },
  scams: { groups: ["malicious-urls", "phishing-urls", "scam"] },
};
let idSettings: Settings | null = null;
function idSwitchOn(settings: Settings, name: string): boolean {
  const def = ID_SWITCHES[name]!;
  return def.groups.every((g) => isGroupOn(settings.filterGroups, g)) && (!def.key || settings[def.key]);
}
function renderIdSettings(settings: Settings): void {
  idSettings = settings;
  for (const sw of document.querySelectorAll<HTMLElement>("[data-id-switch]")) sw.setAttribute("aria-checked", String(idSwitchOn(settings, sw.dataset.idSwitch!)));
  for (const sw of document.querySelectorAll<HTMLElement>("[data-id-key]")) sw.setAttribute("aria-checked", String(settings[sw.dataset.idKey as IdKey] === true));
  for (const b of document.querySelectorAll<HTMLElement>("[data-id-theme]")) b.setAttribute("aria-checked", String(b.dataset.idTheme === settings.theme));
  renderAllowedSites(
    document,
    settings.disabledSites,
    siteName,
    siteIcon,
    tFallback,
    (hostname) => void setSiteDisabled(hostname, false).then(() => render()),
    (hostname) => {
      detailReturn = location.hash || "#settings";
      location.hash = "#overview";
      openDetail(() => openHomeSite(document, hostname));
    }
  );
}
function setIdSwitch(settings: Settings, name: string, on: boolean): void {
  const def = ID_SWITCHES[name]!;
  void setSettings({ filterGroups: { ...settings.filterGroups, ...Object.fromEntries(def.groups.map((g) => [g, on])) }, ...(def.key ? { [def.key]: on } : {}) }).then(() => render());
}
/** The Settings switch each Home kind page shows (Trackers has none of its own). */
const KIND_SWITCH: Record<HomeKind, "ads" | "tabs" | "scams" | null> = { ads: "ads", trackers: null, popups: "tabs", scams: "scams" };
for (const sw of document.querySelectorAll<HTMLElement>("[data-id-switch]")) {
  sw.addEventListener("click", () => {
    if (!idSettings) return;
    const next = !idSwitchOn(idSettings, sw.dataset.idSwitch!);
    sw.setAttribute("aria-checked", String(next));
    setIdSwitch(idSettings, sw.dataset.idSwitch!, next);
  });
}
// The plain on/off rows (YouTube ads, sponsored posts, the privacy ones): one setting each.
// setSettings asks for Chrome's permission where a row needs one; declined, render() puts it back.
type IdKey = "grayscaleUnblockableAds" | "aggressiveFeedAdRemoval" | "hideSeoSpamResults" | "blockThirdPartyCookies" | "cnameUncloaking" | "fingerprintResistance" | "webrtcLeakProtection";
for (const sw of document.querySelectorAll<HTMLElement>("[data-id-key]")) {
  sw.addEventListener("click", () => {
    if (!idSettings) return;
    const key = sw.dataset.idKey as IdKey;
    const next = idSettings[key] !== true;
    sw.setAttribute("aria-checked", String(next));
    void setSettings({ [key]: next }).then(() => render());
  });
}
for (const holder of document.querySelectorAll<HTMLElement>("[data-brands]")) {
  for (const id of holder.dataset.brands!.split(" ")) holder.append(buildBrandLogo(document, id as BrandId, 20));
}
for (const b of document.querySelectorAll<HTMLElement>("[data-id-theme]")) {
  b.addEventListener("click", () => {
    const choice = b.dataset.idTheme as Settings["theme"];
    rememberTheme(choice);
    void setSettings({ theme: choice }).then(() => render());
  });
}
// Home's Today / This week / This month. Today needs no other range: it's the last day of any.
let homePeriod: HomePeriod = 7;
for (const b of document.querySelectorAll<HTMLElement>("[data-home-range]")) {
  b.addEventListener("click", () => {
    const value = b.dataset.homeRange!;
    homePeriod = value === "today" ? "today" : (Number(value) as 7 | 30);
    if (homePeriod === "today" || homePeriod <= usageRange) void render();
    else {
      usageRange = homePeriod;
      void render();
    }
  });
}
for (const b of document.querySelectorAll<HTMLElement>("[data-id-kind]")) b.addEventListener("click", () => pickHomeKind(document, b.dataset.idKind as HomeKind));
// A site's or kind's page is one step in the browser's history: Back (the
// logo, the browser's, or Escape) returns to where it was opened from.
let detailReturn: string | null = null;
function openDetail(open: () => void): void {
  if (!(history.state as { moatDetail?: boolean } | null)?.moatDetail) history.pushState({ moatDetail: true }, "");
  open();
}
function leaveDetail(): void {
  closeHomeDetail(document);
  if (detailReturn) location.hash = detailReturn;
  detailReturn = null;
}
addEventListener("popstate", () => !document.getElementById("id-detail")!.hidden && leaveDetail());
const goBack = () => ((history.state as { moatDetail?: boolean } | null)?.moatDetail ? history.back() : leaveDetail());
document.getElementById("id-open")!.addEventListener("click", () => openDetail(() => openHomeKind(document)));
for (const b of document.querySelectorAll<HTMLElement>("[data-id-tab]")) b.addEventListener("click", () => openHomeKind(document, b.dataset.idTab as HomeKind));
// No Back button (Gentle Monster style): the logo, the browser's Back or Escape return.
document.querySelector(".id-homelink")!.addEventListener("click", (e) => { if (!document.getElementById("id-detail")!.hidden) { e.preventDefault(); goBack(); } });
addEventListener("keydown", (e) => e.key === "Escape" && !document.getElementById("id-detail")!.hidden && goBack());
document.addEventListener("moat-open-site", (e) => openDetail(() => openHomeSite(document, (e as CustomEvent<string>).detail)));
// Site search in the top bar: type, arrow through the hits, Enter opens the site's page. "/" focuses it.
const siteQ = document.getElementById("id-q") as HTMLInputElement;
let hitHosts: string[] = [];
let hitSel = 0;
const pickHit = (hostname: string) => {
  siteQ.value = "";
  hitHosts = renderSearchResults(document, "", 0, pickHit);
  siteQ.blur();
  document.dispatchEvent(new CustomEvent("moat-open-site", { detail: hostname }));
};
const showHits = () => {
  hitHosts = renderSearchResults(document, siteQ.value, hitSel, pickHit);
  siteQ.setAttribute("aria-activedescendant", hitHosts.length ? `id-hit-${hitSel}` : "");
};
siteQ.addEventListener("input", () => {
  hitSel = 0;
  showHits();
});
siteQ.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    siteQ.value = "";
    showHits();
    siteQ.blur();
  } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && hitHosts.length) {
    e.preventDefault();
    hitSel = (hitSel + (e.key === "ArrowDown" ? 1 : hitHosts.length - 1)) % hitHosts.length;
    showHits();
  } else if (e.key === "Enter" && hitHosts[hitSel]) pickHit(hitHosts[hitSel]!);
});
document.addEventListener("pointerdown", (e) => {
  if (!(e.target as Element).closest?.("#id-search")) document.getElementById("id-results")!.hidden = true;
});
addEventListener("keydown", (e) => {
  const typing = (e.target as Element)?.closest?.("input, textarea, [contenteditable]");
  if (e.key === "/" && !typing && document.documentElement.dataset.page === "overview") {
    e.preventDefault();
    siteQ.focus();
  }
});
document.getElementById("id-d-sites")!.addEventListener("scroll", (e) => fade(e.currentTarget as HTMLElement), { passive: true });
document.getElementById("id-allowed")!.addEventListener("scroll", (e) => fade(e.currentTarget as HTMLElement), { passive: true });
document.getElementById("id-sites")!.addEventListener("scroll", (e) => fade(e.currentTarget as HTMLElement), { passive: true });
// Screen two comes in out of a blur the first time it scrolls into view.
const reveal = new (globalThis.IntersectionObserver ?? class { observe(el: Element) { el.classList.add("in"); } unobserve() {} })(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("in");
      reveal.unobserve(entry.target);
    }
  },
  { threshold: 0.25 }
);
for (const el of document.querySelectorAll(".id-reveal")) reveal.observe(el);
addEventListener("scroll", () => document.documentElement.classList.toggle("id-scrolled", scrollY > 8), { passive: true });
(document.getElementById("id-how") as HTMLAnchorElement).href = SITE_URLS.support;
document.getElementById("id-report")!.addEventListener("click", () => void browser.tabs.create({ url: browser.runtime.getURL("report.html") }));
// Home's Kai: the real one, following the pointer; asleep while Moat is off.
const homeKai = window.Kai?.(document.getElementById("id-kai") as HTMLElement, { src: "characters/", imgWidth: 320, auto: true, calm: true });
// The costume and personality picked on the welcome page.
wearSavedKaiStyle(homeKai);
void initKaiSettings(document).catch(() => {});
// About Moat opens Version, Privacy policy, Source code and Licenses under Help.
const idMore = document.getElementById("id-more")!;
const idAbout = document.getElementById("id-about")!;
document.getElementById("id-version")!.textContent = browser.runtime.getManifest().version;
function setAboutOpen(open: boolean): void {
  idAbout.hidden = !open;
  idMore.setAttribute("aria-expanded", String(open));
}
idMore.addEventListener("click", () => setAboutOpen(idAbout.hidden));
// Old links to the About tab (#about) open it.
if (location.hash === "#about") setAboutOpen(true);

void render();
