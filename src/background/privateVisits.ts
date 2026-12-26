// "Private" for one visit to a site, like an incognito window for that site
// with Moat still on. The person switches it on in the popup; about 30
// seconds after the site's last tab closes (time to undo a mistaken close,
// the same wait Brave uses), Moat deletes what the site stored and the pages
// visited since the switch, then forgets the site was ever private. Nothing
// keeps a list of private sites: that list would itself be a trace.
import browser from "webextension-polyfill";
import { isPageHostname } from "../shared/siteHostname";
import { siteOf } from "../shared/siteOf";
import { hostnameOf } from "../shared/trackerDomains";
import { forgetPopupCloses } from "./popupCloses";
import { forgetSiteStats } from "./usageStats";

export const PRIVATE_ALARM = "moat-private-wipe";
export const WIPE_AFTER_MS = 30_000;
/** Asked for the first time someone switches Private on. */
export const PRIVATE_PERMISSIONS = ["browsingData", "history"] as const;
const KEY = "privateVisits";
/** The site someone switched on while the browser was still asking for
 * permission: its question can close the popup before it gets an answer. */
const ASKING_KEY = "privateAsking";
const ASKING_FOR_MS = 120_000;

interface Visit {
  /** When Private was switched on. Older history isn't touched. */
  since: number;
  /** Every address of the site seen, e.g. "https://www.example.com". */
  origins: string[];
  /** Pages already open at the switch: visited before `since`. */
  urls: string[];
  /** When the last tab closed; absent while one is open. */
  closedAt?: number;
}
type Visits = Record<string, Visit>;

let cached: Promise<Visits> | undefined;
let queue: Promise<unknown> = Promise.resolve();

function load(): Promise<Visits> {
  return (cached ??= browser.storage.local.get(KEY).then((all) => (all[KEY] as Visits | undefined) ?? {}));
}

/** One change at a time, so two closing tabs can't overwrite each other. */
function change<T>(run: (visits: Visits) => Promise<T>): Promise<T> {
  const result = queue.then(async () => {
    const visits = await load();
    const before = JSON.stringify(visits);
    try {
      return await run(visits);
    } finally {
      if (Object.keys(visits).length === 0) {
        if (before !== "{}") await browser.storage.local.remove(KEY);
      } else if (JSON.stringify(visits) !== before) await browser.storage.local.set({ [KEY]: visits });
    }
  });
  queue = result.catch(() => {});
  return result;
}

function webUrl(raw: string | undefined): URL | null {
  if (!raw || !URL.canParse(raw)) return null;
  const url = new URL(raw);
  return url.protocol === "https:" || url.protocol === "http:" ? url : null;
}

/** Open pages in normal windows. An incognito tab already keeps nothing. */
async function openPages(): Promise<URL[]> {
  const tabs = await browser.tabs.query({});
  return tabs.filter((tab) => !tab.incognito).flatMap((tab) => [webUrl(tab.url), webUrl(tab.pendingUrl)]).filter((url): url is URL => url !== null);
}

export async function isPrivate(hostname: string): Promise<boolean> {
  return Object.hasOwn(await load(), siteOf(hostname));
}

/** Switches Private on or off for the site hostname belongs to. Off deletes
 * nothing. False when the browser hasn't given permission. */
export async function setPrivate(hostname: string, on: boolean): Promise<boolean> {
  if (!isPageHostname(hostname)) return false;
  if (on && !(await browser.permissions.contains({ permissions: [...PRIVATE_PERMISSIONS] }))) {
    await browser.storage.session.set({ [ASKING_KEY]: { hostname, at: Date.now() } });
    return false;
  }
  await browser.storage.session.remove(ASKING_KEY);
  const site = siteOf(hostname);
  await change(async (visits) => {
    if (!on) delete visits[site];
    else if (!visits[site]) {
      const pages = (await openPages()).filter((url) => siteOf(url.hostname) === site);
      visits[site] = { since: Date.now(), origins: [...new Set(pages.map((url) => url.origin))], urls: [...new Set(pages.map((url) => url.href))] };
    }
  });
  if (on) await checkPrivateVisits();
  return true;
}

