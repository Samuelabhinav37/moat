import "../ui/kai/kaiLife.js";
import "../ui/kai/kaiCostumes.js";
import { wearSavedKaiStyle } from "../ui/kai/kaiStyle";
import "../ui/kai/kaiExtras.js";
import browser from "webextension-polyfill";
import type {
  AllowPermissionGuardOriginMessage,
  FixSiteMessage,
  GetTroubleSuspectMessage,
  AllowOnSiteMessage,
  UndoSiteFixMessage,
  GetStatusMessage,
  GetUiNoticesMessage,
  SetPerSiteOverrideMessage,
  StatusResponse,
  ToggleSiteMessage,
} from "../types";
import { buildFreshStartRemoval } from "./freshStart";
import type { PopupUiNotices } from "../background/updateNotice";
import { applyStaticI18n, getMessageOrFallback } from "../shared/i18n";
import { siteName } from "../shared/siteName";
import { getEffectiveSettings } from "../background/settings";
import { effectiveValue, OVERRIDABLE_KEYS, type OverridableSettingKey } from "../shared/perSiteOverrides";
import { setBreakableHostname } from "./hostnameBreaks";
import { buildSiteIcon, faviconUrl } from "../options/siteIcon";
import { readCachedChoice, rememberTheme } from "../ui/theme";
import { pauseEnd, pauseEndLabel, type PauseLength } from "../shared/pauseDuration";
import { whatsNewUrl } from "../shared/siteUrls";
import { initReportPanel } from "./reportPanel";
import { maybeShowCheckin } from "./checkinCard";
import { siteFixLevel } from "../shared/siteFixes";

// Firefox for Android opens the action popup as a full-width panel with no
// toolbar anchor, so Moat's fixed 260px column reads as a narrow strip. Give
// it a device-width viewport + a class the stylesheet widens to 100% -- but
// ONLY on the Android UA, so desktop Chrome/Firefox (whose toolbar popup has
// no real viewport and is broken outright by a viewport meta, see
// v0.11.62/64) are never touched. Runs before render() so the reflow, if
// any, happens before the popup's first paint.
if (/Android/i.test(navigator.userAgent || "")) {
  document.documentElement.classList.add("moat-android");
  const viewport = document.createElement("meta");
  viewport.name = "viewport";
  viewport.content = "width=device-width, initial-scale=1";
  document.head.append(viewport);
}

applyStaticI18n(document, (key, subs) => browser.i18n.getMessage(key, subs));

async function getStatus(): Promise<StatusResponse> {
  const message: GetStatusMessage = { type: "get-status" };
  return browser.runtime.sendMessage(message) as Promise<StatusResponse>;
}

// Both notices are "view = dismiss" -- shown once, then gone on the next
// open, with no explicit close button. A card the user has to click to
// dismiss is closer to a nag than one that's just gone next time.
async function renderUiNotices(): Promise<void> {
  const message: GetUiNoticesMessage = { type: "get-ui-notices" };
  const notices = (await browser.runtime.sendMessage(message)) as PopupUiNotices;

  const onboardingCard = document.getElementById("onboarding-card")!;
  if (notices.showOnboarding) {
    onboardingCard.hidden = false;
    void browser.runtime.sendMessage({ type: "dismiss-onboarding" });
  }

  const updateNotice = document.getElementById("update-notice")!;
  if (notices.updateAvailable) {
    document.getElementById("update-text")!.textContent = getMessageOrFallback(
      (key, subs) => browser.i18n.getMessage(key, subs),
      "idPopupUpdated",
      `Updated to ${notices.updateVersion}`,
      notices.updateVersion
    );
    (document.getElementById("update-changelog-link") as HTMLAnchorElement).href = whatsNewUrl(notices.updateVersion);
    updateNotice.hidden = false;
    void browser.runtime.sendMessage({ type: "dismiss-update-notice" });
  }
}

