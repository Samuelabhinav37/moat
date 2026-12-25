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
import { SCAM_SWITCH_GROUPS, detectLevel, levelPatch, nearestLevel, type ProtectionLevel } from "../shared/protectionLevels";
import { getUsageSummary } from "../background/usageStats";
import { buildSiteIcon, faviconUrl } from "./siteIcon";
import { pauseEntriesFor } from "../shared/pauseScope";
import { exceptionSites, siteNote, type SiteState } from "./exceptionsList";
import { siteName } from "../shared/siteName";
import { initDashboard } from "./dashboard";
import { buildBrandLogo, type BrandId } from "./brandIcons";
import { SITE_URLS } from "../shared/siteUrls";
import { readCachedChoice, rememberTheme } from "../ui/theme";
import { closeHomeDetail, fade, openHomeKind, openHomeSite, pickHomeKind, renderAllowedSites, renderHome, renderSearchResults, type HomeKind, type HomePeriod } from "./identityView";
import { createSavedToast } from "./savedToast";
import type {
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
const NEEDS_PERMISSION: Partial<Record<keyof Settings, "privacy">> = {
  blockThirdPartyCookies: "privacy",
  webrtcLeakProtection: "privacy",
};

/** `stillWanted`, when given, is asked again after Chrome's permission
 * prompt closes: a change the person has since replaced (another level
 * picked while the prompt was open) isn't saved over the newer one. */
async function setSettings(patch: Partial<Settings>, stillWanted?: () => boolean): Promise<void> {
  const turningOn = (Object.keys(patch) as (keyof Settings)[]).filter((key) => patch[key] === true && NEEDS_PERMISSION[key]);
  if (turningOn.length) {
    const permissions = [...new Set(turningOn.map((key) => NEEDS_PERMISSION[key]!))];
    const granted = await browser.permissions.request({ permissions: permissions as Manifest.OptionalPermission[] }).catch(() => false);
    if (stillWanted && !stillWanted()) return;
    // Declined: the rest of the change still saves, those switches stay off.
    if (!granted) patch = Object.fromEntries(Object.entries(patch).filter(([key]) => !turningOn.includes(key as keyof Settings)));
  }
  const message: SetSettingsPatchMessage = { type: "set-settings-patch", patch };
  await browser.runtime.sendMessage(message);
}

/** `wholeSite`: like the popup's Pause, every address of the site. */
async function setSiteDisabled(hostname: string, disabled: boolean, until?: number, wholeSite = false): Promise<void> {
  const message: ToggleSiteMessage = { type: "toggle-site", hostname, disabled, ...(until !== undefined ? { until } : {}), ...(wholeSite ? { site: true } : {}) };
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
initDashboard(window);
// Done on Kai's page goes back to Settings, not Home.
const syncDone = () => document.querySelector<HTMLAnchorElement>(".id-done")?.setAttribute("href", location.hash === "#kai" ? "#settings" : "#overview");
addEventListener("hashchange", syncDone); syncDone();
// ---------- Search settings and the "Saved" toast ----------

const savedToast = createSavedToast(
  document.getElementById("saved-toast") as HTMLElement,
  document.getElementById("saved-toast-label") as HTMLElement,
  document.getElementById("saved-toast-action") as HTMLButtonElement
);
browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && STORAGE_KEY in changes) savedToast.settingsChanged(tFallback("toastSaved", "Saved, reload pages to see it"));
});

// Set by render(); read by Home and the changed-sites list so neither needs its own fetch.
let lastSettings: Settings | null = null;
let lastUsage: UsageSummaryResponse | null = null;
/** Days of usage render() reads; Home asks for more only when it needs them. */
let usageRange = 30;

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

// ---------- Changed sites: back to Moat's usual ----------

/** Undoes everything set on one site (paused, always or never blocked,
 * parts hidden or grayed, settings changed, fixes), with Undo for all of it
 * except a fix, which "Fix this site" can redo. */
