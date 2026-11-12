// Sites the page pop-up guard runs on (src/content/mainWorldGuard.ts):
// the ones uBlock Origin or AdGuard name in a "stop window.open on this
// site" scriptlet rule. Everywhere else the guard runs only in cross-site
// frames (field review 2026-11: a guard on every page was what bot checks
// detected).

/** uBlock Origin's filter lists that carry nowoif rules (GPL-3.0). The
 * yearly files run from 2020 to the current year. */
export function popupSiteSources(year = new Date().getUTCFullYear()) {
  const ubo = ["https://ublockorigin.github.io/uAssets/filters/filters.txt"];
  for (let y = 2020; y <= year; y++) ubo.push(`https://ublockorigin.github.io/uAssets/filters/filters-${y}.txt`);
  // AdGuard Base and Popups, as plain text (GPL-3.0), from their GitHub
  // registry: Node's fetch fails partway through filters.adtidy.org's Base file.
  const adguard = ["filter_2_Base", "filter_19_Annoyances_Popups"].map(
    (name) => `https://raw.githubusercontent.com/AdguardTeam/FiltersRegistry/master/filters/${name}/filter.txt`
  );
  return [...ubo, ...adguard];
}

const RULE = [
  /^([^!#\s][^#]*?)##\+js\((?:nowoif|no-window-open-if|window\.open-defuser)\b/,
  /^([^!#\s][^#]*?)#%#\/\/scriptlet\(["'](?:prevent-window-open|ubo-nowoif|ubo-no-window-open-if|ubo-window\.open-defuser)["',)]/,
];

// shortcut: a Chrome match pattern can't wildcard a TLD, so `name.*` is
// expanded to the endings these sites use most; read the real endings off
// the lists if the guard misses a mirror.
export const WILDCARD_TLDS = [
  "com", "net", "org", "to", "io", "cc", "tv", "me", "co", "ws", "se", "is", "so", "sx", "la",
  "site", "online", "xyz", "top", "pro", "club", "live", "info", "biz", "cx", "nl", "ru", "fun",
];

const HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;

/** Plain domains from the text of the lists above, sorted. Exceptions
 * (`#@#`), negated domains (`~site`) and path-limited rules are left out. */
export function parsePopupSites(texts) {
  const sites = new Set();
  for (const text of texts) {
    for (const line of text.split(/\r?\n/)) {
      const match = RULE.map((re) => line.match(re)).find(Boolean);
      if (!match || match[1].includes("[$")) continue;
      for (const raw of match[1].split(",")) {
        const domain = raw.trim().toLowerCase();
        if (domain.endsWith(".*")) {
          const name = domain.slice(0, -2);
          if (HOST.test(`${name}.com`)) for (const tld of WILDCARD_TLDS) sites.add(`${name}.${tld}`);
        } else if (HOST.test(domain)) {
          sites.add(domain);
        }
      }
    }
  }
  return [...sites].sort();
}
