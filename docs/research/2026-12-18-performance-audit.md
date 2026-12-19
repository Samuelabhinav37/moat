# Moat performance and blocking audit, 2026-12-18 (0.11.396)

Why: the owner removed Moat because it slowed the whole computer. This audit
measures where the cost is, compares Moat with other blockers, collects what
research and other blockers do about it, and plans how to cut cost and code
without blocking less.

## 1. How Moat is built (from the code)

| Layer | What runs | Runs Moat code per request? |
|---|---|---|
| Static DNR rules | 29 of 33 rulesets enabled, 87,721 rules, 53 MB of JSON (phishing + malicious-URL lists are 18 MB of it) | No, Chrome C++ |
| Live lists | 8 signed files every 6 h; security list 3.8 MB | No (one fetch per 6 h) |
| Cosmetic CSS | Worker injects site slice + generic set on each top-frame commit; surveyor asks for token-matched generics | Once per page |
| Static content scripts | fingerprint-guard (MAIN, all frames, 12 KB), bridge (all frames, 24 KB), cosmetic-filter (23 KB) on every page; 4 site-only scripts | Per frame, every page |
| Registered content scripts | 9 (main-world guard, frame guard, consent rejector, cookie clobber, early cosmetics, admiral, YouTube, Twitch) | Per frame, most all-frames |
| Worker listeners | webRequest.onErrorOccurred + onBeforeRedirect on `<all_urls>`, onHeadersReceived (frames), 5 webNavigation listeners with no URL filter, tabs.onUpdated with no filter, tabs.onActivated/onRemoved | **Yes: every blocked request, every frame navigation, every tab update** |
| Optional, off by default | CNAME uncloak (DoH lookup per new same-site host), feed ad scanner, rule logger | Yes when on |

Correction to the earlier chat answer: the CNAME DoH check is **off by
default** (`types.ts:170`), so it is not the default-install lag source.

## 2. Measurements

See section 6 (filled from `.cache/opt/whole-cpu-2026-12-18.jsonl`).

Earlier data already on disk (`.cache/benchmark/report.md`, 2026-12-11,
13 ad-heavy sites):

| Blocker | Trackers reached | Ad slots seen | d3ward | Median main-thread s | Worker heap MB |
|---|---|---|---|---|---|
| None | 2311 | 253 | 0/131 | 9.66 | – |
| Moat | 11 | 4 | 131/131 | 4.97 | 9 |
| uBO Lite | 23 | 37 | 92/131 | 3.51 | 1 |
| Ghostery | 11 | 4 | 105/131 | 3.56 | 21 |
| AdGuard | 284 | 7 | 21/131 | 4.83 | 159 |

Moat blocks as well as or better than every other blocker, but its pages spend
~1.4 s more on the main thread than uBO Lite or Ghostery. The page-cost bisect
(`page-cost-variants.txt`) showed content scripts add ~200-350 ms to first
paint on allrecipes/bbc/reddit, and turning off both CSS and scripts brings
Moat back to "none".

## 3. New measurements, 2026-12-18 (whole Chrome, OS process counters)

Script: `.cache/opt/whole-cpu.mjs`. Fresh Chrome for Testing 159 profile, 6
ad-heavy sites (cnn, weather, theverge, allrecipes, dailymail, forbes) opened
in 6 tabs and scrolled, then 60 s idle. CPU = kernel+user seconds of every
Chrome process. Raw: `.cache/opt/whole-cpu-2026-12-18.jsonl`,
`whole-cpu-mem-yt-2026-12-18.jsonl`. Live sites, few rounds: treat ±10% as noise.

| Config | Browse CPU s (3 runs) | Idle 60 s CPU s | Extension process CPU s | Memory, 6 tabs open |
|---|---|---|---|---|
| None | 276 / 272 / 240 | 27-37 | – | 7,340 MB |
| uBO Lite | 80 / 81 / 86 | 8-13 | 0 (worker asleep) | 3,357 MB |
| Ghostery | 85 / 89 | 10-17 | 3.5-3.8 | – |
| Moat | 83 / 93 / 86 | 6-14 | 0.5-0.6 | **4,052 MB** |

Moat memory split: renderers 3,067 MB (uBO Lite 2,588), extension process
162 MB (uBO Lite: none, its worker sleeps), browser process 289 MB (uBO Lite
215).

YouTube video + Twitch directory, 2 tabs: Moat 26.6 s CPU, uBO Lite 34.3 s,
none 35.3 s. Moat's YouTube player-data pruning makes video pages cheaper.

### What the numbers say

- **CPU is not the problem on a fresh install.** Moat is within ~5-10% of uBO
  Lite and Ghostery, and blocking saves ~70% of Chrome's CPU versus no blocker.
  The per-request worker listeners cost 0.5 s over 6 heavy sites.
- **Memory is.** Moat uses ~550-700 MB more than uBO Lite with 6 tabs. The
  bisect below shows where it goes. The page scripts are *not* the cause.
- Not reproduced here, still possible: long sessions (hours, many tabs),
  Chrome re-indexing 87k rules after each Moat update, a specific site.

## 3b. Memory bisect (2 rounds each, same 6 sites)

Variants: `moat-noscripts` = manifest content scripts removed and every
registered script unregistered; `moat-nocss` = that plus the worker's
`insertCSS` disabled. Raw: `.cache/opt/mem-bisect-2026-12-18.jsonl`,
`mem-nocss-2026-12-18.jsonl`.