function restoreSite(hostname: string): void {
  const settings = lastSettings;
  if (!settings) return;
  const site = exceptionSites(settings, () => null).find((s) => s.hostname === hostname);
  if (!site) return;
  const until = settings.pausedUntil[hostname];
  const hidden = [...(settings.customCosmeticRules[hostname] ?? [])];
  const grayed = [...(settings.customGrayscaleRules[hostname] ?? [])];
  const overrides = siteOverrideEntries(settings.perSiteOverrides).find((e) => e.hostname === hostname);
  void (async () => {
    await moveSite(hostname, site.state, "protected");
    for (const selector of hidden) await removeCustomCosmeticRule(hostname, selector);
    for (const selector of grayed) await removeGrayscaleRule(hostname, selector);
    if (overrides) await setSiteOverrides(overrides, false);
    if (site.fixed || site.allowed.length) {
      const message: UndoSiteFixMessage = { type: "undo-site-fix", hostname };
      await browser.runtime.sendMessage(message);
    }
    await render();
    const name = siteName(hostname);
    savedToast.offerUndo(tFallback("toastReset", `Reset ${name}`, name), tFallback("toastUndo", "Undo"), () => {
      void (async () => {
        await moveSite(hostname, "protected", site.state, until);
        for (const selector of hidden) await saveCosmeticRule(hostname, selector);
        for (const selector of grayed) await saveGrayscaleRule(hostname, selector);
        if (overrides) await setSiteOverrides(overrides, true);
        await render();
      })();
    });
  })();
}

/** Leaves one state for another: off the old list, onto the new one. */
async function moveSite(hostname: string, from: SiteState, to: SiteState, pauseUntil?: number): Promise<void> {
  if (from === "paused" && to !== "paused") await setSiteDisabled(hostname, false);
  if (from === "block") await sendRemoveCustomDomain("customBlockedDomains", hostname);
  if (from === "allow") await sendRemoveCustomDomain("customAllowedDomains", hostname);
  if (to === "paused") await setSiteDisabled(hostname, true, pauseUntil);
  if (to === "block") await sendAddCustomDomain("customBlockedDomains", hostname);
  if (to === "allow") await sendAddCustomDomain("customAllowedDomains", hostname);
}

/** Refreshes this browser's fast-start copy when the theme changed elsewhere. */
function renderTheme(choice: Settings["theme"]): void {
  if (readCachedChoice() !== choice) rememberTheme(choice);
}

// ---------- Render ----------

