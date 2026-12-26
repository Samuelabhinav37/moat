import "../ui/kai/kaiLife.js";
import "../ui/kai/kaiCostumes.js";
import { loadKaiStyle, wearSavedKaiStyle } from "../ui/kai/kaiStyle";
import { mountKaiStand, type StandHandle } from "../ui/kai/kaiStand";
import "../ui/kai/kaiExtras.js";
import browser from "webextension-polyfill";
import type {
  UndoSiteFixMessage,
  GetStatusMessage,
  GetUiNoticesMessage,
  SetPrivateMessage,
  SetSettingsPatchMessage,
  StatusResponse,
  ToggleSiteMessage,
} from "../types";
import type { PopupUiNotices } from "../background/updateNotice";
import { applyStaticI18n, getMessageOrFallback } from "../shared/i18n";
import { siteName } from "../shared/siteName";
import { getEffectiveSettings } from "../background/settings";
import { PRIVATE_PERMISSIONS } from "../background/privateVisits";
import { setBreakableHostname } from "./hostnameBreaks";
import { buildSiteIcon, faviconUrl } from "../options/siteIcon";
import { readCachedChoice, rememberTheme } from "../ui/theme";
import { pauseEnd, pauseEndLabel, pauseLengthFor, type PauseLength } from "../shared/pauseDuration";
import { pauseEndFor, pauseEntriesFor, pauseSiteFor } from "../shared/pauseScope";
import { whatsNewUrl } from "../shared/siteUrls";
import { siteFixLevel } from "../shared/siteFixes";
import { LIST_LABELS } from "../options/filterListLabels";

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


/** "Moat is paused on example.com." as one message, with the site dropped
 * in where the translation puts $HOST$ and still breakable at its dots.
 * The popup reloads the page itself, so nothing here asks for a reload. */
function renderPausedSentence(el: HTMLElement, hostname: string): void {
  const MARK = "\u0001";
  const sentence = getMessageOrFallback((key, subs) => browser.i18n.getMessage(key, subs), "popupPausedHere", `Moat is paused on ${MARK}.`, MARK);
  const [before = "", after = ""] = sentence.split(MARK);
  const host = document.createElement("span");
  host.className = "paused-host";
  setBreakableHostname(host, hostname);
  el.replaceChildren(before, host, after);
}

/** Private, for this site and this visit. */
function renderPrivate(status: StatusResponse): void {
  const row = document.getElementById("private-row")!;
  const toggle = document.getElementById("private-toggle") as HTMLInputElement;
  // Firefox for Android has no browsing history an add-on can clear.
  row.hidden = status.private === null || document.documentElement.classList.contains("moat-android");
  toggle.checked = status.private === true;
  const send = (on: boolean): Promise<boolean> => {
    const message: SetPrivateMessage = { type: "set-private", hostname: status.hostname, on };
    return browser.runtime.sendMessage(message) as Promise<boolean>;
  };
  toggle.addEventListener("change", async () => {
    const on = toggle.checked;
    toggle.disabled = true;
    // Asked before anything else: browsers only show the question straight
    // from the click. The worker is told now too, since the question can
    // close this window (privateVisits.ts finishes it then).
    const allowed = on ? browser.permissions.request({ permissions: [...PRIVATE_PERMISSIONS] }).catch(() => false) : true;
    const told = send(on).catch(() => false);
    const yes = await allowed;
    await told;
    toggle.checked = on && (await send(on && yes).catch(() => false)) && yes;
    toggle.disabled = false;
  });
}

/** Dark mode, the same on every site. */
function renderDarkMode(status: StatusResponse): void {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>("#dark-row button[data-dark]")];
  const show = (choice: string) => buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.dark === choice)));
  show(status.darkMode);
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const darkMode = button.dataset.dark as StatusResponse["darkMode"];
      show(darkMode);
      const message: SetSettingsPatchMessage = { type: "set-settings-patch", patch: { darkMode } };
      void browser.runtime.sendMessage(message).catch(() => {});
    });
  }
}