// Collapsed by default (see popup.html's <details hidden>) -- a company
// drill-down on top of the existing Ads/Trackers/Popups strip, not a
// dashboard. Hidden entirely when nothing's attributed rather than shown
// empty (most blocked requests have no company match -- TrackerDB only
// covers a fraction of the bundled domains).
function renderCompanyBreakdown(companyBreakdown: Record<string, number>): void {
  const details = document.getElementById("company-details")!;
  const list = document.getElementById("company-list")!;
  const entries = Object.entries(companyBreakdown).sort((a, b) => b[1] - a[1]);

  details.hidden = entries.length === 0;
  // Name them, like Safari's Privacy Report: names make the protection real.
  const line = document.getElementById("company-line")!;
  line.hidden = entries.length === 0;
  const names = entries.map(([company]) => company);
  const msg = (key: string, fallback: string, subs: string[]) => getMessageOrFallback((k, s) => browser.i18n.getMessage(k, s), key, fallback, subs);
  line.textContent =
    names.length === 1
      ? msg("popupFromOne", `From ${names[0]}.`, [names[0]!])
      : names.length === 2
        ? msg("popupFromTwo", `From ${names[0]} and ${names[1]}.`, [names[0]!, names[1]!])
        : names.length > 2
          ? names.length === 3
            ? msg("popupFromThree", `From ${names[0]}, ${names[1]} and 1 other.`, [names[0]!, names[1]!])
            : msg("popupFromMany", `From ${names[0]}, ${names[1]} and ${names.length - 2} others.`, [names[0]!, names[1]!, String(names.length - 2)])
          : "";
  list.replaceChildren(
    ...entries.map(([company, count]) => {
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = company;
      const n = document.createElement("span");
      n.className = "n";
      n.textContent = String(count);
      li.append(name, n);
      return li;
    })
  );
}

// [messageKey, English fallback] -- same tuple convention options.ts's own
// PROTECTIONS list uses for titleKey/descKey, so a missing/failed i18n
// lookup falls back to real text instead of the raw settings-key name.
const OVERRIDE_LABEL_KEYS: Record<OverridableSettingKey, readonly [string, string]> = {
  fingerprintResistance: ["popupOverrideFingerprint", "Stop sites recognizing your device"],
  cookieBannerAutoReject: ["popupOverrideCookieBanner", "Reject cookie banners"],
  aggressiveFeedAdRemoval: ["popupOverrideFeedAds", "Hide sponsored posts"],
  hideSeoSpamResults: ["popupOverrideSeoSpam", "Hide low-quality search results"],
};

// One-line plain-language explanation under each override's title -- this
// panel is the first place a lot of people see these settings at all, with
// no drawer to click into for more detail the way options.ts's Protection
// tab has. Someone who's never heard "fingerprinting" or "SEO" shouldn't
// have to already know the term to know what the switch does.
const OVERRIDE_SUBTITLE_KEYS: Record<OverridableSettingKey, readonly [string, string]> = {
  fingerprintResistance: [
    "popupOverrideFingerprintSub",
    "Makes your browser look slightly different on each site, so it's harder for sites to recognize you.",
  ],
  cookieBannerAutoReject: [
    "popupOverrideCookieBannerSub",
    "Automatically clicks “reject” on cookie banners for you.",
  ],
  aggressiveFeedAdRemoval: [
    "popupOverrideFeedAdsSub",
    "Hides sponsored and promoted posts as you scroll.",
  ],
  hideSeoSpamResults: [
    "popupOverrideSeoSpamSub",
    "Hides search results from a list of known low-quality sites.",
  ],
};

