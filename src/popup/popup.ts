import "../ui/kai/kaiLife.js";
import "../ui/kai/kaiCostumes.js";
import { loadKaiStyle, wearSavedKaiStyle } from "../ui/kai/kaiStyle";
import { mountKaiStand, type StandHandle } from "../ui/kai/kaiStand";
import "../ui/kai/kaiExtras.js";
import browser from "webextension-polyfill";
import type {
  AllowPermissionGuardOriginMessage,
  UndoSiteFixMessage,
  GetStatusMessage,
  GetUiNoticesMessage,
  SetSettingsPatchMessage,
  StatusResponse,
  ToggleSiteMessage,
} from "../types";
import type { PopupUiNotices } from "../background/updateNotice";
import { applyStaticI18n, getMessageOrFallback } from "../shared/i18n";
import { siteName } from "../shared/siteName";
import { getEffectiveSettings } from "../background/settings";
import { setBreakableHostname } from "./hostnameBreaks";
import { buildSiteIcon, faviconUrl } from "../options/siteIcon";
import { readCachedChoice, rememberTheme } from "../ui/theme";
import { pauseEnd, pauseEndLabel, type PauseLength } from "../shared/pauseDuration";
import { whatsNewUrl } from "../shared/siteUrls";
import { initReportPanel } from "./reportPanel";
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


  const hostnameEl = document.getElementById("hostname")!;
  const siteCard = document.getElementById("site-card")!;
  const toggle = document.getElementById("site-toggle") as HTMLInputElement;
  const countToggle = document.getElementById("count-toggle")!;
  const pausedBanner = document.getElementById("paused-banner")!;
  const pausedText = document.getElementById("paused-text")!;
  const siteState = document.getElementById("site-state")!;
  const siteStateText = document.getElementById("site-state-text")!;
  const reloadButton = document.getElementById("reload-page") as HTMLButtonElement;
  const reportButton = document.getElementById("report-problem") as HTMLButtonElement;

  if (!status.hostname) {
    // A browser page (new tab, settings, an extension store): nothing to
    // count, pause, hide or report here.
    // Kai rests and says where Moat works; nothing to press.
    siteCard.classList.add("is-internal");
    countToggle.hidden = false;
    document.getElementById("headline")!.textContent = getMessageOrFallback((key) => browser.i18n.getMessage(key), "idPopupOpenSite", "Open a website");
    hostnameEl.textContent = getMessageOrFallback((key) => browser.i18n.getMessage(key), "idPopupSitesOnly", "Moat works on sites, not browser pages");
    document.getElementById("site-action")!.hidden = true;
    // Nothing is protected on a browser page, so don't say "Protected".
    siteState.hidden = true;
    kai?.setMood("asleep");
    document.getElementById("start-picker")!.hidden = true;
    document.getElementById("more-open")!.hidden = true;
    return;
  }

  reportButton.hidden = false;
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
  toggle.checked = !status.siteDisabled;
  toggle.disabled = !status.enabled;
  // Kai and the button under the count both flip this site's switch.
  const kaiToggle = document.getElementById("kai-toggle") as HTMLButtonElement;
  const siteAction = document.getElementById("site-action") as HTMLButtonElement;
  kaiToggle.disabled = toggle.disabled;
  kaiToggle.addEventListener("click", () => {
    toggle.click();
    if (toggle.checked) kai?.do("hop");
  });
  siteAction.addEventListener("click", () => {
    // Off everywhere: the one button turns Moat back on everywhere.
    if (!status.enabled) {
      const message: SetSettingsPatchMessage = { type: "set-settings-patch", patch: { enabled: true } };
      void browser.runtime.sendMessage(message).then(() => location.reload());
      return;
    }
    toggle.click();
  });

  // justPaused: paused from this popup just now, so the open page still has
  // Moat running until it reloads. Opened on an already-paused site, the
  // page loaded without Moat and there's nothing to reload.
  const pauseLength = document.getElementById("pause-length")!;
  const pauseLengthText = document.getElementById("pause-length-text")!;
  function setPaused(paused: boolean, justPaused = false): void {
    renderHeadline(status.blockedOnTab, status.breakdown, paused, !status.enabled);
    countToggle.hidden = false;
    pausedBanner.hidden = !paused;
    // Just turned off: Reload page, with Turn back on as a quiet second.
    reloadButton.hidden = !justPaused;
    if (justPaused) pauseLength.hidden = true;
    pausedText.classList.toggle("just", justPaused);
    if (paused) renderPausedSentence(pausedText, shownHost, justPaused);
    siteState.classList.toggle("paused", paused);
    siteCard.classList.toggle("is-paused", paused);
    // Off on this site: a red cross on Kai's screen. Moat off everywhere: Kai sleeps.
    if (!status.enabled) kai?.setMood("asleep");
    else kai?.setOff?.(paused);
    // On the stand: Kai lands and sleeps, its little world goes still.
    standOff = paused;
    stand?.setOff(paused);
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

  // One save in flight at a time, then only the latest choice: quick
  // repeated clicks settle at once instead of queueing a write per click.
  let sentDisabled = status.siteDisabled;
  let inFlight = false;
  async function syncSiteState(): Promise<void> {
    if (inFlight) return;
    inFlight = true;
    try {
      while (!toggle.checked !== sentDisabled) {
        const disabled = !toggle.checked;
        const message: ToggleSiteMessage = { type: "toggle-site", hostname: status.hostname, disabled, from: "popup" };
        await browser.runtime.sendMessage(message).catch(() => {});
        sentDisabled = disabled;
      }
    } finally {
      inFlight = false;
    }
  }
  toggle.addEventListener("change", () => {
    const disabled = !toggle.checked;
    void syncSiteState();
    setPaused(disabled || !status.enabled, disabled);
    if (!disabled) pauseLength.hidden = true;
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
    fixText.textContent = msg(key, fallback);
  }
  async function reloadTab(): Promise<void> {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab?.id !== undefined) await browser.tabs.reload(tab.id);
  }
  // One way out since 0.11.356: Kai's "Turn off here". Fixes made before stay
  // listed here with Undo, and under Settings > Exceptions.
  fixButton.hidden = true;
  let fixLevel: 0 | 1 | 2 | 3 = 0;
  void getEffectiveSettings().then((settings) => showFix((fixLevel = siteFixLevel(settings, status.hostname))));
  toggle.addEventListener("change", () => {
    showFix(fixLevel);
  });
  document.getElementById("fix-undo")!.addEventListener("click", async () => {
    const message: UndoSiteFixMessage = { type: "undo-site-fix", hostname: status.hostname };
    await browser.runtime.sendMessage(message);
    showFix((fixLevel = 0));
    await reloadTab();
  });


  // "6 blocked on this page" opens to the split and the companies.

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
      // Only the picker answers true; anything else means it isn't loaded.
      if ((await browser.tabs.sendMessage(tabId, { type: "start-picker" })) !== true) throw new Error("no picker");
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

// "Something not right?" opens its own screen with Hide something and Report a problem.
{
  const main = document.querySelector("main")!;
  const panel = document.getElementById("more-panel")!;
  const opener = document.getElementById("more-open") as HTMLButtonElement;
  opener.addEventListener("click", () => {
    document.getElementById("mp-host")!.textContent = document.getElementById("hostname")!.textContent;
    main.hidden = true;
    panel.hidden = false;
    document.getElementById("mp-title")!.focus();
  });
  document.getElementById("mp-back")!.addEventListener("click", () => {
    panel.hidden = true;
    main.hidden = false;
    opener.focus();
  });
}
initReportPanel(document);

// The real Kai (kaiLife.js), fully alive: floats, breathes, follows the pointer.
const kai = window.Kai?.(document.getElementById("kai-pop") as HTMLElement, { src: "characters/", imgWidth: 160, auto: true, calm: true });
// The costume and personality picked on the welcome page, and Kai's stand.
wearSavedKaiStyle(kai);
let stand: StandHandle | undefined;
let standOff = false;
void loadKaiStyle()
  .then((s) => {
    stand = mountKaiStand(document.getElementById("kai-toggle")!, document.getElementById("kai-pop")!, kai, s.stand);
    stand.setOff(standOff);
  })
  .catch(() => {});

/* One sentence for this page: "Blocked 2 Trackers" when only one kind was
 * blocked, "Blocked 14" when several were, "Nothing to block", or "Moat is
 * off here". The number stays in #count. */
function renderHeadline(total: number, kinds: { ads: number; trackers: number; popups: number }, paused: boolean, offEverywhere = false): void {
  const el = document.getElementById("headline")!;
  const msg = (key: string, fallback: string, sub?: string) => getMessageOrFallback((k, s) => browser.i18n.getMessage(k, s), key, fallback, sub);
  if (paused || total <= 0) {
    el.textContent = offEverywhere ? msg("idPopupOff", "Moat is off") : paused ? msg("idPopupOffHere", "Moat is off here") : msg("idPopupNothing", "Nothing to block");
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