| Config | Chrome CPU s | Total MB | Pages MB | Worker MB | Browser MB |
|---|---|---|---|---|---|
| uBO Lite | 69 / 69 | 3,470 / 3,525 | 2,658 / 2,727 | 0 (asleep) | 215 |
| Moat | 70 / 68 | 4,006 / 4,123 | 3,002 / 3,091 | 181 / 187 | 290 |
| Moat, no page scripts | **111 / 115** | 3,968 / 4,040 | 3,006 / 3,037 | 131 | 297-301 |
| Moat, no scripts, no hiding CSS | **135 / 137** | 3,936 / 3,911 | 2,943 / 2,906 | 136-137 | 307 |

Where Moat's extra ~600 MB goes:

| Part | Extra vs uBO Lite | Evidence |
|---|---|---|
| Worker that never sleeps | ~185 MB (~50 MB of it from page-script messaging) | uBO Lite's worker is asleep while browsing |
| Browser process (rule index) | ~75 MB | 87k static rules + live dynamic rules vs ~17-30k |
| Hiding CSS in pages | ~80-130 MB | no-CSS variant |
| Pages, unexplained | ~200-250 MB | remains with no scripts and no CSS; likely what each blocker lets load; needs per-site memory |
| Page scripts | ~0 MB | no-scripts variant, same page memory |

The scripts and hiding CSS **save** CPU: without them Chrome CPU rises 60-95%
because more ad code runs and renders. They stay. The light targets are the
worker, the rule count, and the size of the hiding stylesheet.

## 4. Research: how others solve the same problems

| Source | Finding | What it means for Moat |
|---|---|---|
| uBO Lite FAQ (gorhill) | Avoids webRequest listeners because they "constantly wake up the service worker"; content scripts registered declaratively; default ruleset ~17k rules; no generic cosmetic filtering unless the user picks Complete | Moat's worker should be able to sleep; 87k rules and always-on generic CSS are a choice, not a requirement |
| Chrome DNR | `setExtensionActionOptions({displayActionCountAsBadgeText})` paints the blocked count natively; Chrome's matcher is C++ | Badge counting needs no listener |
| Snyder et al., "Who Filters the Filters" (arXiv 1810.09160) | 90.16% of EasyList's blocking rules matched nothing across 10k sites | Most rule weight buys nothing; prune by measured hits, keep security lists |
| Drazner et al. (arXiv 1912.06176) | EasyList effectiveness decays ~0.13% a day, stabilises after ~80 days | Weekly refresh + 6 h live list is more than enough cadence |
| Ghostery/WhoTracks.me performance study | Median ~0.007 ms per request matching; uBO/ABP within 3x | Matching speed stopped mattering years ago; memory and wakeups matter |
| Brave adblock-rust | 69x faster engine, 4.6 µs per request | Same: matcher is solved, keep work in the browser |
| Percival (arXiv 1905.07444) | Image-based ad detection, 4.55% render overhead, catches first-party ads | Future option for native/first-party ads; heavy, not now |
| SINBAD (arXiv 2405.05196) | Automated breakage detection for filter rules | Useful for safely pruning rules |
| uBO Lite store description | "entirely declarative ... service worker required only when you interact with the popup panel or the option pages" | The target state for Moat's worker |
| uBO Lite `scripting-manager.js` | Scriptlets registered once per world for all pages; each page looks its hostname up in a table and exits; specific CSS at document_start only on listed hosts; generic CSS at document_idle | Same pattern Moat can use for its registered scripts |
| uBlock MV3 (rebel6969) | Moved from per-host script registrations to 2 registrations + hash-bucketed hostname table | Fewer registrations, cheaper to update |
| DebugBear extension study (2021) | Ad blockers cut page CPU up to 90%; code at document_start delays first paint, document_idle does not | Move anything not needed before paint to document_idle |
| Brave cosmetic filtering | Injects only selectors for classes/ids present on the page | Moat's surveyor already does this; the always-on generic slice is the part to shrink |
| Chromium DNR README | Rules are indexed into flatbuffers; packed extensions index lazily | Rule count costs browser memory and index time on every update |

## 5. Code quality and size

| Area | Lines (non-test) |
|---|---|
| background | 7,142 |
| content | 5,593 |
| shared | 3,523 |
| options/popup/welcome/ui | 2,849 |
| tests | 13,609 (1,279 tests) |

Built extension 85 MB (rules 53 MB, Chrome's index 28 MB, scriptlets 2.7 MB).
Strengths: caches bounded, badge repaint throttled to 2/s per tab, signed live
lists, CI checks rule packing. Weak points: no CPU/memory budget in CI (how the
memory cost shipped); stale comment claiming ~273k rules; naive apex in
`cnameUncloakMatch.ts` (`co.uk`); webNavigation listeners with no URL filter
and `tabs.onUpdated` with no filter wake the worker for every frame and tab
change.

## 6. Plan: same blocking, less cost (proposal, not built)

1. Memory budget test: turn `whole-cpu.mjs` into a repeatable check that fails
   when Moat exceeds uBO Lite by more than 10% total memory.
2. Let the worker sleep (~185 MB): native DNR badge count
   (`setExtensionActionOptions`) instead of `onErrorOccurred`; event filters
   on webNavigation and `tabs.onUpdated`; page scripts read settings from
   `storage.session` or registered data instead of messaging the worker; exact
   per-page counts from `getMatchedRules` only when the popup opens.
3. Smaller always-on hiding CSS (~80-130 MB): shrink `genericHigh` to the
   selectors that actually hit in the Tranco crawl; leave the rest to the
   surveyor (Brave/uBO pattern). Keep site-specific CSS.
4. Fewer rules (~75 MB + faster updates): measure hits with
   `onRuleMatchedDebug` over the Tranco crawl; drop ad/tracker rules that never
   hit (EasyList study: ~90% never match). Guard: d3ward 131/131, trackers
   reached and ad slots in the benchmark must not get worse. Security lists stay.
5. Per-site memory run to explain the remaining ~200 MB in pages.
6. Re-measure after each step against this baseline; one version per step.
