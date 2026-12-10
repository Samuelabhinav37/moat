import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { PRESETS } from "../src/shared/filterPresets.ts";
import { SITE } from "../src/shared/siteUrls.ts";
import { CHALLENGE_FRAME_MATCHES } from "../src/shared/challengeFrames.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rulesManifestPath = join(__dirname, "..", "rules", "dnr", "manifest.json");
const packageJsonPath = join(__dirname, "..", "package.json");

// Read from package.json rather than hand-copying the version here -- this
// drifted out of sync with package.json for a full release cycle before
// (stayed "0.9.0" through all of 0.9.1) because nothing enforced the two
// staying equal.
const { version: packageVersion } = JSON.parse(readFileSync(packageJsonPath, "utf8")) as { version: string };

interface RulesetEntry {
  id: string;
  group: string;
  name: string;
  enabled: boolean;
  file: string;
}

// Rulesets on at install are the fresh-install preset's (Balanced, "standard").
// Enabling all ~314k rules and trimming them at startup made Chrome index
// everything on install: the worker took 3.1 s to start against uBlock Origin
// Lite's 1.1 s (docs/research/test-audit-2026-09.md, finding 4.5). Other
// levels' groups are switched on at startup by background/filterGroups.ts,
// which reapplies after every update (its "already applied" record lives in
// storage.session, which Chrome clears on update). Groups no preset lists,
// like the privacy headers, stay on.
export function enabledAtInstall(group: string): boolean {
  return PRESETS.standard.filterGroups[group] ?? true;
}

function loadRuleResources() {
  const entries = JSON.parse(readFileSync(rulesManifestPath, "utf8")) as RulesetEntry[];
  return entries.map((entry) => ({
    id: entry.id,
    enabled: entry.enabled && enabledAtInstall(entry.group),
    path: `rules/${entry.file}`,
  }));
}

const icons = {
  16: "icons/icon16.png",
  32: "icons/icon32.png",
  48: "icons/icon48.png",
  128: "icons/icon128.png",
};

