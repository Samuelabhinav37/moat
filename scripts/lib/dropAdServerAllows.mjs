// AdGuard's lists carry allow rules that let real ad servers load on named
// sites, so those sites don't show "turn off your ad blocker" walls (bench
// 2026-12-10: Google's ad script loaded on The Sun this way). Moat blocks
// strictly: these allows are dropped. Allows for anything else stay, they
// unbreak real site features.

/** Ad and ad-tracking servers no allow rule may open. */
export const AD_SERVERS = [
  "doubleclick.net", "googlesyndication.com", "googleadservices.com", "googletagservices.com",
  "amazon-adsystem.com", "adnxs.com", "criteo.com", "criteo.net", "taboola.com", "outbrain.com",
  "rubiconproject.com", "pubmatic.com", "openx.net", "casalemedia.com", "adsrvr.org", "moatads.com",
  "adsafeprotected.com", "doubleverify.com", "adform.net", "smartadserver.com", "media.net", "teads.tv",
  "33across.com", "sharethrough.com", "yieldmo.com", "indexww.com", "lijit.com", "sovrn.com",
];

const isAdServer = (host) => AD_SERVERS.some((d) => host === d || host.endsWith(`.${d}`));

/** The host a rule's urlFilter names ("||host^...", "://host^..."), or null. */
export function filterHost(urlFilter) {
  const m = /^(?:\|\||[a-z]*:\/\/)([a-z0-9.-]+)/i.exec(urlFilter ?? "");
  return m ? m[1].toLowerCase() : null;
}

// Google's two ad loaders, which sites check for before showing a wall:
// such an allow becomes a redirect to Moat's empty stand-in, so the check
// passes and still no ad loads (The Sun, bench 2026-12-10).
const STAND_INS = [
  [/adsbygoogle\.js/, "googlesyndication-adsbygoogle.js"],
  [/\/gpt\.js|pubads_impl/, "googletagservices-gpt.js"],
];

/** Splits rules into kept and dropped: an `allow` rule is dropped when what
 * it opens is an ad server; one that opened Google's ad loader is kept as a
 * redirect to the stand-in instead. allowAllRequests rules are kept. */
export function dropAdServerAllows(rules) {
  const kept = [];
  const dropped = [];
  for (const rule of rules) {
    const c = rule.condition ?? {};
    const hosts = [filterHost(c.urlFilter), ...(c.requestDomains ?? [])].filter(Boolean);
    if (!(rule.action?.type === "allow" && hosts.length > 0 && hosts.every(isAdServer))) {
      kept.push(rule);
      continue;
    }
    const standIn = STAND_INS.find(([pattern]) => pattern.test(c.urlFilter ?? ""))?.[1];
    if (standIn) kept.push({ ...rule, action: { type: "redirect", redirect: { extensionPath: `/web-accessible-resources/redirects/${standIn}` } } });
    else dropped.push(rule);
  }
  return { kept, dropped };
}