// Always shown when a hostname is known -- these 4 settings' isEnabled()
// gates already call effectiveValue() themselves (see content/bridge.ts,
// consentRejector.ts, feedAdScanner.ts, searchSlopFilterEntry.ts), so
// toggling a row here takes effect on the next check with no other plumbing.
// One direct getEffectiveSettings() read, same pattern options.ts already
// uses -- this panel doesn't go through StatusResponse since it needs the
// full settings object, not just the popup's existing per-tab summary.
async function renderSiteOverrides(hostname: string): Promise<void> {
  const details = document.getElementById("site-overrides")!;
  const list = document.getElementById("site-overrides-list")!;
  const settings = await getEffectiveSettings();

  list.replaceChildren(
    ...OVERRIDABLE_KEYS.map((key) => {
      const row = document.createElement("div");
      row.className = "override-row";

      const labelWrap = document.createElement("div");
      labelWrap.className = "label";
      const labelText = document.createElement("span");
      labelText.textContent = getMessageOrFallback(
        (k) => browser.i18n.getMessage(k),
        ...OVERRIDE_LABEL_KEYS[key]
      );
      const subtitleText = document.createElement("span");
      subtitleText.className = "sub";
      subtitleText.textContent = getMessageOrFallback(
        (k) => browser.i18n.getMessage(k),
        ...OVERRIDE_SUBTITLE_KEYS[key]
      );
      const resetButton = document.createElement("button");
      resetButton.type = "button";
      resetButton.className = "reset";
      resetButton.textContent = getMessageOrFallback(
        (k) => browser.i18n.getMessage(k),
        "popupOverrideReset",
        "Reset"
      );
      resetButton.hidden = settings.perSiteOverrides[hostname]?.[key] === undefined;
      labelWrap.append(labelText, subtitleText, resetButton);

      const switchLabel = document.createElement("label");
      switchLabel.className = "switch switch--sm";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = effectiveValue(settings, hostname, key);
      const track = document.createElement("span");
      track.className = "track";
      const thumb = document.createElement("span");
      thumb.className = "thumb";
      track.append(thumb);
      switchLabel.append(input, track);

      function send(value: boolean | null): void {
        const message: SetPerSiteOverrideMessage = { type: "set-per-site-override", hostname, key, value };
        void browser.runtime.sendMessage(message);
      }

      input.addEventListener("change", () => {
        send(input.checked);
        resetButton.hidden = false;
      });
      resetButton.addEventListener("click", () => {
        send(null);
        input.checked = settings[key];
        resetButton.hidden = true;
      });

      row.append(labelWrap, switchLabel);
      return row;
    })
  );

  details.hidden = false;
}

const PERMISSION_GUARD_LINK_IDS = {
  camera: "permission-guard-allow-camera",
  microphone: "permission-guard-allow-microphone",
  location: "permission-guard-allow-location",
} as const;

// Only shows a kind's "Allow ... here" link when that kind's guard is
// actually on (StatusResponse.permissionGuard) -- see
// background/permissionGuard.ts. Each link is scoped to the tab's own
// hostname; clicking one sends a one-shot message and hides itself rather
// than tracking live contentSettings state back (getting that right would
// need another round trip for a link the user is about to make irrelevant
// anyway by clicking it).
function renderPermissionGuardNotice(
  hostname: string,
  guard: StatusResponse["permissionGuard"]
): void {
  const notice = document.getElementById("permission-guard-notice")!;
  let anyVisible = false;
  for (const [kind, id] of Object.entries(PERMISSION_GUARD_LINK_IDS) as [
    keyof typeof PERMISSION_GUARD_LINK_IDS,
    string,
  ][]) {
    const link = document.getElementById(id) as HTMLAnchorElement;
    if (!guard[kind]) {
      link.hidden = true;
      continue;
    }
    link.hidden = false;
    anyVisible = true;
    link.onclick = (event) => {
      event.preventDefault();
      const message: AllowPermissionGuardOriginMessage = {
        type: "allow-permission-guard-origin",
        hostname,
        kind,
      };
      void browser.runtime.sendMessage(message);
      link.hidden = true;
    };
  }
  notice.hidden = !anyVisible;
}

/** "Moat is paused on example.com." as one message, with the site dropped
 * in where the translation puts $HOST$ and still breakable at its dots.
 * Right after the switch is flipped the page still runs as it loaded, so
 * that sentence also asks for a reload. */
function renderPausedSentence(el: HTMLElement, hostname: string, justPaused: boolean): void {
  const MARK = "\u0001";
  const sentence = justPaused
    ? getMessageOrFallback(
        (key, subs) => browser.i18n.getMessage(key, subs),
        "popupPausedOn",
        `Moat is paused on ${MARK}. Reload the page to apply it.`,
        MARK
      )
    : getMessageOrFallback((key, subs) => browser.i18n.getMessage(key, subs), "popupPausedHere", `Moat is paused on ${MARK}.`, MARK);
  const [before = "", after = ""] = sentence.split(MARK);
  const host = document.createElement("span");
  host.className = "paused-host";
  setBreakableHostname(host, hostname);
  el.replaceChildren(before, host, after);
}

