# Field review: one month of real use, store installs, and the plan (2026-11-12)

Sources: the owner's own Moat storage (Chrome Default profile, unpacked 0.11.309, 15 days of
stats kept), live tests in Chrome for Testing 157, the report service, and competitor source.
Scripts are in `.cache/opt/field/` (named below). Builds on
[blocking-strength-accuracy-and-platforms-2026-10.md](blocking-strength-accuracy-and-platforms-2026-10.md)
on branch `docs/platforms-research-2026-10`.

## 1. What the data says

**Blocked in 15 days:** 14,279 requests. 12,759 trackers, 1,467 ads, 83 popups. About 950 a day.
By company: Google 6,612, Amazon 578, Adobe 421, Cloudflare 374, Shopify 326, Microsoft 287.

**The owner paused Moat on 31 sites in a month.** Pausing turns everything off for the site.
Most are sign-in, payment or work apps:
`login.microsoft.com`, `teams.microsoft.com`, `sso.comptia.org`, `clerk.mercor.com`,
`auth.certn.co`, `connect.stripe.com`, `click-notification.capitalone.com`, `mail.google.com`,
`dash.cloudflare.com`, `app.notion.com`, `claude.ai`, `openrouter.ai`, `my.uscis.gov`.
Shops: `www.dell.com`, `www.etsy.com`, `www.expedia.com`, `www.subway.com`.
If the person who built it needs 31 pauses, a stranger uninstalls after the first two.

**Popups blocked on real apps.** `drive.google.com` 13, Crunchyroll 22, Runway 6, ADPList 4,
Figma 1, meta.ai 2. Drive, Figma and Runway don't show popup ads. These are wrong blocks.

**Services that make sites work get blocked.** Riskified (84) and Signifyd (64) are checkout
fraud checks. Akamai (164) includes its bot manager. PayPal (157) was blocked on DoorDash, JCPenney, Abercrombie and
Gap checkouts. Sentry (199) and LaunchDarkly (115) are error and feature-flag services that apps
wait on. By purpose, 1,388 blocks were "utilities", 683 "hosting", 462 "customer interaction"
and 356 "video player". Privacy Badger and Brave mostly leave those alone.

**Feedback channels are empty.** `Samuelabhinav37/moat-reports` has 3 issues, all test
issues from September. No reports, check-ins or goodbyes from store users. The report
service is up (preflight 204, schema checks answer), so either nobody answered or the GitHub
filing step fails. Filing wasn't tested, to avoid a fake issue.

**Install and update prompts.** The install opens a welcome tab with a 5-step tour, and
there's a check-in prompt. The Chrome install warning is long: all sites, privacy settings,
site settings (`contentSettings`), browsing history (`declarativeNetRequestFeedback`). uBlock
Origin Lite asks for no site access at install.

## 2. The reported bugs

| Report | Tested | Cause |
|---|---|---|
| Turnstile not working | `turnstile-live.mjs`, `turnstile-isolate.mjs`, `dnr-outcome.mjs`, `guard-detect.mjs` | Network side is clean: Chrome reports only Moat's own allow rules (117, 116, 113) on Cloudflare, hCaptcha and reCAPTCHA requests. Cloudflare's interactive check doesn't pass for any automated browser, with or without Moat, so the live failure can't be reproduced in automation. **Confirmed:** a page can detect Moat. Moat's script URL shows in stack traces when a page wraps a built-in the guard calls, and `navigator.globalPrivacyControl` is true in a browser whose UA says Chrome (Chrome has no GPC). The guard stays out of challenge *frames* but still runs on a site's own full-page "Just a moment…" check. Most likely cause. |
| Links in Google Docs don't open | `docs-links.mjs` (public doc, logged out) | A link in a doc opened 4 of 4 times with Moat. Docs opens those with a real link click, which the guard allows. Not reproduced. The 13 Drive blocks point at files and chips Google opens with `window.open`. The guard allows **2 windows per 20 s and 1 per click**, and needs the clicked element to look like a button. Drive rows (`role="row"`) aren't on that list. Needs a signed-in repro. |
| Sites slow / need a reload | `firstload-ab.mjs` (12 of your top sites, 3 rounds) | First loads are faster with Moat on almost every site: Etsy 3.0→1.3 s, Zara 3.8→1.5 s, Abercrombie 3.7→2.4 s, DoorDash 4.9→4.4 s. LinkedIn and Expedia look slower only because they served a bot wall to the browser without Moat. So it's not the blocking. Suspects to measure in the real profile: service-worker cold start reading ~1.3 MB of live lists from storage, sites waiting on blocked fraud or bot checks, and pauses that need a manual reload. |

## 3. Competitors: what they do that Moat doesn't

