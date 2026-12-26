// Dark mode for websites, registered by background/optionalContentScripts.ts
// only while it's On or Auto. The colours come from Dark Reader's library
// (MIT); this decides when to use it: never on a page that is already dark
// (darkening GitHub again took four times the work), never beside the Dark
// Reader extension, and only once the tab is looked at.
// shortcut: the page itself only, not frames inside it, until someone misses it.
import browser from "webextension-polyfill";
import { disable, enable, setFetchMethod } from "darkreader";
import { wantsDark } from "../shared/darkHours";
import { onSettingsChanged } from "../shared/settingsChanged";
import type { DarkFetchMessage, DarkFetchResponse, Settings } from "../types";
import { DARK_FIXES } from "./darkFixes";
import { pageIsDark, pageIsDarkUnderneath } from "./pageIsDark";
import { getEffectiveSettingsHere, isDisabled } from "./siteDisabled";

const WAITING_CSS =
  "html,body,body :not(iframe){background-color:#181a1b!important;border-color:#776e62!important;color:#e8e6e3!important;transition:none!important}";

let mode: Settings["darkMode"] = "off";
let wanted = false;
let painted = false;
let run = 0;
let waiting: HTMLStyleElement | null = null;

/** Another site's stylesheet or picture, which only the worker may read. */
async function read(url: string): Promise<Response> {
  if (new URL(url, location.href).origin === location.origin) return fetch(url);
  // A stylesheet Moat blocked has no sheet, and stays blocked.
  const loaded = [...document.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet" i]')].some((link) => link.href === url && link.sheet !== null);
  const message: DarkFetchMessage = { type: "dark-fetch", url, loaded };
  const file = (await browser.runtime.sendMessage(message)) as DarkFetchResponse | null;
  if (!file) throw new Error("not readable");
  return new Response(Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0)), { headers: { "content-type": file.type } });
}

/** Dark from the first paint, instead of a white flash. */
function holdDark(): void {
  if (waiting || document.readyState !== "loading") return;
  waiting = document.createElement("style");
  waiting.textContent = WAITING_CSS;
  document.documentElement.append(waiting);
}

function release(): void {
  waiting?.remove();
  waiting = null;
}

async function stylesReady(): Promise<void> {
  const end = Date.now() + 4000;
  while (Date.now() < end && document.readyState !== "complete") {
    const sheets = [...document.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet" i]')].filter((l) => !l.disabled && matchMedia(l.media || "all").matches);
    if (document.body && (sheets.length > 0 || document.readyState !== "loading") && sheets.every((l) => l.sheet)) return;
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
}

async function refresh(): Promise<void> {
  if (document.visibilityState === "hidden") return;
  const mine = ++run;
  const settings = await getEffectiveSettingsHere();
  const paused = await isDisabled(settings);
  if (mine !== run) return;
  mode = paused ? "off" : settings.darkMode;
  wanted = wantsDark(mode);
  if (!wanted) {
    release();
    if (painted) disable();
    painted = false;
    return;
  }
  if (painted) return;
  holdDark();
  await stylesReady();
  if (mine !== run) return;
  const leave = document.querySelector('meta[name="darkreader"], meta[name="darkreader-lock"]') !== null || pageIsDark(waiting);
  if (!leave) {
    enable({}, DARK_FIXES);
    painted = true;
  }
  release();
}

// Turning it on also starts this in open tabs, which may already have it.
const page = globalThis as { __moatDarkMode?: true };
if (!page.__moatDarkMode && document.documentElement instanceof HTMLElement) {
  page.__moatDarkMode = true;
  setFetchMethod(read as typeof fetch);
  const again = () => void refresh().catch(release);
  onSettingsChanged(again);
  document.addEventListener("visibilitychange", again);
  // A page judged while loading may have turned out the other way: Netflix
  // sometimes draws its dark part after its white body.
  addEventListener("load", () => {
    if (painted && pageIsDarkUnderneath()) {
      disable();
      painted = false;
    } else again();
  });
  setInterval(() => {
    if (wantsDark(mode) !== wanted) again();
  }, 60_000);
  again();
}