async function render(): Promise<void> {
  const status = await getStatus();

  // Filter lists the browser's shared DNR budget forced off (another rule-
  // heavy extension is usually the cause) -- the options page already shows
  // the full detail + per-list badges; this is the one-line heads-up so it's
  // visible without opening Settings.
  // Only when ads or trackers had to go. On Firefox some lists never fit
  // its 30,000-rule limit by design (Settings > Filter lists says which),
  // and a notice on every page would be noise.
  if (status.droppedFilterGroups.some((group) => group === "ads" || group === "trackers")) {
    document.getElementById("budget-notice")!.hidden = false;
  }

  renderHeadline(status.blockedOnTab, status.breakdown, false);
  document.getElementById("count-ads")!.textContent = String(status.breakdown.ads);
  document.getElementById("count-trackers")!.textContent = String(status.breakdown.trackers);
  document.getElementById("count-popups")!.textContent = String(status.breakdown.popups);
  const unsorted = document.getElementById("unsorted")!;
  unsorted.hidden = status.unsorted <= 0;
  if (status.unsorted > 0) {
    unsorted.textContent = getMessageOrFallback(
      (key, subs) => browser.i18n.getMessage(key, subs),
      "popupUnsorted",
      `Plus ${status.unsorted} more blocked`,
      String(status.unsorted)
    );
  }
  renderCompanyBreakdown(status.companyBreakdown);

  const hostnameEl = document.getElementById("hostname")!;
  const siteCard = document.getElementById("site-card")!;
  const toggle = document.getElementById("site-toggle") as HTMLInputElement;
  const stats = document.getElementById("stats")!;
  const countToggle = document.getElementById("count-toggle") as HTMLButtonElement;
  const pausedBanner = document.getElementById("paused-banner")!;
  const pausedText = document.getElementById("paused-text")!;
  const siteState = document.getElementById("site-state")!;
  const siteStateText = document.getElementById("site-state-text")!;
  const reloadButton = document.getElementById("reload-page") as HTMLButtonElement;
  const reportButton = document.getElementById("report-problem") as HTMLButtonElement;
  const freshStartButton = document.getElementById("fresh-start-button") as HTMLButtonElement;

  if (!status.hostname) {
    // A browser page (new tab, settings, an extension store): nothing to
    // count, pause, hide or report here.
    // Kai rests and says where Moat works; nothing to press.
    siteCard.classList.add("is-internal");
    stats.hidden = true;
    countToggle.hidden = false;
    countToggle.disabled = true;
    document.getElementById("headline")!.textContent = getMessageOrFallback((key) => browser.i18n.getMessage(key), "idPopupOpenSite", "Open a website");
    hostnameEl.textContent = getMessageOrFallback((key) => browser.i18n.getMessage(key), "idPopupSitesOnly", "Moat works on sites, not browser pages");
    document.getElementById("site-action")!.hidden = true;
    kai?.setMood("asleep");
    document.getElementById("start-picker")!.hidden = true;
    return;
  }

  reportButton.hidden = false;
  // Not on top of an update notice or the first-run card.
  void maybeShowCheckin(document, () => !document.getElementById("update-notice")!.hidden || !document.getElementById("onboarding-card")!.hidden).catch(() => {});
  // The actual http(s)-only guard lives in freshStart.ts and runs again at
  // click time against the tab's real URL -- status.hostname here is only
  // used to decide whether to show the button at all, same condition that
  // already gates the whole site-card above.
  freshStartButton.hidden = false;
  // The card names the site the way people say it ("Spotify" for
  // open.spotify.com), with its own icon from the browser's cache (Chrome)
  // or its letter. The address is the tooltip.
  const shownHost = status.hostname.replace(/^www\./i, "");
  setBreakableHostname(hostnameEl, siteName(status.hostname));
  hostnameEl.title = shownHost;
  const faviconsSupported = (browser.runtime.getManifest().permissions ?? []).includes("favicon");
  const icon = buildSiteIcon(document, status.hostname, faviconUrl(status.hostname, (path) => browser.runtime.getURL(path), faviconsSupported));
  icon.classList.add("site-favicon");
  icon.id = "site-favicon";
  document.getElementById("site-favicon")?.replaceWith(icon);
  renderPermissionGuardNotice(status.hostname, status.permissionGuard);
  void renderSiteOverrides(status.hostname).catch(() => {
    // Best-effort -- the core pause/protect toggle above still works fine
    // without this panel if the settings read fails.
  });
  toggle.checked = !status.siteDisabled;
  toggle.disabled = !status.enabled;
  // Kai and the button under the count both flip this site's switch.
  const kaiToggle = document.getElementById("kai-toggle") as HTMLButtonElement;
  const siteAction = document.getElementById("site-action") as HTMLButtonElement;
  kaiToggle.disabled = toggle.disabled;
  siteAction.disabled = toggle.disabled;
  kaiToggle.addEventListener("click", () => {
    toggle.click();
    if (toggle.checked) kai?.do("hop");
  });
  siteAction.addEventListener("click", () => toggle.click());

  // justPaused: paused from this popup just now, so the open page still has
  // Moat running until it reloads. Opened on an already-paused site, the
  // page loaded without Moat and there's nothing to reload.
  function setPaused(paused: boolean, justPaused = false): void {
    renderHeadline(status.blockedOnTab, status.breakdown, paused);
    countToggle.hidden = false;
    countToggle.disabled = paused;
    stats.hidden = paused || countToggle.getAttribute("aria-expanded") !== "true";
    pausedBanner.hidden = !paused;
    reloadButton.hidden = !justPaused;
    pausedText.classList.toggle("just", justPaused);
    if (paused) renderPausedSentence(pausedText, shownHost, justPaused);
    siteState.classList.toggle("paused", paused);
    siteCard.classList.toggle("is-paused", paused);
    // Off on this site: a red cross on Kai's screen. Moat off everywhere: Kai sleeps.
    if (!status.enabled) kai?.setMood("asleep");
    else kai?.setOff?.(paused);
    siteAction.classList.toggle("solid", paused && !justPaused);
    siteAction.textContent = getMessageOrFallback(
      (key) => browser.i18n.getMessage(key),
      paused ? "popupTurnBackOn" : "idPopupTurnOff",
      paused ? "Turn back on" : "Turn off"
    );
    siteStateText.textContent = getMessageOrFallback(
      (key) => browser.i18n.getMessage(key),
      paused ? "popupPaused" : "popupProtected",
      paused ? "paused" : "protected"
    );
  }

  setPaused(status.siteDisabled || !status.enabled);
  // Kai says hello: a small pounce when something was blocked here.
  if (status.enabled && !status.siteDisabled) {
    setTimeout(() => {
      if (status.blockedOnTab > 0) { kai?.do("catch"); setTimeout(() => kai?.lightAntenna(900), 380); }
      else kai?.react("hello");
    }, 450);
  }

  // A paused site can turn itself back on in an hour or a day.
  const pauseLength = document.getElementById("pause-length")!;
  const pauseLengthText = document.getElementById("pause-length-text")!;
  const msg = (key: string, fallback: string, sub?: string) => getMessageOrFallback((k, s) => browser.i18n.getMessage(k, s), key, fallback, sub);
  function showPauseLength(until: number | undefined): void {
    pauseLength.hidden = false;
    if (until === undefined) {
      pauseLengthText.textContent = msg("idPopupBackIn", "Back on in");
    } else {
      const when = pauseEndLabel(until, Date.now(), msg("pauseTomorrow", "tomorrow"));
      pauseLengthText.textContent = msg("idPopupBackAt", `Back on ${when}, or in`, when);
    }
  }
  if (status.siteDisabled && status.enabled) {
    void getEffectiveSettings().then((settings) => showPauseLength(settings.pausedUntil[status.hostname]));
  }
  for (const button of pauseLength.querySelectorAll<HTMLButtonElement>("button[data-length]")) {
    button.addEventListener("click", () => {
      const until = pauseEnd(button.dataset.length as PauseLength, Date.now());
      const message: ToggleSiteMessage = { type: "toggle-site", hostname: status.hostname, disabled: true, from: "popup", ...(until !== undefined ? { until } : {}) };
      void browser.runtime.sendMessage(message);
      showPauseLength(until);
    });
  }

  toggle.addEventListener("change", () => {
    const disabled = !toggle.checked;
    const message: ToggleSiteMessage = { type: "toggle-site", hostname: status.hostname, disabled, from: "popup" };
    void browser.runtime.sendMessage(message);
    setPaused(disabled || !status.enabled, disabled);
    if (disabled && status.enabled) showPauseLength(undefined);
    else pauseLength.hidden = true;
  });

  // "Fix this site": each press relaxes one more thing here and reloads the
  // page; past the last step it pauses (shared/siteFixes.ts).
  const fixButton = document.getElementById("fix-site") as HTMLButtonElement;
  const fixNote = document.getElementById("fix-note")!;
  const fixText = document.getElementById("fix-text")!;
  const FIX_TEXT: Record<1 | 2 | 3, [string, string]> = {
    1: ["popupFixed1", "Pop-ups are allowed here."],
    2: ["popupFixed2", "Pop-up blocking, fingerprint protection and cookie-banner clicks are off here."],
    3: ["popupFixed3", "Nothing is blocked on this site now, except dangerous sites."],
  };
  function showFix(level: 0 | 1 | 2 | 3): void {
    fixNote.hidden = level === 0 || !toggle.checked;
    // Step 3 blocks nothing here, so the site doesn't read "Protected".
    if (toggle.checked && status.enabled) {
      siteState.classList.toggle("paused", level === 3);
      siteStateText.textContent = level === 3 ? msg("popupNotBlocking", "Not blocking") : msg("popupProtected", "Protected");
    }
    if (level === 0) return;
    const [key, fallback] = FIX_TEXT[level];
    const next = level === 3 ? msg("popupFixLast", "Still broken? Fix again pauses Moat here.") : msg("popupFixAgain", "Still broken? Fix again.");
    fixText.textContent = `${msg(key, fallback)} ${next}`;
  }
  async function reloadTab(): Promise<void> {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab?.id !== undefined) await browser.tabs.reload(tab.id);
  }
  fixButton.hidden = !status.enabled || status.siteDisabled;
  let fixLevel: 0 | 1 | 2 | 3 = 0;
  void getEffectiveSettings().then((settings) => showFix((fixLevel = siteFixLevel(settings, status.hostname))));
  toggle.addEventListener("change", () => {
    fixButton.hidden = !toggle.checked || !status.enabled;
    showFix(fixLevel);
  });
  fixButton.addEventListener("click", async () => {
    fixButton.disabled = true;
    const message: FixSiteMessage = { type: "fix-site", hostname: status.hostname };
    const { level } = (await browser.runtime.sendMessage(message)) as { level: 1 | 2 | 3 | 4 };
    await reloadTab();
    if (level === 4) {
      toggle.checked = false;
      fixButton.hidden = true;
      fixNote.hidden = true;
      setPaused(true);
      showPauseLength(undefined);
    } else {
      showFix((fixLevel = level));
    }
    fixButton.disabled = false;
  });
  document.getElementById("fix-undo")!.addEventListener("click", async () => {
    const message: UndoSiteFixMessage = { type: "undo-site-fix", hostname: status.hostname };
    await browser.runtime.sendMessage(message);
    showFix((fixLevel = 0));
    await reloadTab();
  });

  // Moat's guess at what broke this page: only after the site gave trouble
  // (a pause, a fix, a quick reload). "Allow it here" lets that one host
  // load on this site and turns Moat back on here if it was paused.
  const suspectNote = document.getElementById("suspect-note")!;
  const suspectText = document.getElementById("suspect-text")!;
  const suspectAllow = document.getElementById("suspect-allow") as HTMLButtonElement;
  async function showSuspect(): Promise<void> {
    if (!status.enabled) return;
    const message: GetTroubleSuspectMessage = { type: "get-trouble-suspect", hostname: status.hostname };
    const suspect = (await browser.runtime.sendMessage(message)) as { host: string } | null | undefined;
    suspectNote.hidden = !suspect;
    if (!suspect) return;
    suspectText.textContent = msg("popupSuspect", `Moat blocked ${suspect.host} here. That may be what broke it.`, suspect.host);
    suspectAllow.hidden = false;
    suspectAllow.onclick = async () => {
      suspectAllow.disabled = true;
      const allow: AllowOnSiteMessage = { type: "allow-on-site", hostname: status.hostname, host: suspect.host };
      await browser.runtime.sendMessage(allow);
      if (!toggle.checked) {
        const resume: ToggleSiteMessage = { type: "toggle-site", hostname: status.hostname, disabled: false, from: "popup" };
        await browser.runtime.sendMessage(resume);
        toggle.checked = true;
        setPaused(false);
        pauseLength.hidden = true;
        fixButton.hidden = false;
      }
      await reloadTab();
      suspectText.textContent = msg("popupAllowedHere", `${suspect.host} loads here now. Everything else stays blocked.`, suspect.host);
      suspectAllow.disabled = false;
      suspectAllow.textContent = msg("popupFixUndo", "Undo");
      suspectAllow.onclick = async () => {
        const undo: UndoSiteFixMessage = { type: "undo-site-fix", hostname: status.hostname };
        await browser.runtime.sendMessage(undo);
        suspectNote.hidden = true;
        showFix((fixLevel = 0));
        await reloadTab();
      };
    };
  }
  void showSuspect();
  toggle.addEventListener("change", () => void showSuspect());

  // "6 blocked on this page" opens to the split and the companies.
  countToggle.addEventListener("click", () => {
    const open = countToggle.getAttribute("aria-expanded") !== "true";
    countToggle.setAttribute("aria-expanded", String(open));
    stats.hidden = !open;
  });

  reloadButton.addEventListener("click", async () => {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab?.id !== undefined) await browser.tabs.reload(tab.id);
    window.close();
  });
}