/** The browser said yes to a permission: finish the switch that asked. */
export async function permissionGranted(now = Date.now()): Promise<void> {
  const asking = (await browser.storage.session.get(ASKING_KEY))[ASKING_KEY] as { hostname: string; at: number } | undefined;
  if (asking && now - asking.at < ASKING_FOR_MS) await setPrivate(asking.hostname, true);
}

/** A page or frame of a private site loaded: its address has data to delete. */
export async function notePrivatePage(rawUrl: string): Promise<void> {
  const visits = await load();
  const url = webUrl(rawUrl);
  const site = url && siteOf(url.hostname);
  if (!url || !site || !visits[site] || visits[site].origins.includes(url.origin)) return;
  await change(async (now) => {
    if (now[site] && !now[site].origins.includes(url.origin)) now[site].origins.push(url.origin);
  });
}

async function wipe(site: string, visit: Visit): Promise<void> {
  // Firefox takes hostnames, Chrome takes origins. The wrong key is ignored,
  // which would clear every site, so an empty list must never be sent.
  const hosts = [...new Set([site, `www.${site}`, ...visit.origins.map((origin) => new URL(origin).hostname)])];
  if ("getBrowserInfo" in browser.runtime) {
    await browser.browsingData.remove({ hostnames: hosts }, { cookies: true, indexedDB: true, localStorage: true, serviceWorkers: true });
  } else {
    const origins = [...new Set([...visit.origins, ...hosts.map((host) => `https://${host}`)])];
    // Chrome-only fields the Firefox-based types don't know.
    await browser.browsingData.remove(
      { origins } as never,
      { cookies: true, cache: true, cacheStorage: true, fileSystems: true, indexedDB: true, localStorage: true, serviceWorkers: true } as never
    );
  }
  const seen = await browser.history.search({ text: "", startTime: visit.since, maxResults: 100_000 });
  const pages = seen.map((item) => item.url).filter((url): url is string => !!url && siteOf(hostnameOf(url)) === site);
  await Promise.all([...new Set([...visit.urls, ...pages])].map((url) => browser.history.deleteUrl({ url })));
  // Moat's own counts and lists name sites too.
  await Promise.all([forgetSiteStats(site), forgetPopupCloses(site)]);
}

/** After a tab closed or moved on, when the alarm fires, and at startup (the
 * browser may have been closed before the wait was over). */
export async function checkPrivateVisits(now = Date.now()): Promise<void> {
  if (Object.keys(await load()).length === 0) return;
  await change(async (visits) => {
    const open = new Set((await openPages()).map((url) => siteOf(url.hostname)));
    let next = Infinity;
    for (const [site, visit] of Object.entries(visits)) {
      if (open.has(site)) {
        delete visit.closedAt;
        continue;
      }
      visit.closedAt ??= now;
      const due = visit.closedAt + WIPE_AFTER_MS;
      if (due > now) next = Math.min(next, due);
      else {
        try {
          await wipe(site, visit);
          delete visits[site];
        } catch {
          // Permission taken away, or the browser refused: kept, and tried
          // again at the next tab close or start rather than forgotten.
        }
      }
    }
    if (next === Infinity) await browser.alarms.clear(PRIVATE_ALARM);
    else await browser.alarms.create(PRIVATE_ALARM, { when: next });
  });
}

export function initPrivateVisits(): void {
  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === PRIVATE_ALARM) void checkPrivateVisits().catch(() => {});
  });
  browser.permissions.onAdded.addListener(() => void permissionGranted().catch(() => {}));
  browser.tabs.onRemoved.addListener(() => void checkPrivateVisits().catch(() => {}));
  browser.webNavigation.onCommitted.addListener((details) => {
    void notePrivatePage(details.url)
      .then(() => (details.frameId === 0 ? checkPrivateVisits() : undefined))
      .catch(() => {});
  });
  void checkPrivateVisits().catch(() => {});
}
