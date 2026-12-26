// Builds the extension for one browser target. Each entry point is built as
// its own standalone Rollup graph (format: "iife") rather than as multiple
// inputs in one build -- Rollup can't emit IIFE output for a code-split
// build, and content scripts / the background worker must each be a single
// self-contained file with no shared chunk to import.
import { build } from "vite";
import { cpSync, mkdirSync, writeFileSync, existsSync, rmSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { basename, dirname, resolve } from "node:path";
import { createRequire } from "node:module";
import { buildManifest } from "./manifest.ts";
import { buildDocs } from "./docs/buildDocs.mjs";
import { buildTrackerDomains } from "./lib/trackerDomains.mjs";
import { buildAdHosts, buildSecurityHosts } from "./lib/securityHosts.mjs";
import { shippedRules } from "./lib/shipTransforms.mjs";
import { buildEarlyCosmetics } from "./lib/earlyCosmetics.mjs";
import { buildScriptletBundles } from "./lib/scriptletRules.mjs";
import { signInBrands } from "./lib/signInBrands.mjs";
import { passwordAccounts } from "./lib/passwordAccounts.mjs";
import { buildConsentPresence } from "./lib/consentPresence.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

// Pin the exact resolved path so every entry's independent Rollup graph
// bundles the *same* module instance -- without this, per-entry builds have
// been observed to resolve two differently-cased absolute paths for this
// CJS package on Windows and bundle it twice.
const polyfillPath = createRequire(import.meta.url).resolve("webextension-polyfill");

const target = process.argv[2];
const watch = process.argv.includes("--watch");

if (target !== "chrome" && target !== "firefox") {
  console.error('Usage: node scripts/build.mjs <chrome|firefox> [--watch]');
  process.exit(1);
}

const ENTRIES = [
  ["background", "src/background/index.ts"],
  ["main-world-guard", "src/content/mainWorldGuard.ts"],
  ["main-world-frame-guard", "src/content/mainWorldGuard.ts"],
  ["sign-in-check", "src/content/signInCheck.ts"],
  ["password-guard", "src/content/passwordGuard.ts"],
  ["paste-guard", "src/content/pasteGuard.ts"],
  ["admiral-guard", "src/content/admiralGuard.ts"],
  ["fingerprint-guard", "src/content/fingerprintGuard.ts"],
  ["bridge", "src/content/bridge.ts"],
  ["cosmetic-filter", "src/content/cosmeticFilter.ts"],
  ["youtube-ad-dimmer", "src/content/youtubeAdDimmer.ts"],
  ["youtube-ads", "src/content/youtubeAds.ts"],
  ["twitch-ads", "src/content/twitchAds.ts"],
  ["feed-ad-scanner", "src/content/feedAdScanner.ts"],
  ["search-slop-filter", "src/content/searchSlopFilterEntry.ts"],
  ["consent-rejector", "src/content/consentRejector.ts"],
  ["dark-mode", "src/content/darkMode.ts"],
  ["cookie-clobber", "src/content/cookieClobber.ts"],
  ["google-link-cleaner", "src/content/googleLinkCleaner.ts"],
  ["popup", "src/popup/popup.ts"],
  ["options", "src/options/options.ts"],
  ["logger", "src/logger/logger.ts"],
  ["blocked", "src/blocked/blocked.ts"],
  ["welcome", "src/welcome/welcome.ts"],
  ["theme-boot", "src/ui/themeBoot.ts"],
  ["docs", "src/docs/docs.ts"],
];

const outDir = resolve(root, "dist", target);
try {
  rmSync(outDir, { recursive: true, force: true });
} catch (err) {
  // force:true only suppresses ENOENT (path doesn't exist) -- a locked file
  // (an editor, a stray preview server, or the browser with the unpacked
  // extension loaded) throws EPERM/EBUSY here instead, which used to surface
  // as a raw Node stack trace with no indication of the actual cause.
  console.error(
    `\nCouldn't remove dist/${target} -- it looks like something else has it open ` +
      `(an editor, a running preview server, or the browser with the unpacked extension loaded).\n` +
      `Close whatever's holding it and retry.\n`
  );
  throw err;
}
mkdirSync(outDir, { recursive: true });

// Each entry is a fully independent Rollup graph with no shared state, so
// these run in parallel rather than one at a time -- logLevel: "warn" keeps
// interleaved output from different entries rare (only warnings, not the
// normal per-file build log) in the common case where nothing warns.
// cookie-clobber.js decides at document start, before it could fetch
// anything, so the company groups it needs are inlined (src/content/cookieClobber.ts).
const trackerCookieHostsFile = resolve(root, "rules", "dnr", "tracker-cookie-hosts.json");
const trackerOwners = existsSync(trackerCookieHostsFile) ? JSON.parse(readFileSync(trackerCookieHostsFile, "utf8")).entities : [];
// consent-rejector.js loads the full cookie-banner rules only when one of
// their platforms is on the page (scripts/lib/consentPresence.mjs).
const consentRulesFile = resolve(root, "rules", "dnr", "consent-rules.json");
const consentPresence = buildConsentPresence(existsSync(consentRulesFile) ? JSON.parse(readFileSync(consentRulesFile, "utf8")) : {});
// The frame guard runs everywhere and goes full on the listed pop-up sites
// itself: as match patterns, Chrome copied the 12,000 sites into every renderer.
const popupSitesFile = resolve(root, "rules", "dnr", "popup-sites.json");
const popupSites = existsSync(popupSitesFile) ? JSON.parse(readFileSync(popupSitesFile, "utf8")).map((h) => h.toLowerCase()).sort() : [];
const entryDefines = {
  // One source, two scripts: the frame copy guards only cross-site frames,
  // and every frame on a listed site.
  "main-world-guard": { __MOAT_FRAMES_ONLY__: "false", __MOAT_POPUP_SITES__: "[]" },
  "main-world-frame-guard": { __MOAT_FRAMES_ONLY__: "true", __MOAT_POPUP_SITES__: JSON.stringify(popupSites) },
  background: { __MOAT_ACCOUNTS__: JSON.stringify(passwordAccounts()) },
  "password-guard": { __MOAT_ACCOUNTS__: JSON.stringify(passwordAccounts()) },
  // Kai's picture goes inside the script: a file the page could load would tell it Moat is installed.
  "sign-in-check": {
    __MOAT_SIGN_IN_BRANDS__: JSON.stringify(signInBrands()),
    __MOAT_KAI_WORRIED__: JSON.stringify(readFileSync(resolve(root, "src", "ui", "characters", "kai-worried.webp"), "base64")),
  },
  "cookie-clobber": { __MOAT_TRACKER_OWNERS__: JSON.stringify(trackerOwners) },
  "consent-rejector": { __MOAT_CONSENT_PRESENCE__: JSON.stringify(consentPresence) },
  // The ad-network list src/content/adCollapse.ts collapses the leftover space of.
  "cosmetic-filter": { __MOAT_AD_NETWORKS__: readFileSync(resolve(root, "rules", "ad-networks.json"), "utf8") },
};

// Dark Reader's library swaps chrome.runtime.sendMessage for one that answers
// nobody, and every Moat script on a page shares that object. It gets its own.
const darkReaderOwnChrome = {
  name: "dark-reader-own-chrome",
  transform(code, id) {
    return /[\\/]darkreader[\\/]darkreader\.mjs$/.test(id) ? { code: `const chrome = { runtime: {}, dom: globalThis.chrome?.dom };\n${code}`, map: null } : null;
  },
};

await Promise.all(
  ENTRIES.map(([name, entry]) =>
    build({
      root,
      configFile: false,
      logLevel: "warn",
      define: entryDefines[name],
      plugins: name === "dark-mode" ? [darkReaderOwnChrome] : [],
      resolve: {
        alias: { "webextension-polyfill": polyfillPath },
      },
      build: {
        outDir,
        emptyOutDir: false,
        target: "es2022",
        // Unminified in --watch (dev) so stack traces/breakpoints stay
        // readable; minified for real builds -- content scripts run on every
        // page load at document_start, so shipping them unminified was pure
        // waste for anyone actually installing the extension.
        minify: watch ? false : "esbuild",
        watch: watch ? {} : undefined,
        rollupOptions: {
          input: { [name]: resolve(root, entry) },
          output: { format: "iife", entryFileNames: "[name].js" },
        },
      },
    })
  )
);

copyStaticAssets();
// The Chrome Web Store refuses a package with more than one manifest.json
// ("More than one manifest found in package"), even in a subfolder.
const extraManifests = readdirSync(outDir, { recursive: true })
  .map(String)
  .filter((f) => basename(f).toLowerCase() === "manifest.json" && f !== "manifest.json");
if (extraManifests.length) throw new Error(`Only the root manifest.json may be named that; the store rejects the package. Rename: ${extraManifests.join(", ")}`);
console.log(`Built ${target} -> dist/${target}`);

if (watch) {
  console.log("Watching for changes (static assets are copied once at startup)...");
}

function copyStaticAssets() {
  const rulesDir = resolve(root, "rules", "dnr");
  if (!existsSync(rulesDir)) {
    throw new Error('rules/dnr is missing. Run "npm run filters:update" first.');
  }
  const redirectResourcesDir = resolve(root, "rules", "redirect-resources");
  if (!existsSync(redirectResourcesDir)) {
    throw new Error('rules/redirect-resources is missing. Run "npm run filters:update" first.');
  }

  mkdirSync(resolve(outDir, "rules"), { recursive: true });
  mkdirSync(resolve(outDir, "icons"), { recursive: true });
  mkdirSync(resolve(outDir, "web-accessible-resources", "redirects"), { recursive: true });
  cpSync(redirectResourcesDir, resolve(outDir, "web-accessible-resources", "redirects"), { recursive: true });

  const cosmeticsManifest = JSON.parse(readFileSync(resolve(rulesDir, "cosmetics-manifest.json"), "utf8"));
  const bucketFiles = Array.from({ length: cosmeticsManifest.bucketCount }, (_, i) => `cosmetics-bucket-${i}.json`);
  const cosmeticsFiles = ["cosmetics-manifest.json", cosmeticsManifest.meta, ...bucketFiles];

  // The ruleset index (rules/dnr/manifest.json) is also a runtime asset: the
  // worker and the Filter Lists tab fetch it to know what rulesets exist and
  // how they're grouped. It ships as rules/rulesets.json, because the Chrome
  // Web Store refuses a package with more than one file named manifest.json.
  cpSync(resolve(rulesDir, "manifest.json"), resolve(outDir, "rules", "rulesets.json"));
  // Some rules change on the way into the package (scripts/lib/shipTransforms.mjs).
  for (const entry of JSON.parse(readFileSync(resolve(rulesDir, "manifest.json"), "utf8"))) {
    writeFileSync(resolve(outDir, "rules", entry.file), JSON.stringify(shippedRules(entry, JSON.parse(readFileSync(resolve(rulesDir, entry.file), "utf8")))));
  }
  for (const file of [
    "redirect-domains.json",
    "popup-sites.json",
    "rule-companies.json",
    "company-info.json",
    "consent-rules.json",
    "cname-cloak-destinations.json",
    "uncounted-rules.json",
    "ad-rules.json",
    "tracker-cookie-hosts.json",
    ...cosmeticsFiles,
  ]) {
    cpSync(resolve(rulesDir, file), resolve(outDir, "rules", file));
  }

  // Site-specific scriptlets (scripts/lib/scriptletRules.mjs): page bundles,
  // each site in one, registered on their sites by optionalContentScripts.ts.
  const scriptletFile = resolve(rulesDir, "scriptlet-rules.json");
  if (!existsSync(scriptletFile)) throw new Error('rules/dnr/scriptlet-rules.json is missing. Run "npm run filters:update" first.');
  const scriptletBundles = buildScriptletBundles(JSON.parse(readFileSync(scriptletFile, "utf8")));
  mkdirSync(resolve(outDir, "scriptlets"), { recursive: true });
  scriptletBundles.forEach((b, i) => b.code && writeFileSync(resolve(outDir, "scriptlets", `s${i}.js`), b.code));
  writeFileSync(resolve(outDir, "rules", "scriptlet-patterns.json"), JSON.stringify(scriptletBundles.map((b) => b.patterns)));

  // Generic hiding the browser applies by itself at document start
  // (scripts/lib/earlyCosmetics.mjs).
  const cosmeticsMeta = JSON.parse(readFileSync(resolve(rulesDir, cosmeticsManifest.meta), "utf8"));
  const early = buildEarlyCosmetics(cosmeticsMeta);
  writeFileSync(resolve(outDir, "early-cosmetics.css"), early.css);
  writeFileSync(resolve(outDir, "early-cosmetics-excepted.css"), early.exceptedCss);
  writeFileSync(resolve(outDir, "rules", "early-cosmetics-exclude.json"), JSON.stringify(early.excludeDomains));

  // Who a blocked request belonged to, by its domain (scripts/lib/trackerDomains.mjs).
  // Built from the vendored TrackerDB here so it never needs a filter update.
  const trackerDb = JSON.parse(readFileSync(resolve(root, "node_modules/@ghostery/trackerdb/dist/trackerdb.json"), "utf8"));
  writeFileSync(resolve(outDir, "rules", "tracker-domains.json"), JSON.stringify(buildTrackerDomains(trackerDb)));
  // Which danger list blocks which hosts, so the block page can name it
  // without Chrome's quota-limited match lookup (scripts/lib/securityHosts.mjs).
  const rulesetManifest = JSON.parse(readFileSync(resolve(rulesDir, "manifest.json"), "utf8"));
  const securityHosts = JSON.stringify(buildSecurityHosts(rulesetManifest, (file) => JSON.parse(readFileSync(resolve(rulesDir, file), "utf8"))));
  // Firefox's linter refuses a text file over 5MB.
  if (securityHosts.length > 4.5 * 1024 * 1024) throw new Error(`rules/security-hosts.json is ${securityHosts.length} bytes, over the 4.5MB ceiling`);
  writeFileSync(resolve(outDir, "rules", "security-hosts.json"), securityHosts);
  // The same for the ad and tracker lists, so a stopped page names its list
  // even when the match lookup comes back empty.
  const adHosts = JSON.stringify(buildAdHosts(rulesetManifest, (file) => JSON.parse(readFileSync(resolve(rulesDir, file), "utf8"))));
  if (adHosts.length > 4.5 * 1024 * 1024) throw new Error(`rules/ad-hosts.json is ${adHosts.length} bytes, over the 4.5MB ceiling`);
  writeFileSync(resolve(outDir, "rules", "ad-hosts.json"), adHosts);

  // Hand-curated, checked into the repo (not generated into rules/dnr), for
  // src/content/searchSlopFilter.ts's curated low-quality
  // search-result domain list.
  cpSync(resolve(root, "rules", "seo-spam-domains.json"), resolve(outDir, "rules", "seo-spam-domains.json"));

  cpSync(resolve(root, "rules", "popular-sites.bin"), resolve(outDir, "rules", "popular-sites.bin"));
  cpSync(resolve(root, "icons"), resolve(outDir, "icons"), { recursive: true });
  // src/_locales/ also holds localeParity.test.ts (a real vitest test, not a
  // locale file) -- a plain recursive copy was shipping it into every build,
  // Chrome Web Store/AMO submissions included.
  cpSync(resolve(root, "src/_locales"), resolve(outDir, "_locales"), {
    recursive: true,
    filter: (src) => !src.endsWith(".test.ts"),
  });
  cpSync(resolve(root, "src/ui/theme.css"), resolve(outDir, "theme.css"));
  cpSync(resolve(root, "src/ui/components.css"), resolve(outDir, "components.css"));
  cpSync(resolve(root, "src/ui/identity.css"), resolve(outDir, "identity.css"));
  cpSync(resolve(root, "src/ui/kai/kai.css"), resolve(outDir, "kai.css"));
  // Hanken Grotesk and Marcellus (OFL, licences travel with them): extension pages may not load web fonts.
  cpSync(resolve(root, "src/ui/fonts"), resolve(outDir, "fonts"), { recursive: true });
  cpSync(resolve(root, "src/popup/popup.html"), resolve(outDir, "popup.html"));
  cpSync(resolve(root, "src/options/options.html"), resolve(outDir, "options.html"));
  cpSync(resolve(root, "src/options/options.css"), resolve(outDir, "options.css"));
  cpSync(resolve(root, "src/logger/logger.html"), resolve(outDir, "logger.html"));
  cpSync(resolve(root, "src/blocked/blocked.html"), resolve(outDir, "blocked.html"));
  cpSync(resolve(root, "src/welcome/welcome.html"), resolve(outDir, "welcome.html"));
  // Kai and the cookies, for the settings pages (small copies of the site's art).
  cpSync(resolve(root, "src/ui/characters"), resolve(outDir, "characters"), { recursive: true });
  cpSync(resolve(root, "src/managed_schema.json"), resolve(outDir, "managed_schema.json"));

  // GPL-3.0 and every bundled third party's own license terms (AdGuard/uBlock
  // Origin GPL-3.0, Ghostery TrackerDB CC-BY-NC-SA-4.0, Consent-O-Matic/
  // NextDNS MIT) need to travel with the distributed package itself, not
  // live only in the source repository -- see NOTICE.md's own header.
  cpSync(resolve(root, "LICENSE"), resolve(outDir, "LICENSE"));
  cpSync(resolve(root, "NOTICE.md"), resolve(outDir, "NOTICE.md"));
  // The licenses as a readable page, shipped with the package. Privacy and
  // What's New live on the website (scripts/site-build.mjs builds them).
  cpSync(resolve(root, "src/docs/doc.css"), resolve(outDir, "doc.css"));
  buildDocs(root, outDir, { pages: ["licenses"], extension: true });

  writeFileSync(resolve(outDir, "manifest.json"), JSON.stringify(buildManifest(target), null, 2));
}
