// The password guard: blocks a page when the password of an important account
// (scripts/lib/passwordAccounts.mjs) is typed on a site that account doesn't
// own. The idea and the 37-bit mark are Google's Password Alert
// (github.com/google/password-alert, SECURITY.md); Moat uses a slow scramble
// and covers more accounts. Everything stays in this browser.
//
// Kept: per account, a few 37-bit marks of its password. Too short to turn
// back into the exact password: many passwords share each mark. Also a mark of
// each lesser-known site a password was used on, to know it a day later.
import browser, { type Runtime } from "webextension-polyfill";
import { isPopularSite, plainHost } from "../shared/popularSites";
import { siteOf } from "../shared/siteOf";

type Account = [name: string, sites: string[]];
declare const __MOAT_ACCOUNTS__: Account[];

interface Saved {
  salt: string;
  accounts: Record<string, string[]>;
  sites: Record<string, number>;
}

const KEY = "passwordGuard";
/** Sites allowed from the popup (content/signInCheck.ts). */
const ALLOWED_KEY = "signInAllowed";
export const MIN_LENGTH = 8;
const DAY = 24 * 3600e3;
const MAX_MARKS = 3;
const MAX_SITES = 500;
/** Checks a tab gets a minute, so a page can't use Moat to guess a password. */
const MAX_CHECKS = 100;
/** Filled in by a script: a password manager, or the page itself guessing. A manager needs one. */
const MAX_FILLS = 3;
const FILLS_FROM = 10 * 60_000;
// Anyone can publish a page here, so being on the company's site proves nothing.
const PUBLISHED_PAGES = new Set(["sites.google.com", "docs.google.com", "script.google.com", "forms.office.com", "forms.microsoft.com"]);
// Work accounts: companies use the same password on their own sites.
const WORK_SIGN_IN = "microsoftonline.com";
const PRIVATE_HOST = /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[(::1|f[cde]))|\.(local|lan|internal|home\.arpa|test|localhost)$/;

const under = (host: string, site: string): boolean => host === site || host.endsWith(`.${site}`);
const accountOf = (host: string): Account | undefined => (PUBLISHED_PAGES.has(host) ? undefined : __MOAT_ACCOUNTS__.find(([, sites]) => sites.some((s) => under(host, s))));

/** Where the box really is. A blank or srcdoc frame has no address: its maker's counts. */
function pageOf(sender: Runtime.MessageSender): URL | null {
  for (const address of [sender.url, (sender as { origin?: string }).origin, sender.tab?.url]) {
    try {
      const url = new URL(address ?? "");
      if (url.protocol === "https:" || url.protocol === "http:") return url;
    } catch {
      // not an address: try the next
    }
  }
  return null;
}

async function load(): Promise<Saved> {
  const saved = (await browser.storage.local.get(KEY))[KEY] as Saved | undefined;
  return saved ?? { salt: btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))), accounts: {}, sites: {} };
}

// One write at a time: two would each keep only their own change.
let writing: Promise<unknown> = Promise.resolve();
function change(edit: (saved: Saved) => void | Promise<void>): Promise<void> {
  const next = writing.then(async () => {
    const saved = await load();
    await edit(saved);
    await browser.storage.local.set({ [KEY]: saved });
  });
  writing = next.catch(() => {});
  return next;
}

/** 37 bits of a slow, salted scramble. Slow, so a list of common passwords is slow to try. */
async function markOf(text: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(text), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: Uint8Array.from(atob(salt), (c) => c.charCodeAt(0)), iterations: 100_000 }, key, 40);
  const bytes = new Uint8Array(bits);
  bytes[0]! &= 0b11111;
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The last site's mark: typing asks for the same one at every key. */
let lastSite = { of: "", mark: "" };
async function siteMark(host: string, salt: string): Promise<string> {
  const of = `${salt} ${plainHost(siteOf(host))}`;
  if (lastSite.of !== of) lastSite = { of, mark: await markOf(plainHost(siteOf(host)), salt) };
  return lastSite.mark;
}

let popular: Promise<DataView> | null = null;
function popularSites(): Promise<DataView> {
  popular ??= fetch(browser.runtime.getURL("rules/popular-sites.bin")).then(async (r) => new DataView(await r.arrayBuffer()));
  popular.catch(() => (popular = null));
  return popular;
}