function baseManifest() {
  return {
    manifest_version: 3,
    default_locale: "en",
    name: "__MSG_extName__",
    short_name: "__MSG_extName__",
    description: "__MSG_extDescription__",
    homepage_url: SITE,
    version: packageVersion,
    icons,
    action: {
      default_popup: "popup.html",
      default_icon: icons,
      default_title: "Moat",
    },
    options_ui: {
      page: "options.html",
      open_in_tab: true,
    },
    commands: {
      "toggle-protection": {
        suggested_key: { default: "Ctrl+Shift+M", mac: "Command+Shift+M" },
        description: "Toggle Moat protection on/off",
      },
    },
    permissions: [
      "storage",
      // No "tabs": tab URLs, titles and pending URLs come with the
      // <all_urls> host permission below for every page Moat works on.
      "webNavigation",
      "declarativeNetRequest",
      "declarativeNetRequestFeedback",
      "alarms",
      "scripting",
      // Backs the popup's manual "Clear site data" action (src/popup/
      // freshStart.ts) -- a one-shot browsingData.remove() scoped to the
      // active tab's own site, never called automatically.
      "browsingData",
    ],
    host_permissions: ["<all_urls>"],
    // Asked for only when a switch that changes a browser setting is turned
    // on (options.ts setSettings), so installing shows one warning, not three.
    optional_permissions: ["privacy"],
    storage: {
      managed_schema: "managed_schema.json",
    },
    declarative_net_request: {
      rule_resources: loadRuleResources(),
    },
    // $redirect rules in the bundled filter lists point at these no-op
    // resources (nooptext.js, 1x1-transparent.gif, etc., vendored from
    // @adguard/scriptlets by scripts/update-filters.mjs) via a matching
    // extensionPath -- without this, Chrome/Firefox refuse to serve them to
    // the page and those rules fail closed.
    web_accessible_resources: [
      {
        resources: ["web-accessible-resources/redirects/*"],
        matches: ["<all_urls>"],
      },
      {
        // Only reachable at all when an org's Athena-pushed policy names a
        // blocked domain (see athenaPolicyRules.ts) -- declarativeNetRequest
        // redirects require their extensionPath target to be listed here
        // even for a main_frame navigation, or Chrome blocks the redirect
        // outright.
        resources: ["warning.html"],
        matches: ["<all_urls>"],
      },
      {
        // consentRejector.ts and adCollapse.ts fetch these from an
        // isolated-world content script, which Chrome treats as request
        // activity attributed to the page's own origin (not the
        // extension's) for this purpose -- same as any other
        // chrome-extension:// resource a page tries to load, it 404s as
        // "not listed in web_accessible_resources" without this, silently
        // breaking consent auto-reject / ad-box collapse on every page.
        // The cosmetics-*.json dataset is NOT here: the service worker
        // (background/cosmeticIndex.ts) fetches it via runtime.getURL from
        // its own context, which needs no web_accessible_resources entry --
        // and keeping it out removes a directly-probeable
        // chrome-extension://<id>/rules/cosmetics-meta.json fingerprint.
        resources: ["rules/consent-rules.json", "rules/ad-networks.json", "rules/seo-spam-domains.json"],
        matches: ["<all_urls>"],
      },
    ],
    content_scripts: [
      {
        matches: ["<all_urls>"],
        // main-world-guard.js is registered at runtime instead, so paused
        // sites never get it (background/optionalContentScripts.ts).
        js: ["fingerprint-guard.js"],
        // Not in bot-check frames (shared/challengeFrames.ts).
        exclude_matches: CHALLENGE_FRAME_MATCHES,
        run_at: "document_start",
        all_frames: true,
        // Also about:blank, srcdoc and blob: frames a page makes itself.
        // Without these, a page opened pop-ups through a blank iframe's
        // window.open and read the real canvas through its
        // HTMLCanvasElement, around both guards.
        match_about_blank: true,
        match_origin_as_fallback: true,
        world: "MAIN" as const,
      },
      {
        matches: ["<all_urls>"],
        js: ["bridge.js"],
        exclude_matches: CHALLENGE_FRAME_MATCHES,
        run_at: "document_start",
        all_frames: true,
        match_about_blank: true,
        match_origin_as_fallback: true,
      },
      {
        // Top frame only: cosmetic rules target the containers a blocked
        // ad leaves behind in the page that hosts it, not the (usually
        // blocked-before-it-loads) ad iframe's own cross-origin content.
        matches: ["<all_urls>"],
        js: ["cosmetic-filter.js"],
        run_at: "document_start",
      },
      {
        // Scoped to YouTube only -- see content/youtubeAdDimmer.ts. No-ops
        // immediately unless "Gray out unblockable video ads" is on.
        matches: ["*://www.youtube.com/*", "*://m.youtube.com/*"],
        js: ["youtube-ad-dimmer.js"],
        run_at: "document_idle",
      },
      {
        // Scoped to Gmail and Google Docs -- see content/googleLinkCleaner.ts.
        // Links in messages and documents go straight to where they lead,
        // not through Google's redirect. Follows "Tracking in links".
        matches: ["https://mail.google.com/*", "https://docs.google.com/*"],
        js: ["google-link-cleaner.js"],
        run_at: "document_idle",
      },
      {
        // Scoped to the feeds that show sponsored posts -- see
        // content/feedAdScanner.ts. "Hide sponsored posts" is on by default
        // since 0.11.350.
        matches: [
          "*://www.instagram.com/*",
          "*://www.linkedin.com/*",
          "*://www.youtube.com/*",
          "*://m.youtube.com/*",
          "*://www.facebook.com/*",
          "*://x.com/*",
          "*://twitter.com/*",
          "*://www.reddit.com/*",
        ],
        js: ["feed-ad-scanner.js"],
        run_at: "document_idle",
      },
      {
        // Scoped to Google/Bing/DuckDuckGo search-results pages only -- see
        // content/searchSlopFilter.ts. No-ops immediately unless "Hide
        // low-quality search results" is on (off by default).
        matches: [
          "*://www.google.com/search*",
          "*://www.bing.com/search*",
          "*://duckduckgo.com/*",
        ],
        js: ["search-slop-filter.js"],
        run_at: "document_idle",
      },
      // element-picker.js, consent-rejector.js and leaked-password-check.js
      // are NOT registered here. The picker is injected on demand by
      // popup.ts (scripting.executeScript) since it's a one-shot manual
      // action with no setting; the other two are registered at runtime by
      // background/optionalContentScripts.ts only while their (off-by-
      // default) setting is on, so their ~13-18 KB bundles aren't parsed on
      // every page load for a user who never enables them.
    ],
  };
}