for (const id of ["open-options", "budget-open-options"]) {
  document.getElementById(id)?.addEventListener("click", (event) => {
    event.preventDefault();
    void browser.runtime.openOptionsPage();
  });
}

document.getElementById("start-picker")?.addEventListener("click", async () => {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id !== undefined) {
    const tabId = tab.id;
    try {
      await browser.tabs.sendMessage(tabId, { type: "start-picker" });
    } catch {
      // No content script listening yet -- element-picker.js only
      // auto-injects on page load, so a tab left open since before the
      // extension was last installed/reloaded has no receiver. Inject it on
      // demand and retry once. This still no-ops on pages content scripts
      // can never run on (chrome://, the Web Store), which reject the
      // injection the same way.
      try {
        await browser.scripting.executeScript({ target: { tabId }, files: ["element-picker.js"] });
        await browser.tabs.sendMessage(tabId, { type: "start-picker" });
      } catch {
        // Nothing more we can do here.
      }
    }
  }
  window.close();
});

// Two-click confirm, no native confirm() dialog: first click arms it (text
// + .confirming swap) for CONFIRM_WINDOW_MS, second click within that
// window actually clears the site's cookies/storage/service workers. A
// genuinely destructive, hard-to-reverse action (it logs the user out of
// the site) earns this over the single-click pattern every other button
// here uses.
const CONFIRM_WINDOW_MS = 4000;
const freshStartButton = document.getElementById("fresh-start-button") as HTMLButtonElement;
// The button's own textContent isn't used for state text anymore -- it now
// carries a persistent caution-triangle icon (see popup.html) that a raw
// `.textContent =` on the button itself would silently wipe out. Every
// state-text update below targets this inner <span> instead.
const freshStartButtonLabel = freshStartButton.querySelector("span")!;
let freshStartArmed = false;
let freshStartResetTimer: ReturnType<typeof setTimeout> | undefined;