| | Popups | Page scripts | When a tracker is needed | Updates | Install warning |
|---|---|---|---|---|---|
| **uBlock Origin Lite** | Only when the popup's address matches a `$popup` filter | Only on sites a filter names | Exceptions in lists | With releases | None until you raise a site's mode |
| **AdGuard** | Filter lists | Scriptlets per site | Exceptions in lists, written filter policy | Lists from server | Full |
| **Privacy Badger** | Doesn't block popups | Few, per site | **Cookieblock**: loads the resource but strips cookies (840 of ~10,600 seed domains) | Seed list from its crawler (Badger Sett), last 2026-09-15 | Full |
| **Pie Adblock** | Lists | Mostly YouTube | Not documented | Not documented | Full |
| **Brave** | Native | Per site | No first-party network blocking by default | Daily | n/a |
| **Moat** | **Heuristic gate: blocks any new window unless the click passes its checks** | **Guard in every frame of every page** | Fraud checks blocked on purpose (owner's choice, 2026-10-15) | Daily signed lists | Full + privacy + site settings + history |

Privacy Badger's algorithm, from its source (`src/js/constants.js`, `heuristicblocking.js`):
a third-party domain is blocked after it's seen tracking on **3** different sites
(`TRACKING_THRESHOLD: 3`). Tracking means identifying cookies, supercookies, canvas
fingerprinting or cookie sharing. Domains on the "yellowlist" are cookieblocked, not blocked.
Learning on your own browsing has been **off by default** (`learnLocally: false`). Users get a
pre-trained list from EFF's crawler. Moat already uses that list
(`ruleset_pb-trackers`, 0.11.278).

Why the owner liked PB and Pie: they rarely break things. PB cookieblocks what sites need,
and neither runs a popup gate. Moat blocks more (lists, security, lookalikes), so the gap is
wrong blocks, not blocking strength. Public data matches: AdGuard's survey found 45.8% name
"a site doesn't work" as the reason to switch a blocker off, and Ghostery's uninstall survey
found 90% cited YouTube breakage.

## 4. Plan

Ordered by how many pauses and uninstalls each one removes. Each step is one versioned
commit with a canary run (`npm run canary`) against the last release.

### Phase 0: ship what's ready
0. **0.11.310:** the same-company first-party fix (`fix/same-company-first-party`, 91fbcde),
   rebased onto master. 0.11.309 in the store lets `smetrics.*` and similar through.

### Phase 1: stop the wrong blocks (main uninstall cause)
1. **Popup guard: allow unless known bad.** Chrome's popup blocker already requires a real
   click. Moat should block only (a) popups whose address is on the popup/ad lists (uBO's
   model, already in `popupGuard.ts`), (b) a cross-site ad frame opening a third site
   (`frameEscape.ts`), and (c) an invisible full-page click catcher. Drop the 2-per-20 s limit,
   the one-per-click rule and the "looks like a button" rule for top-level pages.
2. **Run the page guard only where it's needed.** Register `mainWorldGuard` only on sites a
   list names as popunder or ad-redirect sites, like uBO's scriptlets. Everywhere else Chrome's
   own blocker and the background safety net (`popupGuard.ts`) remain. Stop defining
   `navigator.globalPrivacyControl` in Chrome: keep the `Sec-GPC` header. This removes what
   bot checks detect.
3. **Cookieblock instead of block for things sites need.** Copy PB's yellowlist idea onto
   the "utilities", "hosting", "customer interaction" and "video player" purposes: strip
   cookies (the `tracker-cookies` ruleset already does this), don't block. **Needs a decision
   from you:** fraud checks (Riskified, Signifyd, Akamai bot manager) and PayPal on checkout. You chose on 2026-10-15
   to keep fraud checks blocked. The data shows checkout sites breaking. Option: cookieblock
   them instead of blocking.
4. **"Fix this site" instead of pause.** One button that tries, in order: allow popups here,
   turn off the page guard here, allow the site's third-party requests, and only then pause.
   It reloads the tab itself. Your 31 pauses would mostly become one-feature exceptions that
   keep the rest of the protection.

### Phase 2: hear from users
5. **Check the report path end to end.** File one labelled test goodbye and check that it
   lands in `moat-reports`. Shrink the goodbye page to one tap with reasons in this order:
   "broke a site", "didn't block enough", "slowed things down", "too many prompts", "other".
6. **Smaller install warning.** Move `privacy`, `contentSettings`, `browsingData` and
   `declarativeNetRequestFeedback` to optional permissions, requested when a feature that
   needs them is switched on.
7. **Fewer prompts.** Shorten the welcome to one screen (level + bot-check question). Ask for
   the check-in only after 2 weeks with no pauses.

### Phase 3: speed, measured where it hurts
8. **Profile your real browser**, not a fresh one: service-worker cold start and storage reads
   (`liveSecurityDomains` is 960 KB and `liveLookalikes` 193 KB of JSON). Time a cold wake
   with `chrome://serviceworker-internals` open, and load time on the paused shops with the
   pause lifted after Phase 1.

### Phase 4: open source polish
9. README with a one-line pitch, the comparison table above, how to report a broken site,
   and how the lists are built. Label `good first issue` on list fixes. Keep `CONTRIBUTING.md`.

### Not doing
- Local Privacy Badger-style learning: PB itself turned it off by default.
- More lists: blocking strength isn't the gap.

## 5. Owner to check in the Chrome Web Store dashboard
- **Stats → Users:** installs and uninstalls per day, and by OS. Do uninstalls cluster on day 1?
  That points at the install warning and welcome tab.
- **Stats → by region and Chrome version.**
- **Ratings, reviews and the Support tab:** any text at all.
- Compare dates of uninstalls with release dates (0.11.283, 0.11.288, 0.11.309).