type Counts = Map<number, { from: number; count: number }>;
const checks: Counts = new Map();
const fills: Counts = new Map();
function tooMany(tabId: number, counts: Counts, max: number, span: number): boolean {
  const now = Date.now();
  let tab = counts.get(tabId);
  if (!tab || now - tab.from > span) {
    for (const [id, old] of counts) if (now - old.from > span) counts.delete(id);
    counts.set(tabId, (tab = { from: now, count: 0 }));
  }
  return ++tab.count > max;
}

/** Marks waiting for the account to accept the password. Memory only. */
const waiting = new Map<number, { account: string; marks: string[]; at: number }>();

/** A password box changed (`used` false) or its form was sent (`used` true).
 * `filled`: a script put it there, not a key press. True when the page is now blocked. */
export async function passwordTyped(typed: string[], used: boolean, sender: Runtime.MessageSender, filled = false): Promise<boolean> {
  const page = pageOf(sender);
  const tabId = sender.tab?.id;
  const passwords = [...new Set(typed)].filter((p) => p.length >= MIN_LENGTH).slice(0, 3);
  if (!page || tabId === undefined || !passwords.length) return false;
  const host = page.hostname;
  const remembers = used && sender.tab?.incognito !== true;

  const account = accountOf(host);
  if (account) {
    if (remembers && page.protocol === "https:" && !under(host, WORK_SIGN_IN)) {
      let salt = "";
      await change((saved) => void (salt = saved.salt)); // the first one makes the salt
      waiting.set(tabId, { account: account[0], marks: await Promise.all(passwords.map((p) => markOf(p, salt))), at: Date.now() });
    }
    return false;
  }
  if (!host.includes(".") || PRIVATE_HOST.test(host)) return false;
  // If the list can't be read, no site counts as popular: safer than going quiet.
  if (!PUBLISHED_PAGES.has(host) && (await popularSites().then((list) => isPopularSite(host, list)).catch(() => false))) return false;

  const saved = await load();
  if (!used && !Object.keys(saved.accounts).length) return false;
  const site = await siteMark(host, saved.salt);
  const known = Date.now() - (saved.sites[site] ?? Infinity) > DAY;
  if (!known && (await isAccountPassword(passwords, saved, sender, host, tabId, filled))) return true;
  if (remembers && !saved.sites[site]) {
    await change(async (now) => {
      // The salt may be new since `saved` was read.
      now.sites[await siteMark(host, now.salt)] ??= Date.now();
      const oldest = Object.keys(now.sites).sort((a, b) => now.sites[b]! - now.sites[a]!).slice(MAX_SITES);
      for (const old of oldest) delete now.sites[old];
    });
  }
  return false;
}

async function isAccountPassword(passwords: string[], saved: Saved, sender: Runtime.MessageSender, host: string, tabId: number, filled: boolean): Promise<boolean> {
  const allowed = (await browser.storage.local.get(ALLOWED_KEY))[ALLOWED_KEY];
  const top = URL.canParse(sender.tab?.url ?? "") ? new URL(sender.tab!.url!).hostname : host;
  if (Array.isArray(allowed) && (allowed.includes(top) || allowed.includes(host))) return false;
  if (filled ? tooMany(tabId, fills, MAX_FILLS, FILLS_FROM) : tooMany(tabId, checks, MAX_CHECKS, 60_000)) return false;
  for (const password of passwords) {
    const mark = await markOf(password, saved.salt);
    const name = Object.keys(saved.accounts).find((a) => saved.accounts[a]!.includes(mark));
    const site = __MOAT_ACCOUNTS__.find((a) => a[0] === name)?.[1][0];
    if (!name || !site) continue;
    // The card belongs over the whole page, so the top frame shows it (content/signInCheck.ts).
    await browser.tabs.sendMessage(tabId, { type: "password-block", name, site }, { frameId: 0 }).catch(() => {});
    return true;
  }
  return false;
}

/** The account's next page has no password box: the password was right, keep its mark. */
export async function passwordAccepted(sender: Runtime.MessageSender): Promise<void> {
  const tabId = sender.tab?.id;
  const page = pageOf(sender);
  const learned = tabId === undefined ? undefined : waiting.get(tabId);
  if (!learned || !page || accountOf(page.hostname)?.[0] !== learned.account) return;
  waiting.delete(tabId!);
  if (Date.now() - learned.at > 10 * 60_000) return;
  await change((saved) => {
    saved.accounts[learned.account] = [...new Set([...learned.marks, ...(saved.accounts[learned.account] ?? [])])].slice(0, MAX_MARKS);
  });
}

/** "Warn me about scam sites" is off: forget every mark. */
export const forgetPasswords = (): Promise<void> => browser.storage.local.remove(KEY);