function resetFreshStartButton(): void {
  freshStartArmed = false;
  freshStartButton.classList.remove("confirming");
  freshStartButtonLabel.textContent = getMessageOrFallback(
    (key) => browser.i18n.getMessage(key),
    "popupFreshStartButton",
    "Clear site data…"
  );
}

freshStartButton.addEventListener("click", async () => {
  if (!freshStartArmed) {
    freshStartArmed = true;
    freshStartButton.classList.add("confirming");
    freshStartButtonLabel.textContent = getMessageOrFallback(
      (key) => browser.i18n.getMessage(key),
      "popupFreshStartConfirm",
      "Click again to clear. You'll be signed out of this site."
    );
    clearTimeout(freshStartResetTimer);
    freshStartResetTimer = setTimeout(resetFreshStartButton, CONFIRM_WINDOW_MS);
    return;
  }

  clearTimeout(freshStartResetTimer);
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  // runtime.getBrowserInfo() only exists on Firefox (see freshStart.ts's own
  // header comment) -- reused here as feature detection, the same posture
  // background/privacySettings.ts already takes for a different Chrome/
  // Firefox API-shape split.
  const isFirefox = typeof browser.runtime.getBrowserInfo === "function";
  const removal = buildFreshStartRemoval(tab?.url, isFirefox);
  if (!removal) {
    resetFreshStartButton();
    return;
  }

  try {
    // @types/webextension-polyfill's RemovalOptions only models Firefox's
    // `hostnames` field, not Chrome's `origins` -- same "runtime-branch,
    // cast the one the types don't model" posture as
    // background/privacySettings.ts's ChromeThirdPartyCookies.
    await browser.browsingData.remove(
      removal.filter as browser.BrowsingData.RemovalOptions,
      removal.dataToRemove
    );
    if (tab?.id !== undefined) await browser.tabs.reload(tab.id);
    window.close();
  } catch {
    resetFreshStartButton();
    freshStartButtonLabel.textContent = getMessageOrFallback(
      (key) => browser.i18n.getMessage(key),
      "popupFreshStartError",
      "Couldn't clear this site's data. Reload the page and try again."
    );
  }
});

