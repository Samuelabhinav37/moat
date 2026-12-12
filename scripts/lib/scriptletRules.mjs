// Site-specific scriptlet rules from uBlock Origin's and AdGuard's lists
// (GPL-3.0): small functions that run in a page to switch off an ad setup or
// an anti-adblock check that blocking requests can't reach. Moat runs them
// only on the sites a rule names (src/content/scriptletRunner, built by
// scripts/build.mjs), the way uBO Lite does.
import { scriptlets } from "@adguard/scriptlets";
import { convertUboToAdg } from "@adguard/scriptlets/converters";
import { WILDCARD_TLDS, popupSiteSources } from "./popupSites.mjs";

/** The pop-up lists plus uBO's quick fixes and unbreak exceptions. */
export function scriptletSources(year = new Date().getUTCFullYear()) {
  return [
    ...popupSiteSources(year),
    "https://ublockorigin.github.io/uAssets/filters/quick-fixes.txt",
    "https://ublockorigin.github.io/uAssets/filters/unbreak.txt",
  ];
}

/** How many page bundles there are room for, one per scriptlet (src/background/optionalContentScripts.ts registers one each). */
export const SCRIPTLET_BUCKETS = 64;

// Left out: window.open (the pop-up guard does that), logging and debugging
// helpers, and "trusted" scriptlets that rewrite responses and page HTML,
// which break the most when a site changes. trusted-replace-argument stays:
// it only edits one call's argument, and AdGuard uses it to stop Ad Shield's
// fallback loader (~600 sites: allrecipes, simplyrecipes, theverge...), which
// otherwise rebuilds the page and costs ~0.15 s of main thread per load.
const SKIP = /^(trusted(?!ReplaceArgument$)|log|debug|preventWindowOpen|noWindowOpen|windowOpenDefuser)/i;

const HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;

// uBO names the converter leaves unmapped but AdGuard has the same scriptlet for.
const UBO_ALIASES = { "ubo-nobab": "prevent-bab", "ubo-nobab.js": "prevent-bab" };

