// Moat's sign-in check: a page that names a brand in its title or address,
// on a site that brand doesn't own, that looks thrown together (free
// hosting, a cheap ending, or links that mostly go to another site), and
// that asks for a sign-in. Fake sign-in pages copy the brand's name; real
// ones live on the brand's own site. Research and measurements:
// docs/research/2026-12-18-zero-day-phishing.md. Used by
// content/signInCheck.ts, built with the brand list in it.
import { siteOf } from "./siteOf";

/** [name shown to people, words that name it, sites it owns, words that
 * contain a name word but aren't the brand]. From scripts/lib/lookalikes.mjs. */
export type Brand = [string, string[], string[], string[]?];

export interface PageFacts {
  host: string;
  title: string;
  /** Host names the page's links go to. */
  linkHosts: string[];
  hasPassword: boolean;
  /** The page asks for a wallet's recovery phrase. */
  asksSeed: boolean;
  /** The page has a box to type into (a search box doesn't count). */
  asksField: boolean;
  /** How many other pages of its own site the page links to. */
  ownPages: number;
}

// Free site builders and hosting that fake sign-in pages use most
// (FreePhish, arXiv 2212.02563; Moat's crawl of 2026-12-18).
export const FREE_HOST =
  /(^|\.)(pages\.dev|workers\.dev|github\.io|vercel\.app|netlify\.app|weebly\.com|weeblysite\.com|editmysite\.com|firebaseapp\.com|web\.app|webflow\.io|blogspot\.[a-z.]+|wixsite\.com|wixstudio\.io|r2\.dev|glitch\.me|godaddysites\.com|square\.site|herokuapp\.com|000webhostapp\.com|framer\.(app|website)|gitbook\.io|wordpress\.com|replit\.app|onrender\.com|azurewebsites\.net|amazonaws\.com|appspot\.com|jimdosite\.com|craftum\.io|ispot\.cc|canva\.site|notion\.site|surge\.sh|mybluehost\.me|webcindario\.com|mystrikingly\.com|yolasite\.com|site123\.me|carrd\.co|typedream\.app|tiiny\.site)$/;
// GitHub accounts of the companies themselves (checked 2026-12-26): their own guides and tools.
const OFFICIAL_GITHUB =
  /^(google|googlemaps|googlefonts|googlewebcomponents|microsoft|netflix|spotify|facebook|metamask|apple|paypal|aws|coinbase|trezor|ledgerhq|dropbox|linkedin|adobe)\.github\.io$/;
/** A page linking to this many others of its own site is a real site, not a one-page lure. */
const REAL_SITE_PAGES = 3;
const CHEAP_ENDING = /\.(top|xyz|shop|click|icu|cfd|sbs|cyou|buzz|rest|bond|lol|live|online|site|store|vip|life|info|cc|tk|pw|link|support|help)$/;
const SIGN_IN_TITLE = /webmail|e-?mail|document access|verification|verify|sign ?in|log ?in|account|wallet|secure|update|validate|restore|recover|unlock|suspend/i;

// Words that dress an address up as a sign-in or account page, when they
// sit next to a brand as whole words: paypal-account-restore-login.com.
// Phishing kits use ordinary .com and .net addresses like this as often as
// cheap endings, and no real company puts its sign-in on such a name.
const LURE_WORDS = new Set([
  "login", "signin", "logon", "verify", "verification", "secure", "security", "account", "accounts",
  "support", "helpdesk", "wallet", "update", "billing", "auth", "recover", "recovery", "restore",
  "unlock", "confirm", "validate", "suspended", "limited", "password", "reset",
]);

/** The address names the brand and a lure word, each as a whole word
 * between dots or hyphens (shared with update-live-lookalikes' idea of a
 * phishing word, but whole words only, so "accountant" or "authority"
 * don't count). */
export function brandAndLureInHost(host: string, brand: Brand): boolean {
  const words = host.toLowerCase().split(/[-.]/);
  return brand[1].some((w) => w.length >= 4 && words.includes(w)) && words.some((w) => LURE_WORDS.has(w));
}

/** Fakes write "KuC\u014din Lo\u210ain" so a check for the plain name misses it. */
const plainLetters = (text: string): string => text.normalize("NFKD").replace(/\p{M}/gu, "");