export function buildManifest(target: "chrome" | "firefox") {
  const manifest = baseManifest();

  if (target === "chrome") {
    return {
      ...manifest,
      // 137 is the first Chrome with Ed25519 in WebCrypto. Below it the live
      // channel's signature couldn't be checked (background/liveSignature.ts).
      minimum_chrome_version: "137",
      // Non-blocking only -- MV3 disallows "webRequestBlocking" for regular
      // extensions on Chrome (Firefox continues to allow it below). Lets
      // background/cnameUncloakChrome.ts *observe* candidate requests for
      // CNAME uncloaking's DoH lookup; it can't cancel one synchronously
      // the way Firefox's blocking listener can, only add a dynamic
      // declarativeNetRequest rule for next time -- see that file's own
      // comment for the full trade-off.
      // contentSettings powers background/permissionGuard.ts (camera/mic/
      // location ambush blocking). Chrome-only in this manifest: Firefox's
      // contentSettings API doesn't cover camera/microphone/location at all
      // (only the original small Chrome-parity surface -- cookies/images/
      // javascript/popups/etc.), and its own manifest linter rejects the
      // permission key outright if it's listed there regardless.
      // favicon: site icons beside the hostnames in Settings, read from
      // Chrome's own local favicon cache (src/options/siteIcon.ts). No
      // install warning (checked with management.getPermissionWarningsByManifest)
      // and no network request. Firefox has no equivalent; it shows letters.
      permissions: [...manifest.permissions, "webRequest", "favicon"],
      optional_permissions: [...manifest.optional_permissions, "contentSettings"],
      background: {
        service_worker: "background.js",
      },
      // A static, ID-keyed web-accessible-resource path is directly
      // probeable by any page (fetch("chrome-extension://<id>/...")) as a
      // fraud/bot-detection signal -- documented and used for exactly this
      // ("certain extensions can be indicative of specific user behaviours
      // or potential fraud"). use_dynamic_url rotates the path per browser
      // session instead, the same mitigation uBlock Origin Lite ships for
      // its own DNR-redirect resources. Chrome/MV3-only: Firefox already
      // randomizes the per-install extension UUID by design, so it needs no
      // equivalent and this key is left out of its manifest entirely.
      web_accessible_resources: manifest.web_accessible_resources.map((entry) => ({
        ...entry,
        use_dynamic_url: true,
      })),
    };
  }

  return {
    ...manifest,
    // dns/webRequest/webRequestBlocking are Firefox-only additions, for
    // background/cnameUncloak.ts's real CNAME uncloaking -- Chrome has no
    // DNS-resolution API for extensions at all, and MV3 there disallows
    // blocking webRequest listeners entirely (Firefox continues supporting
    // both; see the README's CNAME section).
    permissions: [...manifest.permissions, "dns", "webRequest", "webRequestBlocking"],
    background: {
      scripts: ["background.js"],
    },
    browser_specific_settings: {
      gecko: {
        id: "{9c2a9e7e-9d1a-4b7e-9a3a-7a2f6e6f5d3b}",
        strict_min_version: "140.0",
        // We don't collect anything -- all state stays in browser.storage.local.
        data_collection_permissions: {
          required: ["none"],
        },
      },
      // Firefox for Android runs the same WebExtension + MV3 DNR engine as
      // desktop; extensions are only offered there when this key is present.
      // Floor is 142.0, not the desktop 140.0: Firefox for Android only
      // learned `browser_specific_settings.gecko.data_collection_permissions`
      // (which this manifest sets) in 142. The popup and options pages carry
      // a viewport meta and lay out fluid for the narrow screen /
      // no-toolbar-anchor panel; content scripts and DNR need no change.
      gecko_android: {
        strict_min_version: "142.0",
      },
    },
  };
}
