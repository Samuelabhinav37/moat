# Store listing copy

Canonical text for the Chrome Web Store and Firefox Add-ons listings. Keep the
**first sentence the privacy position**, not the feature list — the privacy
story is the category's strongest and is the reason to choose Moat over the
incumbents. Update this file in the same PR as any change to what Moat
collects or transmits, and keep it in sync with `PRIVACY.md` and
`site/index.html`.

---

## Images

Screenshots, promo tile and marquee live in `store-assets/` (see its README for which file
goes in which slot and how to rebuild them).

## Short description (CWS "summary")

The Chrome Web Store takes the summary from the manifest's description (`extDescription` in
`src/_locales/*/messages.json`), so it can't be edited in the dashboard. The new summary
(89 of 132 characters) goes live when the locale strings change in a release:

> Blocks ads, trackers and scam sites. No account, and nothing you do leaves your browser

## Full description

Moat blocks ads, trackers and pop-ups, so the web is quieter and pages load faster. It works as soon as you add it, and there is nothing to set up.

Pages load without ads, including on YouTube and Twitch, and sponsored posts disappear from your feeds. Companies hide trackers in pages to follow you from site to site. Moat blocks them and answers cookie banners for you. Pop-up tabs and sneaky redirects stay shut, and if you are about to open a known scam or dangerous site, Moat stops you first and tells you why.

If a site ever looks wrong, open Moat and press Pause on this site. That site reloads as normal, every other site stays protected, and Moat comes back on there after an hour.

Moat starts on Balanced, which suits most people. In Settings you can pick Light, which breaks the fewest sites, or Strict, which also blocks fingerprinting and hidden trackers and hides your IP address from video calls. Scam warnings stay on at every level.

Moat has no account and doesn't collect what you do online. No advertiser can pay to get through. Its lists update every day, and the code is open for anyone to read.

To get help or report a problem, visit https://samuelabhinav.com/moat/support/
Source code: https://github.com/Samuelabhinav37/moat
Privacy policy: https://samuelabhinav.com/moat/privacy/

---

## AMO notes-to-reviewer (paste into the AMO submission form)

- No minified/bundled third-party code is shipped un-sourced; the repo builds
  the exact artifact with `npm ci && npm run build` (Node 24). Tag `vX.Y.Z`
  matches `package.json`.
- Remote data only, never remote code: `src/background/liveUpdates.ts` fetches
  JSON (block/allow domain lists + CSS selector strings) from GitHub Pages,
  verifies an Ed25519 signature on the manifest and a SHA-256 per payload, and
  passes selectors through `isSafeCosmeticSelector`. No script injection
  from the network.
- `eval`: Moat's own code doesn't use `eval` or `Function()`. web-ext lint
  flags DANGEROUS_EVAL in three scriptlet bundles: these are built from the
  `@adguard/scriptlets` npm package at build time (never downloaded at run
  time), and the flagged code is AdGuard's own scriptlets that watch or
  stop a page's `eval` (`noeval`, `prevent-eval-if`, `log-eval` and similar).
- COINMINER_USAGE_DETECTED in a rules file: the file is a block list, so it
  names coin-miner domains in order to block them.
- `webRequest` (Firefox, blocking) is used for "Catch hidden trackers";
  `webRequest` listeners that only observe also count refused requests for
  the popup and read each frame's CSP header on every page.

---

## Chrome Web Store dashboard fields (Privacy practices tab)

**Privacy policy URL**

> https://samuelabhinav.com/moat/privacy/

(The policy itself on Moat's website, built from PRIVACY.md by `npm run site:build` and published by publish-site.yml. Not the GitHub file view: GitHub answers the store's link checker with an error, so the store calls it "not reachable".)

**Single purpose description**

> Moat blocks ads, trackers, and hijacked popups/redirects, and hides the
> cosmetic leftovers (empty ad boxes, cookie banners) that blocking can't
> reach. Its scam and phishing warnings, the Light/Balanced/Strict levels and
> every other switch (fingerprint resistance, feed ad removal, low-quality
> search-result hiding, CNAME uncloaking, GPC) are variants of the same purpose —
> stopping a page from tracking, redirecting, or serving unwanted content to
> the person viewing it — not an unrelated bundled feature.

**Are you using remote code?**

> No. `src/background/liveUpdates.ts` fetches signed/hash-verified JSON
> (domain lists and CSS selector strings) from a GitHub Pages URL we control,
> never executable code. Nothing fetched is `eval`'d or run via `Function()`;
> fetched selectors are passed through `isSafeCosmeticSelector` before use the
> same as every bundled selector. All code runs from the package.

**Data usage** (the "What user data do you plan to collect" checkboxes)

Tick **Web history** only. "Catch hidden trackers" (off by default, on in the Strict level)
looks up tracker hostnames with Cloudflare's public DNS resolver. Leave every other category
unticked: nothing else leaves the device. Moat has had no problem-report form since 0.11.407 (the
only answer that reaches the developer is the optional question on the uninstall web page, which
is the website, not the extension), and the leaked-password check that sent a 5-character hash
prefix was removed in 0.11.386. If a report form comes back, update this paragraph and
`PRIVACY.md` in the same PR.
Then tick all three certifications (not sold to third parties; not used or
transferred for purposes unrelated to the single purpose; not used to determine
creditworthiness). Keep this in step with `PRIVACY.md` — a mismatch between these boxes and the
policy is a common rejection reason.

**Permission justifications** (paste one per permission the dashboard flags)

| Permission | Justification |
| --- | --- |
| Host permission `<all_urls>` | Core functionality: a content blocker must see requests and page content on every site to block/hide on it. No narrower host permission covers this. |
| `webNavigation` | Detect when a page opens a new tab/window and when navigation completes, to run the popup/redirect firewall at the right moment. |
| `declarativeNetRequest` | Core network-blocking engine — all ad/tracker/malware blocking runs through this API, matched by the browser itself. |
| `declarativeNetRequestFeedback` | Read-only match feedback (`getMatchedRules`) to show the user which categories (ads/trackers/popups) were blocked on the current page. |
| `storage` | Keeps the user's settings, paused sites and the last 14 days' block counts shown in Settings, on the device. Never transmitted. |
| `privacy` | Optional permission, requested only when the user turns on a toggle that changes a browser setting (third-party cookie blocking, WebRTC leak protection). |
| `browsingData` | Optional permission, requested only when the user turns on "Private" for a site. After the site's last tab closes, deletes the cookies and stored data of that one site. |
| `history` | Optional permission, requested together with `browsingData`. Removes the pages of that one site visited since the user turned "Private" on. History is never transmitted. |
| `alarms` | Schedules the download of signed filter fixes and danger lists (every hour), ends a timed pause ("pause for 1 hour") on time, and refreshes an organization's managed policy where one is set. |
| `scripting` | Register the optional content scripts (feed ad removal, YouTube dimmer) scoped only to the sites each applies to; inject cosmetic CSS from the background service worker. |
| `webRequest` (non-blocking) | Observation only; Chrome's MV3 `webRequest` can't block. On every page it counts requests the blocking rules refused (for the popup's blocked count) and reads each frame's Content-Security-Policy header, which the fingerprint guard needs before it changes how the page's workers start. With the opt-in "Uncloak disguised trackers" on, it also watches for candidate tracker requests and turns them into `declarativeNetRequest` dynamic rules. Nothing is sent anywhere. |
| `favicon` | Show each site's icon beside its name in the Settings page's paused-site and block/allow lists, read from Chrome's local favicon cache. No network request is made and nothing is sent anywhere. |
