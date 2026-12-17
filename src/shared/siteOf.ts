// The site an address belongs to: "docs.google.com" -> "google.com". Moat
// carries no public-suffix list: this runs in every page and frame (the
// pop-up firewall's frame check, the cookie guard), and the list would add
// about 100 KB to each. So it is a heuristic: the last two labels, or three
// when the second-to-last is a common second-level label under a country
// code (bbc.co.uk, example.com.au), or one more than a shared host where
// each subdomain is someone else's site (alice.github.io). siteOf.test.ts
// checks it against the real list. Still wrong for rarer suffixes
// (example.ltd.uk, a.b.kawasaki.jp).
// Used by Settings' Sites page and by the pop-up firewall's frame check.

const SECOND_LEVEL = new Set(["co", "com", "org", "net", "gov", "ac", "edu", "ne", "or", "go", "gob", "nic", "mil"]);

/** Public suffixes (the private section of the list) where anyone can get a
 * subdomain. Without them, two strangers' sites on github.io count as one
 * site: a frame from one passes as first-party on the other, and a pop-up
 * from one to the other isn't a different site. */
export const SHARED_HOST_SUFFIXES = new Set([
  "github.io", "gitlab.io", "bitbucket.io", "blogspot.com", "vercel.app", "netlify.app", "pages.dev", "workers.dev",
  "r2.dev", "deno.dev", "fly.dev", "herokuapp.com", "web.app", "firebaseapp.com", "appspot.com", "azurewebsites.net",
  "azureedge.net", "cloudfront.net", "s3.amazonaws.com", "onrender.com", "up.railway.app", "replit.app", "repl.co",
  "ngrok-free.app", "trycloudflare.com", "translate.goog", "myshopify.com", "webflow.io", "framer.website",
  "wixsite.com", "wixstudio.com", "carrd.co", "notion.site", "gitbook.io", "readthedocs.io", "pantheonsite.io",
  "streamlit.app", "hf.space", "pythonanywhere.com", "ddns.net", "duckdns.org", "no-ip.org", "hopto.org", "dyndns.org",
]);

/** Common country-code suffixes, each checked against the list in
 * siteOf.test.ts. Kept separate from SECOND_LEVEL, which is broader (go.ly
 * is a link shortener's site, not a suffix) and fine for naming a site but
 * not for refusing a block. */
const COUNTRY_SUFFIXES = new Set([
  "co.uk", "org.uk", "ac.uk", "gov.uk", "me.uk", "com.au", "net.au", "org.au", "gov.au", "edu.au", "com.br", "net.br",
  "org.br", "gov.br", "co.jp", "ne.jp", "or.jp", "ac.jp", "co.in", "net.in", "org.in", "gov.in", "co.nz", "org.nz",
  "com.cn", "net.cn", "org.cn", "gov.cn", "com.mx", "org.mx", "gob.mx", "co.za", "org.za", "gov.za", "com.tr",
  "org.tr", "gov.tr", "com.ar", "gob.ar", "co.kr", "or.kr", "go.kr", "com.sg", "com.my", "com.ph", "com.pk", "com.ng",
  "com.eg", "com.sa", "com.vn", "com.tw", "com.hk", "co.id", "co.il", "co.th", "com.co", "com.pe", "com.ua", "co.ke",
  "com.pl", "co.at", "or.at",
]);

/** True for a host that is itself a public suffix Moat knows for sure
 * (co.uk, github.io): a rule on it would block every site under it. Only
 * listed suffixes, so it never refuses a real site. */
export function isKnownPublicSuffix(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return SHARED_HOST_SUFFIXES.has(host) || COUNTRY_SUFFIXES.has(host);
}

/** For tests: every suffix isKnownPublicSuffix() accepts. */
export const KNOWN_PUBLIC_SUFFIXES: readonly string[] = [...SHARED_HOST_SUFFIXES, ...COUNTRY_SUFFIXES];

export function siteOf(hostname: string): string {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (/^[\d.]+$/.test(host) || host.includes(":")) return host;
  const labels = host.split(".");
  if (labels.length <= 2) return host;
  for (const size of [3, 2]) {
    if (labels.length > size && SHARED_HOST_SUFFIXES.has(labels.slice(-size).join("."))) return labels.slice(-size - 1).join(".");
  }
  const tld = labels[labels.length - 1]!;
  const second = labels[labels.length - 2]!;
  const take = tld.length === 2 && SECOND_LEVEL.has(second) ? 3 : 2;
  return labels.slice(-take).join(".");
}
