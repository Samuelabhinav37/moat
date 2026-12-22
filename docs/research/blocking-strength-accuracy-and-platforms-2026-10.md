# Stronger blocking, fewer wrong blocks, less CPU, and Moat beyond Chrome (2026-10-30)

This builds on [blocking-algorithm-cost-and-parallelism-2026-09.md](blocking-algorithm-cost-and-parallelism-2026-09.md),
[tor-browser-anti-tracking-techniques-2026-09.md](tor-browser-anti-tracking-techniques-2026-09.md) and
[vpn-and-secure-connection-feasibility.md](vpn-and-secure-connection-feasibility.md). It does not
repeat them. Claims marked *(unverified)* come from secondary sources or memory and need a
primary check before code depends on them.

## 1. Short answers

- **More blocking:** the gap is not in rule count. It's that ad and tracker domains never block
  the page itself, and that ad lists only change with a store release. Fix both with an opt-in
  "block like a router" mode and a daily signed ad-domain delta in dynamic rules.
- **Only the right sites:** copy three things that work elsewhere. Brave doesn't network-block
  first-party requests in its default mode. DuckDuckGo never blocks a tracker owned by the same
  company as the site. uBlock Origin patches page functions only on the sites a filter names.
  Add a breakage canary that runs before each list update ships.
- **Low CPU/GPU:** network matching is already free, because Chrome does it natively. What's
  left is the content scripts on every frame. The biggest remaining waste is the main-world
  guard, which runs in every frame of every page, paused or not.
- **Apple, Tor, DuckDuckGo, Linux:** all of them block declaratively, with compiled lists the
  app never runs code for. They avoid editing the page except against known bad scripts.
  Tor avoids extensions entirely because each one makes a user more unique.
- **Web app, Android, iOS:** a web app cannot block anything outside its own tab. Android can
  block system-wide in the background with a local VPN. iOS cannot for App Store apps, except
  through Safari extensions, an encrypted-DNS setting pointed at a server, or the new iOS 26
  URL filter, which also needs a server. The cheapest real first step is shipping Moat as a
  Safari Web Extension, because it reuses this codebase.

## 2. Giving Moat more blocking power

Platform budget, current Chrome docs (developer.chrome.com declarativeNetRequest, read
2026-10-30): 30,000 static rules guaranteed, more from the shared global pool; 50 enabled
static rulesets of 100; 1,000 regex rules; 5,000 "unsafe" dynamic rules within the dynamic
cap; 5,000 session rules. Moat is at ~72,000 packed rules, so it already relies on the global
pool. Every option below adds few or no rules.

Ranked by gain for effort:

1. **Router-style page blocking (opt-in).** Today ~140 of ~21,000 ad/tracker block rules apply
   to `main_frame`, so opening an ad domain directly (pop-unders, ad landing pages) works in
   Moat but fails behind a DNS blocker. Add `main_frame` to the ad and tracker groups behind a
   switch, and show the existing block page with "Go anyway". Keep the 0.11.279 lesson:
   email click-trackers broke when Peter Lowe and oisd blocked pages. Run the new rules
   through `withoutSharedLinkBlocks` (scripts/lib/linkRules.mjs) so link wrappers stay open.
2. **Daily ad-domain delta.** Router lists (HaGeZi, oisd) update daily. Moat's ad lists only
   change with a release. Ship new ad domains since the last release as dynamic rules from
   the existing signed daily pipeline (the one `quick-fixes.json` uses). It's data, not code,
   so Chrome Web Store rules allow it. Packed by `requestDomains`, a few thousand domains is a
   handful of rules.
3. **Scriptlets only where named (opt-in).** Anti-adblock walls and YouTube need page-script
   patches. The `userScripts` API runs them, but Chrome 138+ requires the user to flip
   "Allow User Scripts" on the extension's details page. Keep scriptlet code bundled and
   pick it per site from the signed data. Never inject site-agnostic patches; that's the
   Cloudflare lesson below.
4. **CNAME cloaking:** Chrome gives extensions no DNS answers, so true uncloaking stays
   Firefox-only. Moat's `cname-cloak-destinations.json` list approach is already the ceiling.

## 3. Blocking only the right sites

What causes wrong blocks in Moat today, from the October field work and this session:
- Whole-page blocks from broad lists (fixed in 0.11.279 for PL/oisd).
- Fraud and sign-in services (kept blocked by the user's 2026-10-15 decision; keep-lists cover
  sign-in and payment).
- **Page-function patches seen by bot checks.** `mainWorldGuard.ts` replaces `window.open`,
  `click`, `dispatchEvent`, `submit` and `Function.prototype.toString` in every frame,
  including `challenges.cloudflare.com`, and pausing doesn't remove them. This is the likely
  cause of the Turnstile loops. Fix plan is in the session notes (exclude challenge frames,
  register the guard so paused sites never get it).

What others do, and what to copy:

