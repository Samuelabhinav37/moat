// Moat's page for a whole site one of its lists stopped. See
// background/blockedPage.ts for how a tab gets here.
import browser from "webextension-polyfill";
import { applyStaticI18n } from "../shared/i18n";
import { destinationIn, parseBlockedPageQuery, type BlockKind } from "../shared/blockedPage";
import type { OpenBlockedPageMessage } from "../types";
import { LIVE_LOOKALIKES_KEY } from "../shared/liveLookalikes";

// A stopped page is a bad moment for the check-in question.

const msg = (key: string, fallback: string, subs?: string | string[]): string => browser.i18n.getMessage(key, subs) || fallback;
applyStaticI18n(document, (key, subs) => browser.i18n.getMessage(key, subs));

function render(): void {
  const params = parseBlockedPageQuery(location.search);
  const kind: BlockKind = params?.kind ?? "ads";
  let host: string;
  try {
    host = params ? new URL(params.url).hostname : "";
  } catch {
    host = "";
  }
  document.body.dataset.kind = kind;

  const titles: Record<BlockKind, string> = {
    danger: msg("blockedTitleDanger", "This site may be dangerous"),
    ads: msg("blockedTitleAdsOnly", "This page only shows ads"),
    custom: msg("blockedTitleCustom", "You blocked this site"),
    policy: msg("blockedTitlePolicy", "Your organization blocked this site"),
    unknown: msg("blockedTitleAds", "Moat stopped this page"),
    lookalike: msg("blockedTitleLookalike", "This site may be pretending to be another"),
  };
  // An email or social click-link that was blocked as a tracker usually
  // carries the real address. Going there skips only the tracking hop, and
  // the destination still goes through Moat's lists.
  const destination = params && kind === "ads" ? destinationIn(params.url) : null;
  const title = destination ? msg("blockedTitleTrackingLink", "This link tracks you") : titles[kind];
  document.getElementById("title")!.textContent = title;
  document.title = host ? `${title}: ${host}` : title;
  // "Open anyway": plain for ads and your own blocks, a quiet line for a
  // stop Moat couldn't trace to a list, and not at all for a known dangerous
  // site or an organization's block (proceedRules.ts refuses those too).
  // A tracking link has Continue instead: it skips the tracker, Open anyway wouldn't.
  document.getElementById("open-anyway")!.hidden = !params || !!destination || (kind !== "ads" && kind !== "custom" && kind !== "lookalike");
  document.getElementById("danger-proceed")!.hidden = !params || kind !== "unknown";
  document.getElementById("more")!.hidden = !params || kind !== "unknown";

  const goTo = document.getElementById("go-to") as HTMLButtonElement;
  goTo.hidden = !destination;
  if (destination) {
    goTo.textContent = msg("blockedContinue", "Continue");
    goTo.addEventListener("click", () => location.assign(destination));
    document.getElementById("go-back")!.classList.remove("primary");
  }
  if (kind === "lookalike" && host) void nameBrand(host);
}

/** Puts the brand a lookalike site imitates in the title, once it's read. */
async function nameBrand(host: string): Promise<void> {
  const stored = ((await browser.storage.local.get(LIVE_LOOKALIKES_KEY))[LIVE_LOOKALIKES_KEY] ?? {}) as Record<string, { brand?: unknown }>;
  for (let name = host; name.includes("."); name = name.slice(name.indexOf(".") + 1)) {
    const brand = stored[name]?.brand;
    if (typeof brand !== "string") continue;
    const title = msg("blockedTitleLookalikeBrand", `This site may be pretending to be ${brand}`, brand);
    document.getElementById("title")!.textContent = title;
    document.title = `${title}: ${host}`;
    return;
  }
}

/** Asks the worker to let this tab's blocked site through for one visit.
 * It loads the site itself; this page only hears back if it couldn't. */
async function openAnyway(): Promise<void> {
  const message: OpenBlockedPageMessage = { type: "open-blocked-page" };
  const opened = await browser.runtime.sendMessage(message).catch(() => false);
  if (opened !== true) {
    document.getElementById("more")!.hidden = false;
    document.getElementById("open-failed")!.hidden = false;
  }
}
document.getElementById("open-anyway")!.addEventListener("click", () => void openAnyway());
document.getElementById("open-dangerous")!.addEventListener("click", () => void openAnyway());

// The tab's history is [the page before, Chrome's error page for the
// blocked address, this page]. Going back one step would land on the error
// entry, which loads the blocked address again and comes straight back
// here, so "Go back" skips it. A tab that started on the blocked address
// has nothing to go back to, so the button closes the tab instead.
const canGoBack = history.length > 2;
const goBack = document.getElementById("go-back") as HTMLButtonElement;
if (!canGoBack) goBack.textContent = msg("blockedCloseTab", "Close tab");
goBack.addEventListener("click", () => {
  if (canGoBack) {
    history.go(-2);
    return;
  }
  void browser.tabs.getCurrent().then((tab) => (tab?.id !== undefined ? browser.tabs.remove(tab.id) : window.close()));
});

render();