// Sites with Moat's own handling for the same data (src/content/youtubeAds.ts):
// two scripts redefining one player property can break playback.
const OWN = /(^|\.)(youtube\.com|youtube-nocookie\.com|youtube\.\*)$/;
const UBO = /^([^!#\s][^#]*?|)#(@?)#\+js\((.*)\)\s*$/;
const ADG = /^([^!\s][^#]*?|)#(@?)%#\/\/scriptlet\((.*)\)\s*$/;

/** The quoted arguments of an AdGuard scriptlet call, unescaped. */
export function adgArgs(text) {
  const out = [];
  for (const m of text.matchAll(/'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"/g)) {
    out.push(m[1] !== undefined ? m[1].replace(/\\'/g, "'") : m[2].replace(/\\"/g, '"'));
  }
  return out;
}

/** The function behind a scriptlet name or alias, or null. */
function scriptletFunction(name) {
  try {
    const fn = scriptlets.getScriptletFunction(name);
    return typeof fn === "function" && fn.name ? fn : null;
  } catch {
    return null;
  }
}

function domains(part) {
  const include = [];
  const exclude = [];
  for (const raw of part.split(",")) {
    let d = raw.trim().toLowerCase();
    const not = d.startsWith("~");
    if (not) d = d.slice(1);
    // `name.*` stays one key: the page matches it by its own ending
    const hosts = (d.endsWith(".*") && HOST.test(`${d.slice(0, -2)}.com`)) || HOST.test(d) ? [d] : [];
    (not ? exclude : include).push(...hosts.filter((h) => not || !OWN.test(h)));
  }
  return { include, exclude };
}

/** One rule line as AdGuard syntax: [domains, exception, name, args], or null. */
function parseLine(line) {
  let text = line.trim();
  if (UBO.test(text)) {
    if (/^[^#]*#@#\+js\(\s*\)$/.test(text)) return [text.split("#@#")[0], true, "", []];
    try {
      text = convertUboToAdg(text)[0] ?? "";
    } catch {
      return null;
    }
  }
  const m = text.match(ADG);
  if (!m || m[1].includes("[$")) return null;
  const [name, ...args] = adgArgs(m[3]);
  return name ? [m[1], m[2] === "@", name, args] : null;
}

/** From the lists' text: the scriptlets used, the rules by host
 * (`[scriptlet index, args, excluded subdomains?]`), and hosts where a
 * `#@#+js()` turns all scriptlets off. Rules for every site and path-limited
 * rules are left out. */
export function parseScriptletRules(texts) {
  const names = [];
  const index = new Map();
  const byHost = new Map();
  const exceptions = [];
  const off = new Set();
  for (const text of texts) {
    for (const line of text.split(/\r?\n/)) {
      if (!line.includes("+js(") && !line.includes("%#//scriptlet(")) continue;
      const parsed = parseLine(line);
      if (!parsed) continue;
      const [part, isException, name, args] = parsed;
      const { include, exclude } = domains(part);
      if (isException && !name) {
        for (const h of include) off.add(h);
        continue;
      }
      const fn = scriptletFunction(UBO_ALIASES[name] ?? name);
      if (!fn || SKIP.test(fn.name)) continue;
      const key = `${fn.name}\u0000${JSON.stringify(args)}`;
      if (isException) {
        exceptions.push([key, include]);
        continue;
      }
      if (!include.length) continue;
      if (!index.has(fn.name)) {
        index.set(fn.name, names.length);
        // a name the library resolves, for scriptletSource
        names.push(UBO_ALIASES[name] ?? name);
      }
      for (const host of include) {
        const rules = byHost.get(host) ?? new Map();
        rules.set(key, [index.get(fn.name), args, ...(exclude.length ? [exclude] : [])]);
        byHost.set(host, rules);
      }
    }
  }
  for (const [key, hosts] of exceptions) {
    for (const [host, rules] of byHost) if (!hosts.length || hosts.includes(host)) rules.delete(key);
  }
  // `#@#+js()` on a site: nothing runs there or under it
  for (const host of byHost.keys()) if ([...off].some((o) => host === o || host.endsWith(`.${o}`))) byHost.delete(host);
  const rules = {};
  for (const host of [...byHost.keys()].sort()) {
    const list = [...byHost.get(host).values()];
    if (list.length) rules[host] = list;
  }
  return { names, rules, off: [...off].sort() };
}

/** A scriptlet's source, by a name from `names`, for the page bundle. */
export function scriptletSource(name) {
  const fn = scriptletFunction(name);
  if (!fn) throw new Error(`Unknown scriptlet ${name}`);
  return String(fn);
}

/** Match patterns for a rule key; `name.*` becomes the common endings
 * (a Chrome match pattern can't wildcard a TLD). */
export function keyPatterns(key) {
  const hosts = key.endsWith(".*") ? WILDCARD_TLDS.map((t) => `${key.slice(0, -2)}.${t}`) : [key];
  return hosts.map((h) => `*://*.${h}/*`);
}

/* The part of each page bundle that picks the rules for this page. Runs in
   the page, so it uses nothing from this module: it's copied in as text. */
function pageRunner(rules, fn, name) {
  let host = location.hostname;
  // about:blank and srcdoc frames take their creator's site
  if (!host) {
    try {
      host = new URL(location.ancestorOrigins[0]).hostname;
    } catch (_) {
      return;
    }
  }
  const labels = host.toLowerCase().split(".");
  for (let i = 0; i < labels.length - 1; i++) {
    for (const key of [labels.slice(i).join("."), `${labels[i]}.*`]) {
      for (const [args, except] of rules[key] || []) {
        if (except && except.some((e) => host === e || host.endsWith(`.${e}`))) continue;
        try {
          fn({ name, args, engine: "extension", version: "", verbose: false, domainName: host }, args);
        } catch (_) {
          // one broken rule must not stop the others
        }
      }
    }
  }
}

/** The page bundles, one per scriptlet (slot i runs names[i]), the way uBO
 * Lite splits them: a page loads only the scriptlets its site uses. Each is
 * its code (or null when unused) and the match patterns to register it for. */
export function buildScriptletBundles({ names, rules }, count = SCRIPTLET_BUCKETS) {
  if (names.length > count) throw new Error(`${names.length} scriptlets but ${count} slots: raise SCRIPTLET_BUCKETS here and in optionalContentScripts.ts`);
  const slots = Array.from({ length: count }, () => ({ rules: {}, patterns: new Set() }));
  for (const [key, list] of Object.entries(rules)) {
    for (const [g, args, except] of list) {
      (slots[g].rules[key] ??= []).push(except ? [args, except] : [args]);
      for (const p of keyPatterns(key)) slots[g].patterns.add(p);
    }
  }
  return slots.map((b, i) => {
    if (!b.patterns.size) return { code: null, patterns: [] };
    const code =
      `// Moat scriptlet ${names[i]}: generated by scripts/build.mjs from uBlock Origin and AdGuard lists (GPL-3.0), scriptlet code from @adguard/scriptlets (GPL-3.0).\n` +
      `(() => {\n(${pageRunner})(JSON.parse(${JSON.stringify(JSON.stringify(b.rules))}), ${scriptletSource(names[i])}, ${JSON.stringify(names[i])});\n})();\n`;
    return { code, patterns: [...b.patterns].sort() };
  });
}