| Practice | Who | For Moat |
|---|---|---|
| No network blocking of first-party requests by default; "Aggressive" adds it | Brave ([policy](https://github.com/brave/brave-browser/wiki/Blocking-goals-and-policy)) | Check which ad/tracker groups lack `domainType: "thirdParty"`. Security lists stay first-party. |
| Never block a tracker owned by the same company as the site | DuckDuckGo (browser and App Tracking Protection) | Moat already packs PB trackers by company. Extend to the ad/tracker groups. |
| Written rules for what may be blocked, and engineers review each report | AdGuard ([filter policy](https://adguard.com/kb/general/ad-filtering/filter-policy/)) | One page in docs/ that report triage follows. |
| Remote per-feature exception list, each entry linked to its issue | DuckDuckGo ([privacy-configuration](https://github.com/duckduckgo/privacy-configuration)) | Signed `site-exceptions.json` next to `quick-fixes.json`. Danger lists always win. |
| Patch page functions only on sites a filter names | uBlock Origin | Same for the guard where possible; see section 4. |
| Act only on known fingerprinting scripts, not every page | Safari 26 AFP | Fingerprint resistance should prefer a known-script list over global patches. |

Two Moat-specific additions:
- **Report threshold.** The report worker already merges duplicate reports into one issue.
  Label it when 3 different installs report the same site and problem within 7 days, and
  draft the exception. A person approves it before it ships, so a flood of fake reports
  can't turn protection off for a scam site.
- **Breakage canary.** The field A/B harness (`.cache/opt/field/firstload-ab.mjs`) already
  measures text loss and CPU per site. Run it on ~50 popular sites (banks, sign-in, shops,
  Cloudflare-fronted sites) against each list update before it ships, and hold the update
  on new text loss.

## 4. Keeping CPU and GPU low

- **Network: at the ceiling.** Chrome matches DNR rules natively and Moat runs no code per
  request. Safari does the same, compiling content-blocker JSON to DFA bytecode run in the
  network process ([WebKit](https://webkit.org/blog/3476/content-blockers-first-look/)).
  Nothing to gain.
- **Cosmetics:** the 2026-09 audit found ~90% of per-page cost here. The surveyor and the
  worker-side parsing shipped since. Keep hiding as plain CSS (`display: none`): it removes
  the box from layout and paint, which is the GPU win. Avoid per-element JS and layout reads.
  `adCollapse.ts` and `isPlausibleTrigger.ts` still read layout (`getBoundingClientRect`);
  check they only do so on events, not in observers.
- **Main-world guard:** runs in every frame of every page, including ad frames Moat is about
  to block anyway and paused sites. Registering it at runtime, the way `admiral-guard` is,
  with paused sites and challenge hosts left out, cuts work and fixes the bot-check problem.
- **Blocking itself is the biggest saving.** The 2026-10-14 A/B measured about 50% less total
  CPU with Moat on 32 sites. Video ads are the main GPU cost on most pages, and they never load.
- **Measure every release.** Add the A/B CPU number to `release:check` so a regression shows
  before users feel it.

## 5. What Apple, Tor, DuckDuckGo and Linux do

**Apple (Safari).** Content blockers are JSON rule lists compiled to bytecode. The extension
never sees traffic or runs per request. The cap was raised from 50k to 150k rules per list
in 2021 ([WebKit bug](https://auto-bugs.webkit.org/show_bug.cgi?id=205719); current value
*(unverified)*). Safari 26 turns Advanced Fingerprinting Protection on for all browsing. It
adds noise to the APIs only for known fingerprinting scripts, not every page
([ppc.land](https://ppc.land/safari-26-tracking-changes-to-impact-marketing-measurement/)).
Link Tracking Protection strips click IDs but is still Private Browsing only by default
*(secondary source)*. **Lesson:** declarative rules, and targeted changes to known bad
scripts only.

**Tor Browser.** It makes every user look the same instead of randomizing, with letterboxing
in 200×100 steps. It ships no ad blocker, because a custom filter set is itself a
fingerprint ([Tor forum](https://forum.torproject.org/t/should-i-install-a-new-add-on-or-extension-in-tor-browser-like-adblock-plus-or-ublock-origin/718)).
**Lesson:** defaults should be identical across users, and nothing Moat changes on a page
should be detectable. Patched built-ins are both a fingerprint and a bot signal.

**DuckDuckGo.** Tracker Radar plus a remote config with per-feature, per-site exceptions,
each tied to an issue. On Android, App Tracking Protection is a local VPN on the device. It
blocks a request when the domain is on its list and the app isn't owned by the same company.
No traffic leaves for DuckDuckGo's servers, and it can't run beside another VPN
([help](https://duckduckgo.com/duckduckgo-help-pages/p-app-tracking-protection/is-app-tracking-protection-a-vpn)).
**Lesson:** the same-company rule and remote exceptions; the local VPN is the Android model.

**Linux.** No single mechanism; people block at DNS. Pi-hole or AdGuard Home on the network,
or locally with `systemd-resolved`'s stub listener turned off so the blocker can take port 53
([Arch Wiki](https://wiki.archlinux.org/title/Pi-hole)), or a hosts file. AdGuard now also
ships a standalone Linux app for apps DNS can't cover ([BetaNews](https://betanews.com/topic/pi-hole/)).
**Lesson:** DNS blocking is cheap and covers every app, but it is whole-domain only. It can't
hide page elements or stop pop-ups, so it complements the extension instead of replacing it.

## 6. Moat as a web app, Android app and iOS app

| Platform | What can block in the background | Cost and catch |
|---|---|---|
| Web app (PWA) | Nothing outside its own tab. Browsers sandbox it. | Only useful as a settings and stats page, or the front of a DNS service. |
| Desktop (Win/macOS/Linux) | The extension (done), plus a local DNS proxy or system proxy app | A native app per OS. DNS covers all apps, but only whole domains. |
| macOS + iOS Safari | Safari Web Extension: Safari supports MV3 and declarativeNetRequest, and Xcode's converter wraps an existing extension | Reuses most of Moat. Safari only, no other apps. Rule caps and Safari's DNR gaps need checking *(unverified)*. |
| Android | `VpnService` local VPN (DuckDuckGo, Blokada, RethinkDNS), or Private DNS (DoT) pointed at a server | Local VPN: on-device, but costs some battery and blocks other VPNs. Private DNS: no battery cost, but someone has to run the server and it sees the lookups. |
| iOS | No App Store app may filter all traffic. Content filter providers are for supervised devices only. Apple says not to use a packet tunnel as a filter ([forum](https://developer.apple.com/forums/thread/651248)). Allowed: Safari extensions, an encrypted-DNS setting (`NEDNSSettingsManager`) to a server, and iOS 26's URL filter (`NEURLFilterManager`: an on-device Bloom filter, then a Private Information Retrieval server through an Oblivious HTTP relay; [WWDC25 234](https://developer.apple.com/videos/play/wwdc2025/234/)). | Every system-wide iOS option needs a server Moat runs. |

**Conflict to decide:** Moat is accountless (decision 2026-10-08). A DNS or URL-filter server
can still be accountless if everyone gets the same lists, like a public resolver. But it's a
service Moat would run and pay for, and it sees DNS lookups unless it's built PIR-style.

**Suggested order:**
1. Safari Web Extension for macOS and iOS. Mostly reuse, and it covers iPhone Safari.
2. Android app: a local VPN that only takes DNS, so battery stays low, using Moat's domain
   lists and the same-company rule. Per-app stats like DuckDuckGo.
3. iOS system-wide through the URL filter or encrypted DNS, only once you decide to run a
   server.
4. A web app as the companion: lists, stats, reports. Not a blocker.

## Sources

- [Chrome declarativeNetRequest reference](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest)
- [Chrome userScripts API](https://developer.chrome.com/docs/extensions/reference/api/userScripts)
- [WebKit: Introduction to content blockers](https://webkit.org/blog/3476/content-blockers-first-look/)
- [WebKit bug 205719: rule limit](https://auto-bugs.webkit.org/show_bug.cgi?id=205719)
- [AdGuard: DFA regex in Safari](https://adguard.com/en/blog/adguard-for-ios-v4-5-12-regex-improvement.html)
- [Safari 26 tracking changes](https://ppc.land/safari-26-tracking-changes-to-impact-marketing-measurement/)
- [Tor forum: ad blockers in Tor Browser](https://forum.torproject.org/t/should-i-install-a-new-add-on-or-extension-in-tor-browser-like-adblock-plus-or-ublock-origin/718)
- [Tor manual: fingerprinting](https://manual-f04e0b.pages.torproject.net/anti-fingerprinting/)
- [DuckDuckGo: is App Tracking Protection a VPN](https://duckduckgo.com/duckduckgo-help-pages/p-app-tracking-protection/is-app-tracking-protection-a-vpn)
- [DuckDuckGo privacy-configuration](https://github.com/duckduckgo/privacy-configuration)
- [Brave: blocking goals and policy](https://github.com/brave/brave-browser/wiki/Blocking-goals-and-policy)
- [Brave: web compatibility](https://brave.com/privacy-updates/9-web-compat-blocking/)
- [AdGuard filter policy](https://adguard.com/kb/general/ad-filtering/filter-policy/)
- [Apple forums: NEDNSSettingsManager and NEPacketTunnelProvider](https://developer.apple.com/forums/thread/651248)
- [Apple forums: on-device iOS domain blocker](https://developer.apple.com/forums/thread/838967)
- [WWDC25 session 234: URL filter](https://developer.apple.com/videos/play/wwdc2025/234/)
- [Apple: NEURLFilterManager](https://developer.apple.com/documentation/networkextension/neurlfiltermanager)
- [Arch Wiki: Pi-hole](https://wiki.archlinux.org/title/Pi-hole)
- [ADNS (local VPN battery note)](https://github.com/eyalm2000/adns)