// Companies with one address for the whole world, so their name with another
// ending (roblox.com.pt) isn't them. Most brands have real ones: amazon.it.
// None of these has an honest one among the million most visited sites (2026-12-26).
const ONE_ADDRESS = new Set(["Roblox", "Steam", "Facebook", "Instagram"]);
const copiesAddress = (host: string, [name, words]: Brand): boolean => ONE_ADDRESS.has(name) && words.includes(siteOf(host).split(".")[0]!);

const owns = (sites: string[], host: string): boolean => sites.some((s) => host === s || host.endsWith(`.${s}`));

/** The brand a page claims but whose site it isn't on, or null. Only the
 * title and the address count: "Sign in with Google" buttons put brand names
 * on 14 of 29 real sign-in pages. */
export function claimedBrand(host: string, title: string, brands: readonly Brand[]): Brand | null {
  const t = plainLetters(title).toLowerCase();
  const h = host.toLowerCase().replace(/[-.]/g, " ");
  for (const brand of brands) {
    const [, words, sites, notIt = []] = brand;
    if (owns(sites, host)) continue;
    const named = words.some((w) => w.length >= 4 && [t, h].some((s) => s.includes(w) && !notIt.some((n) => s.includes(n))));
    if (named) return brand;
  }
  return null;
}

/** Most of the page's links go to one other site. */
export function linksGoElsewhere(host: string, linkHosts: string[]): boolean {
  const counts = new Map<string, number>();
  for (const h of linkHosts) counts.set(siteOf(h), (counts.get(siteOf(h)) ?? 0) + 1);
  const top = [...counts].sort((a, b) => b[1] - a[1])[0];
  return !!top && top[0] !== siteOf(host);
}

/** A page signInWarning already flagged is blocked, not just warned about,
 * when it sits on someone's free site and has a field for a secret. Both are
 * needed (measured 2026-12-26): of 229 honest free-hosted pages about a brand,
 * 78 draw the warning and 2 have such a field, both copies of Instagram. The
 * host's own pages (wordpress.com, www.weebly.com) aren't someone's free site. */
export function blocksSignIn(host: string, asksSecret: boolean): boolean {
  const parent = host.toLowerCase().replace(/^www\./, "").replace(/^[^.]+\./, "");
  return asksSecret && FREE_HOST.test(parent);
}

// Not in the brand list: "Meta" alone is an everyday word.
const META: Brand = ["Meta", [], ["facebook.com", "meta.com", "fb.com", "instagram.com", "whatsapp.com"]];

/** A copy of Meta's business help page, a scam aimed at page owners. Its whole
 * title is Meta's, and it sits on ordinary-looking .com names, so it's blocked
 * on any site that isn't Meta's (8 copies in the crawl of 2026-12). */
export function fakeMetaHelp(host: string, title: string): Brand | null {
  return /^\s*meta business help cent(er|re)\s*$/i.test(title) && !owns(META[2], host.toLowerCase()) ? META : null;
}

/** The brand to warn about, or null when the page passes. Most fakes open
 * with a lure ("Trezor Bridge", "Meta Business Help Centre") and ask for the
 * password a click later, so a page that asks for nothing yet still counts
 * when it names itself after the brand: in its address or its title's first
 * words. A brand further along the title ("Software Engineer @Microsoft")
 * needs the page to ask for a sign-in. */
export function signInWarning(page: PageFacts, brands: readonly Brand[]): Brand | null {
  const host = page.host.toLowerCase();
  const title = plainLetters(page.title);
  const brand = claimedBrand(host, title, brands);
  if (!brand) return null;
  const risky = FREE_HOST.test(host) || CHEAP_ENDING.test(host) || linksGoElsewhere(host, page.linkHosts) || brandAndLureInHost(host, brand) || copiesAddress(host, brand);
  if (!risky) return null;
  if (page.hasPassword || page.asksSeed) return brand;
  // Honest free pages about a brand are common (22 of 33 school and blog pages
  // drew a warning, 2026-12-26). One that asks for a secret never gets here.
  const free = FREE_HOST.test(host);
  if (free && (OFFICIAL_GITHUB.test(host) || page.ownPages >= REAL_SITE_PAGES)) return null;
  if (SIGN_IN_TITLE.test(title)) return brand;
  const lead = title.trim().split(/\s+/).slice(0, 2).join(" ");
  // The address alone counts on free hosting only with something to fill in.
  return claimedBrand(free && !page.asksField ? "" : host, lead, brands);
}