initReportPanel(document);

// The real Kai (kaiLife.js), fully alive: floats, breathes, follows the pointer.
const kai = window.Kai?.(document.getElementById("kai-pop") as HTMLElement, { src: "characters/", imgWidth: 160, auto: true });
// The costume and personality picked on the welcome page.
wearSavedKaiStyle(kai);

/* One sentence for this page: "Blocked 2 Trackers" when only one kind was
 * blocked, "Blocked 14" when several were, "Nothing to block", or "Moat is
 * off here". The number stays in #count. */
function renderHeadline(total: number, kinds: { ads: number; trackers: number; popups: number }, paused: boolean): void {
  const el = document.getElementById("headline")!;
  const msg = (key: string, fallback: string, sub?: string) => getMessageOrFallback((k, s) => browser.i18n.getMessage(k, s), key, fallback, sub);
  if (paused || total <= 0) {
    el.textContent = paused ? msg("idPopupOffHere", "Moat is off here") : msg("idPopupNothing", "Nothing to block");
    return;
  }
  const only = (Object.entries(kinds) as [keyof typeof kinds, number][]).filter(([, n]) => n > 0);
  const one = total === 1;
  const NAMES: Record<keyof typeof kinds, readonly [string, string]> = {
    ads: one ? ["idPopupBlockedAd", "Blocked $1 Ad"] : ["idPopupBlockedAds", "Blocked $1 Ads"],
    trackers: one ? ["idPopupBlockedTracker", "Blocked $1 Tracker"] : ["idPopupBlockedTrackers", "Blocked $1 Trackers"],
    popups: one ? ["idPopupBlockedPopup", "Blocked $1 Pop-up"] : ["idPopupBlockedPopups", "Blocked $1 Pop-ups"],
  };
  const MARK = "\u0001";
  const [key, fallback]: readonly [string, string] = only.length === 1 && only[0]![1] === total ? NAMES[only[0]![0]] : ["idPopupBlocked", "Blocked $1"];
  const [before = "", after = ""] = msg(key, fallback.replace("$1", MARK), MARK).split(MARK);
  el.replaceChildren(before, Object.assign(document.createElement("b"), { id: "count", textContent: total.toLocaleString() }), after);
}

void render().catch(() => {
  document.getElementById("site-card")!.textContent = getMessageOrFallback(
    (key) => browser.i18n.getMessage(key),
    "popupLoadError",
    "Couldn't load this page's details. Click Moat's icon again."
  );
});

// The theme setting may have changed on another device or in a restored
// backup; keep this browser's fast-start copy (ui/theme.ts) in step.
void getEffectiveSettings().then((settings) => {
  if (readCachedChoice() !== settings.theme) rememberTheme(settings.theme);
});
void renderUiNotices().catch(() => {
  // Best-effort convenience cards (onboarding, "what's new") -- if the
  // background worker doesn't answer, the popup is still fully usable
  // without them, so there's nothing to surface to the user here.
});