async function render(): Promise<void> {
  const settings = await getEffectiveSettings();
  lastSettings = settings;
  lastUsage = await getUsageSummary(usageRange);
  renderOverview(settings, lastUsage);
  renderTheme(settings.theme);
  // The browser's shared rule budget can switch lists off; say so under Protection.
  const filterGroupStatus = await getFilterGroupStatus();
  (document.getElementById("filter-budget-warning") as HTMLElement).hidden = filterGroupStatus === null || filterGroupStatus.ok;
}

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
      siteOn: (hostname) => pauseEntriesFor(hostname, settings.disabledSites).length === 0,
      setSiteOn: (hostname, on) => void setSiteDisabled(hostname, !on, undefined, true).then(() => render()),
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
  trackers: { groups: ["trackers", "url-tracking"] },
  cookies: { groups: ["cookie-notices"], key: "cookieBannerAutoReject" },
  tabs: { groups: ["popups"] },
  scams: { groups: [...SCAM_SWITCH_GROUPS] },
};
let idSettings: Settings | null = null;
const noteLabels = {
  states: { paused: tFallback("exStatePaused", "Paused"), block: tFallback("idAlwaysBlocked", "Always blocked"), allow: tFallback("idNeverBlocked", "Never blocked") },
  hidden: (n: number) => (n === 1 ? tFallback("exHiddenOne", "1 thing hidden") : tFallback("exHiddenMany", `${n} things hidden`, String(n))),
  changed: tFallback("idChangedHere", "Changed from Moat's icon"),
};
function idSwitchOn(settings: Settings, name: string): boolean {
  const def = ID_SWITCHES[name]!;
  return def.groups.every((g) => isGroupOn(settings.filterGroups, g)) && (!def.key || settings[def.key]);
}
function renderIdSettings(settings: Settings): void {
  idSettings = settings;
  for (const sw of document.querySelectorAll<HTMLElement>("[data-id-switch]")) sw.setAttribute("aria-checked", String(idSwitchOn(settings, sw.dataset.idSwitch!)));
  for (const sw of document.querySelectorAll<HTMLElement>("[data-id-key]")) sw.setAttribute("aria-checked", String(settings[sw.dataset.idKey as IdKey] === true));
  for (const b of document.querySelectorAll<HTMLElement>("[data-id-theme]")) b.setAttribute("aria-checked", String(b.dataset.idTheme === settings.theme));
  renderLevel(settings);
  renderAllowedSites(
    document,
    exceptionSites(settings, () => null).map((site) => ({ hostname: site.hostname, note: siteNote(site, noteLabels) })),
    siteName,
    siteIcon,
    tFallback,
    restoreSite,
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
// ---------- Protection level ----------

const LEVEL_NAMES: Record<ProtectionLevel, [string, string]> = {
  light: ["levelLight", "Light"],
  balanced: ["levelBalanced", "Balanced"],
  strict: ["levelStrict", "Strict"],
};
const LEVEL_DESCS: Record<ProtectionLevel, [string, string]> = {
  light: ["levelLightDesc", "Blocks ads and dangerous sites. The fewest sites break."],
  balanced: ["levelBalancedDesc", "Also blocks trackers, cookie pop-ups and pop-up tabs. Right for most people."],
  strict: ["levelStrictDesc", "Also blocks fingerprinting and hidden trackers, and hides your IP address. A few sites may break."],
};
/** Light, Balanced or Strict marked, or none and a Custom line when a switch
 * under Advanced was changed (shared/protectionLevels.ts). */
function renderLevel(settings: Settings): void {
  const level = detectLevel(settings);
  for (const b of document.querySelectorAll<HTMLElement>("[data-id-level]")) b.setAttribute("aria-checked", String(b.dataset.idLevel === level));
  const desc = document.getElementById("id-level-desc");
  if (!desc) return;
  if (level === "custom") {
    const near = tFallback(...LEVEL_NAMES[nearestLevel(settings)]);
    desc.textContent = tFallback("levelCustomDesc", `Custom: closest to ${near}, with your own changes under Advanced. Pick a level to go back to it.`, near);
  } else {
    desc.textContent = tFallback(...LEVEL_DESCS[level]);
  }
}
// The latest level picked; an older pick still waiting on Chrome's
// permission prompt doesn't save over it.
let levelPick = 0;
for (const b of document.querySelectorAll<HTMLElement>("[data-id-level]")) {
  b.addEventListener("click", () => {
    if (!idSettings) return;
    const level = b.dataset.idLevel as ProtectionLevel;
    const pick = ++levelPick;
    for (const other of document.querySelectorAll<HTMLElement>("[data-id-level]")) other.setAttribute("aria-checked", String(other === b));
    // The line under the levels follows the pick at once, so it doesn't
    // describe the old level while Chrome's permission prompt is open.
    const desc = document.getElementById("id-level-desc");
    if (desc) desc.textContent = tFallback(...LEVEL_DESCS[level]);
    // Strict turns on Hide IP address, which asks for Chrome's privacy
    // permission first (setSettings); declined, it stays off and reads Custom.
    void setSettings(levelPatch(level, idSettings), () => pick === levelPick).then(() => render());
  });
}
const advancedToggle = document.getElementById("id-advanced-toggle");
advancedToggle?.addEventListener("click", () => {
  const panel = document.getElementById("id-advanced")!;
  panel.hidden = !panel.hidden;
  advancedToggle.setAttribute("aria-expanded", String(!panel.hidden));
});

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
type IdKey = "grayscaleUnblockableAds" | "blockTwitchAds" | "aggressiveFeedAdRemoval" | "hideSeoSpamResults" | "blockThirdPartyCookies" | "cnameUncloaking" | "fingerprintResistance" | "webrtcLeakProtection";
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