async function render(): Promise<void> {
  const status = await getStatus();

  // Filter lists the browser's shared DNR budget forced off (another rule-
  // heavy extension is usually the cause) -- the options page already shows
  // the full detail; this is the one-line heads-up, naming what's off, so
  // it's visible without opening Settings.
  // Only for ads, trackers and the dangerous-site lists. On Firefox some
  // lists never fit its 30,000-rule limit by design, and a security list the
  // daily lists still cover isn't counted here (background/filterGroups.ts),
  // so a notice on every page would be noise.
  const offNow = status.droppedFilterGroups.filter((group) => group === "ads" || group === "trackers" || LIST_LABELS[group]?.section === "security");
  if (offNow.length) {
    const names = offNow.map((group) => getMessageOrFallback((key) => browser.i18n.getMessage(key), LIST_LABELS[group]!.nameKey, LIST_LABELS[group]!.name));
    const list = names.join(", ");
    document.getElementById("budget-text")!.textContent = getMessageOrFallback(
      (key, subs) => browser.i18n.getMessage(key, subs),
      "popupBlockingOff",
      `Some blocking is off: ${list}.`,
      list
    );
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

  if (!status.hostname) {
    // A browser page (new tab, settings, an extension store): nothing to
    // count, pause, hide or report here.
    // Kai looks around, eyes open, and says where Moat works; nothing to press.
    siteCard.classList.add("is-internal");
    countToggle.hidden = false;
    document.getElementById("headline")!.textContent = getMessageOrFallback((key) => browser.i18n.getMessage(key), "idPopupOpenSite", "Open a website");
    hostnameEl.textContent = getMessageOrFallback((key) => browser.i18n.getMessage(key), "idPopupSitesOnly", "Moat works on sites, not browser pages");
    document.getElementById("site-action")!.hidden = true;
    // Nothing is protected on a browser page, so don't say "Protected".
    siteState.hidden = true;
    kai?.setMood("curious");
    return;
  }

  document.getElementById("pop-options")!.hidden = false;
  renderPrivate(status);
  renderDarkMode(status);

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
  // A fake sign-in blocked on this page (content/signInCheck.ts): that, and the one way past it.
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  const askPage = (type: string): Promise<unknown> => (tab?.id === undefined ? Promise.resolve() : browser.tabs.sendMessage(tab.id, { type }, { frameId: 0 }).catch(() => undefined));
  if ((await askPage("sign-in-block-status")) === true) {
    siteCard.classList.add("is-sign-in-blocked");
    countToggle.hidden = false;
    document.getElementById("headline")!.textContent = getMessageOrFallback((key) => browser.i18n.getMessage(key), "popupSignInBlocked", "Sign-in blocked");
    siteState.hidden = true;
    const allow = document.getElementById("site-action") as HTMLButtonElement;
    allow.classList.remove("solid"); // the quiet button: allowing is rarely right
    allow.textContent = getMessageOrFallback((key) => browser.i18n.getMessage(key), "popupAllowSignIn", "Allow here");
    allow.addEventListener("click", () => void askPage("allow-sign-in").then(() => window.close()));
    kai?.setMood("worried");
    return;
  }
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

  // "Pause on this site" pauses the whole site (www. and every other
  // subdomain, shared/pauseScope.ts) for an hour and reloads the page, so
  // the fix shows at once and Moat comes back by itself. The popup stays
  // open on how long the pause lasts: 1 hour, 1 day or Always.
  const pauseLength = document.getElementById("pause-length")!;
  const pauseLengthText = document.getElementById("pause-length-text")!;
  const lengthButtons = [...pauseLength.querySelectorAll<HTMLButtonElement>("button[data-length]")];
  const msg = (key: string, fallback: string, sub?: string) => getMessageOrFallback((k, s) => browser.i18n.getMessage(k, s), key, fallback, sub);
  // The site a new pause covers, and what the sentence names.
  let pausedSite = pauseSiteFor(status.hostname);
  function setPaused(paused: boolean): void {
    renderHeadline(status.blockedOnTab, status.breakdown, paused, !status.enabled);
    countToggle.hidden = false;
    pausedBanner.hidden = !paused;
    // The entry as saved: a pause made in Settings for www.example.com covers
    // only that address, and saying "example.com" would claim more.
    if (paused) renderPausedSentence(pausedText, pausedSite);
    // How long: only while Moat itself is on (off everywhere has no length).
    pauseLength.hidden = !paused || !status.enabled;
    // A paused site is left as it is, colours included.
    document.getElementById("dark-row")!.hidden = paused;
    siteState.classList.toggle("paused", paused);
    siteCard.classList.toggle("is-paused", paused);
    // Off on this site: a red cross on Kai's screen. Moat off everywhere: Kai sleeps.
    if (!status.enabled) kai?.setMood("asleep");
    else kai?.setOff?.(paused);
    // On the stand: Kai lands and sleeps, its little world goes still.
    standOff = paused;
    stand?.setOff(paused);
    siteAction.classList.add("solid"); // a filled pill, so it never fades into the window
    siteAction.textContent = paused
      ? msg("popupTurnBackOn", "Turn on")
      : msg("popupPauseSite", "Pause on this site");
    siteStateText.textContent = paused ? msg("popupPaused", "paused") : msg("popupProtected", "protected");
  }

  /** "Back on 4:20 PM." for a timed pause, or "Paused until you turn it on."
   * for one that lasts, with the length that's in effect marked. */
  function showPauseLength(until: number | undefined, length?: PauseLength): void {
    if (until === undefined) pauseLengthText.textContent = msg("popupPausedUntilOn", "Paused until you turn it on.");
    else {
      const when = pauseEndLabel(until, Date.now(), msg("pauseTomorrow", "tomorrow"));
      pauseLengthText.textContent = msg("popupBackOn", `Back on ${when}.`, when);
    }
    const current = length ?? (until === undefined ? "always" : undefined);
    for (const button of lengthButtons) button.setAttribute("aria-pressed", String(button.dataset.length === current));
  }

  setPaused(status.siteDisabled || !status.enabled);
  // Kai says hello: a small pounce when something was blocked here.
  if (status.enabled && !status.siteDisabled) {
    setTimeout(() => {
      if (status.blockedOnTab > 0) { kai?.do("catch"); setTimeout(() => kai?.lightAntenna(900), 380); }
      else kai?.react("hello");
    }, 450);
  }
  // Opened on a site that's already paused: say until when, and name what's
  // paused (a pause made in Settings may cover only one address).
  if (status.siteDisabled && status.enabled) {
    void getEffectiveSettings().then((settings) => {
      const entries = pauseEntriesFor(status.hostname, settings.disabledSites);
      // The widest entry, when a site and one of its addresses are both paused.
      const widest = [...entries].sort((a, b) => a.split(".").length - b.split(".").length)[0];
      if (widest) pausedSite = widest;
      if (!toggle.checked) setPaused(true);
      const end = pauseEndFor(status.hostname, settings) ?? undefined;
      showPauseLength(end, pauseLengthFor(end, Date.now()));
    });
  }

  async function sendSiteState(disabled: boolean, until?: number): Promise<void> {
    const message: ToggleSiteMessage = { type: "toggle-site", hostname: status.hostname, disabled, from: "popup", site: true, ...(until !== undefined ? { until } : {}) };
    await browser.runtime.sendMessage(message).catch(() => {});
  }
  for (const button of lengthButtons) {
    button.addEventListener("click", () => {
      const length = button.dataset.length as PauseLength;
      const until = pauseEnd(length, Date.now());
      showPauseLength(until, length);
      // The page already loaded without Moat: changing the length needs no reload.
      void sendSiteState(true, until);
    });
  }

  // One save in flight at a time, then only the latest choice: quick
  // repeated clicks settle at once instead of queueing a write per click.
  // Once the saves settle the page reloads, so it matches what the popup says.
  let sentDisabled = status.siteDisabled;
  let inFlight = false;
  async function syncSiteState(): Promise<void> {
    if (inFlight) return;
    inFlight = true;
    try {
      let changed = false;
      while (!toggle.checked !== sentDisabled) {
        const disabled = !toggle.checked;
        if (disabled) pausedSite = pauseSiteFor(status.hostname);
        await sendSiteState(disabled, disabled ? pauseEnd("hour", Date.now()) : undefined);
        sentDisabled = disabled;
        changed = true;
      }
      if (changed) await reloadTab().catch(() => {});
    } finally {
      inFlight = false;
    }
  }
  toggle.addEventListener("change", () => {
    const disabled = !toggle.checked;
    if (disabled) {
      pausedSite = pauseSiteFor(status.hostname);
      showPauseLength(pauseEnd("hour", Date.now()), "hour");
    }
    setPaused(disabled || !status.enabled);
    void syncSiteState();
  });

  // "Fix this site": each press relaxes one more thing here and reloads the
  // page; past the last step it pauses (shared/siteFixes.ts).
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


}

for (const id of ["open-options", "budget-open-options"]) {
  document.getElementById(id)?.addEventListener("click", (event) => {
    event.preventDefault();
    void browser.runtime.openOptionsPage();
  });
}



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
