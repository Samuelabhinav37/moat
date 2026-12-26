# Zero-day phishing: deciding from patterns, not lists

Goal: Moat becomes full web protection. Lists stay as the fast first check, but
Moat must also judge a page it has never seen, from the patterns phishing pages share.

## Where Moat stands (measured 2026-12-18)

| Test | Result |
|---|---|
| OpenPhish live feed, 282 sites, against today's published Moat lists | 37 caught (13%) |
| Missed sites on free hosting (pages.dev, weebly, craftum, github.io…) | 154 of 245 |
| Simple address rule (brand word, free host + risky words, cheap ending + risky words) | 105 of 245 misses caught (43%) |
| Same rule on the 10,000 most popular sites | 258 wrongly flagged, almost all brands' own other domains (googleapis.com, amazonaws.com) |
| Misses with no address signal at all | 62, e.g. `abholstatus-paket.com`, `boa.mwananatz.co.tz`, `reblox.vercel.app` |

Takeaway: the address alone gets under half and needs an allowlist of brand-owned
domains. The page itself (what it asks for and who it claims to be) is the
pattern that holds.

## What the research says

| Source | Finding | What it means for Moat |
|---|---|---|
| Google, tech-support scams in Chrome (2025) | Average malicious site lives under 10 minutes | Lists can never be fast enough; judge on the device |
| Registration, Detection, Deregistration (arXiv 2502.09549) | 66% of 690k phishing domains registered on purpose, on cheap TLDs (.top, .tk), mimicking brand names | Cheap ending + brand name is a strong signal |
| FreePhish (arXiv 2212.02563) | 31.4k phishing sites on 17 free site builders; blocklists and browser tools far slower on them | Free hosting needs its own stricter check |
| Phishkit architecture (arXiv 2608.07451) | 1,300 kits: core parts nearly identical, 21.8% use no evasion | Kits repeat themselves: fingerprint them |
| JS capabilities (arXiv 2509.13186) | Browser APIs a page calls cluster 434k pages into 9.3k kits with 98% accuracy | A page's behaviour fingerprint finds new copies of known kits |
| Brand domain identification 2025 (arXiv 2503.06487) | Logo domain, form-action domain and most-common-link domain: 99.8% accuracy, 0.08 s | Cheap page checks: does the page's own content point at another brand's site? |
| Phishpedia / PhishIntention / KnowPhish (arXiv 2403.02253) | "Reference-based": find the brand on the page (logo, title), check the site is that brand's, and the page asks for credentials | The core decision rule. Brand coverage is the weak spot: KnowPhish grew it to 20k brands |
| Think Globally, React Locally (arXiv 2405.18236) | On-device visual check: 16% of one core, 84 MB; credential-page detection 98.1% | Visual checks are affordable only when run on demand, not on every page |
| PhishLang (arXiv 2408.05667) | MobileBERT on URL + page source, fully in a Chromium extension, no list | A small local model is a later step, after rules |
| Attacking logo detectors (arXiv 2308.09392), PhishClone (2209.01582) | Logo models can be fooled; cloned pages with small changes beat ML detectors | Never rely on one signal; combine several weak ones |
| Prompt-injection on LLM detectors ("Clouding the Mirror") | Pages can hide text that steers an LLM judge | Don't let page text decide alone |

## Decision model for Moat

Only pages that ask for something valuable get judged. Most pages never trigger it,
so everyday browsing stays light.

1. Trigger: a password field, card number field, seed-phrase/wallet connect, or a
   "download / call support" scam pattern appears.
2. Who does the page claim to be? Brand from title, logo image file name/alt,
   favicon, visible text, and the domains its links and images point to.
3. Is this that brand's site? Compare with the brand's owned domains (and the
   popular-sites list). Mismatch = strong signal.
4. Where does the form send data? A form or fetch posting to another domain,
   Telegram bot API, or a form-handler service = strong signal.
5. Address signals: free host, cheap ending, risky words, many hyphens/digits,
   brand word in subdomain, IDN/confusable letters, domain age (new-domain list).
6. Kit fingerprint: known kit file paths, script hashes, and the set of browser APIs
   used, matched against fingerprints learned from the daily phishing feeds.
7. Score: two or more strong signals = Moat's warning page with "Open anyway";
   one = quiet flag in Diagnostics and a sample for the daily test.

## Learning loop (patterns get better every day)

- Daily job: fetch fresh feeds (OpenPhish, Phishing.Database, phishing.army), load
  each page in a sandboxed crawler, extract the signals above and kit fingerprints.
- Learn the weights from that day's phishing pages vs popular sites' sign-in pages.
- Publish the signed weights + fingerprints with the existing 6-hour live update.
- Track catch rate and false alarms every day; fail the job if false alarms rise.

## Live test: what phishing pages actually do (2026-12-18)

70 live OpenPhish pages and 30 real sign-in pages, opened in a locked-down headless
Chrome (throwaway profile, downloads denied, nothing typed). Script:
`.cache/opt/phish/crawl.mjs` (local), rule check `.cache/opt/phish/rule.mjs`.

| Finding | Number |
|---|---|
| Phishing pages that would not open (taken down, bad TLS, or hiding from bots) | 42 of 70 |
| Blocked by Chrome's standard Safe Browsing at first visit | about 17 of 70 |
| Already replaced by Cloudflare's "Suspected Phishing" page | 9 of the 28 that opened |
| Ads, pop-ups, alert boxes, notification asks, clipboard writes on phishing pages | 0 of 28 for every one |
| Password box on first screen (phishing vs real sign-in) | 3 of 28 vs 14 of 29 |
| Free hosting (phishing vs real) | 22 of 28 vs 0 of 29 |
| Most links point at another site (phishing vs real) | 16 of 28 vs 1 of 29 |
| Brand named in title or address, site not that brand's, and free host / cheap ending / links elsewhere | 15 of 19 live phishing caught, 0 of 29 real sign-in pages flagged |

Conclusions:
- Credential phishing does not behave like an ad site. It is quiet and plain, so
  behaviour (pop-ups, redirects, trackers) does not find it. Behaviour does find
  scam and malicious-ad pages, which Moat's pop-up firewall already targets.
- Today's phishing is mostly a lure page (crypto "Trezor Bridge", "Ledger start",
  email "update") on free hosting, with the password step after a click. The check
  must run on the page that claims a brand, not wait for a password box.
- "Sign in with Google/Apple" buttons make body-text brand matching useless (14 of 29
  real pages "claimed" another brand). Use only the title and the address.
- Misses were brands not in Moat's list (Telstra, Cisco) and a hacked site with a
  generic webmail login. Fixes: a much larger brand list, and "password box on a
  site that is neither popular nor visited before" as its own signal.

## Lightening the lists

Public DNS check of a random sample of today's live security list:

| Group | Entries | Domain no longer exists |
|---|---|---|
| Phishing | 154,304 | 55% (327 of 600) |
| Malicious URLs | 623 | 2% |
| Scam | 9,626 | 6% |

Dropping phishing domains that have not existed for 14 days in a row would cut the
phishing list roughly in half. Live domains stay listed: a list blocks before the page
loads, the pattern check only after, so patterns add protection but do not replace
live entries.

## Enterprise layers check (2026-12-18)

| Layer | Verified | Already in Moat | Gap worth building |
|---|---|---|---|
| DNS filtering (NextDNS, Control D, DNSFilter) | NextDNS: NRD, parked, typosquat, CNAME uncloak; NextDNS free 300k queries/mo, Control D $2/endpoint/mo | Chrome CNAME uncloak via DoH (opt-in, first request not blocked), Firefox via dns.resolve | NRD + parked feeds at build time |
| SWG (Zscaler, Palo Alto, Cloudflare) | Product docs read earlier | Popup/redirect firewall, frame-escape guard | Zero-trust read-only mode for unknown sites |
| Managed extension (Ghostery Enterprise) | Policy keys: disableOnboarding, disableUserControl, disableUserAccount, trustedDomains, customFilters; no admin dashboard | managed_schema.json: forceEnabled, lockProtectionToggle, lockFilterGroups, managedFilterGroups, managedCustomBlockedDomains, Athena reporting; no tour on admin install | trustedDomains + customFilters keys; Chrome docs confirm policy-installed extensions keep webRequestBlocking (sync listeners only) |
| Endpoint default-deny (ThreatLocker) | Ringfencing blocks PowerShell child processes and outbound access | Nothing (outside an extension) | ClickFix clipboard guard: commands auto-copied to clipboard (Huntress: `mshta http://...`), Microsoft: campaigns hit thousands of devices daily |

## Vendor web-security study (2026-12-18)

| Vendor | Web-security approach (sources read) | Idea for Moat |
|---|---|---|
| ThreatLocker | Default-deny: app allowlisting, ringfencing (no PowerShell child processes, no outbound), Web Control module (CRN 2025) with an extension that shows blocked sites and lets users *request access* | "Ask to allow" on a warning page instead of a silent block; IT approves via Athena |
| Huntress | Managed SOC; AiTM guide: proxy sign-in page relays password + MFA, steals session token; detection = ITDR (impossible travel, new token from proxy IPs), phishing-resistant MFA, URL checks | Warn when a Microsoft/Google sign-in form is served from a non-official host (proxy kits copy the real page, so brand-claim on title catches them) |
| SentinelOne | Endpoint/mobile EDR; mobile blocks known + emerging phishing URLs in real time; no standalone browser product found | Nothing new beyond real-time URL reputation |
| Palo Alto | Advanced URL Filtering: local + cloud ML categorises never-seen URLs inline in ms; catches QR phishing, fake MFA portals made minutes before use, per-device cloaking, JS redirect chains; "continue" and "override" response pages | Local first-pass model in Moat, cloud only for unknowns; "Continue" interstitial for medium risk |
| Cloudflare | Gateway categories (new/newly seen domains); Browser Isolation per policy: copy, paste, download, upload, printing, keyboard; keyboard "Allow read-only actions" beta (2026-11-04) blocks typing, keeps find/copy/zoom; email link isolation; abuse team puts "Suspected Phishing" page on its own hosting (seen on 9 of 28 live phishing pages) | Read-only mode on risky unknown sites = block typing into password/card fields only, keep reading |

## Browsers, CDNs and big platforms (2026-12-18)

| Who | How they protect users | Lesson for Moat |
|---|---|---|
| Chrome | Safe Browsing: local hash-prefix list plus real-time check through a privacy proxy; Chrome 137 runs on-device Gemini Nano only when a page shows scam triggers (keyboard lock API, full-screen takeover); "average malicious site exists for less than 10 minutes" | Cheap triggers first, heavy check only when triggered; never send full URLs |
| Edge | Scareware blocker: local ML checks full-screen pages against known scam samples, no cloud | Full-screen + keyboard lock on an unknown site = stop and show block page |
| Safari / Apple | Fraudulent Website Warning, pop-up blocking, password reuse and leak warnings checked locally first, AutoFill only on the real domain | Local-first checks; typing a password where no saved login exists is a signal |
| Firefox | Safe Browsing lists stored locally | Same list approach Moat already uses |
| Brave | Shields with adblock-rust, uBO-syntax lists, CNAME uncloaking | Moat already mirrors this layer |
| Cloudflare | Abuse team puts "Suspected Phishing" page on its own hosting; new-domain categories; isolation with typing-off, read-only actions | Read-only typing lock; new-domain feed |
| Akamai | Client-side protection for site owners: inventories scripts on payment pages, alerts on skimming | Card-form guard idea: a third-party script reading card fields on checkout |
| Palo Alto | Inline ML categorises never-seen URLs in ms; "continue" and "override" response pages | Three-level verdict: block, Continue, Ask |

## Executable plan (awaiting "start")

| Phase | Build | Measure |
|---|---|---|
| 0 | Daily scorecard: OpenPhish catch rate + false alarms on 500 crawled normal pages | Baseline numbers |
| 1 | Page-behaviour guards: ClickFix clipboard, scareware (keyboard lock / full-screen on unknown site), notification ask on unknown site | Live ClickFix / scam pages caught, 0 false alarms on normal set |
| 2 | Sign-in protection: brand-claim check on password pages, read-only typing lock on flagged pages | Catch rate on phishing crawl, false alarms on sign-in set |
| 3 | Lighter lists: new + parked domain feeds, prune domains dead 14 days | List size, catch rate unchanged |
| 4 | Less friction: block / Continue / Ask levels, breakage bisect tool | Reports per 1k sites |
| 5 | Later: private hash-prefix lookup for unknown sites, worker sleep | Memory, privacy |

## Cloudflare capabilities for Moat (2026-12-18)

| Capability | What it gives | Cost / limits | Use in Moat |
|---|---|---|---|
| 1.1.1.2 security DoH (`security.cloudflare-dns.com/dns-query`) | Returns 0.0.0.0 for malware + phishing domains; our test: 196/278 live phishing, 4/492 normal | Free, no key; Cloudflare sees user IP + domain | Real-time check for unknown sites only. Use wireformat: JSON format "has no formal RFC" and had breaking changes 2026-07-28 |
| Radar domain ranking (top 1M buckets, weekly) | Popular-domain list from 1.1.1.1 traffic | Free API, CC BY-NC 4.0 | Skip the check for top sites: less friction, less data sent |
| Radar URL Scanner API | Verdicts, phishing type, screenshot/DOM/favicon hashes, similar-site search | Free account token; default scans are Public | Crawler second opinion and finding clones of a kit (same DOM hash); never from the user's browser |
| Brand Protection url-info / Intel APIs | Phishing verdict and domain category per URL | Account; some paid | Daily build cross-check only |
| ODoH target `odoh.cloudflare-dns.com` | Hides user IP from the resolver via a separate proxy | Needs a non-Cloudflare proxy; RFC experimental | Later: private version of the check |
| OHTTP Relay / Gateway | Double-blind requests | Relay closed beta; Gateway paid add-on | Later: private lookups to Moat's own worker |
| Gateway per-user DoH token (Zero Trust) | Admin-set DNS policies, categories, new-domain blocking | Free tier for small teams | Enterprise mode: Moat uses the org's Gateway endpoint |
| Categorization feedback (radar.cloudflare.com) | Report wrong verdicts | Free, anonymous | Link from Moat's block page for false alarms |
| Workers + KV (already used) | Report worker, live lists | Existing | Serve daily new/parked-domain delta |
| Known abuse hosts (pages.dev, workers.dev, trycloudflare.com) | Free hosting heavily used by phishing kits | n/a | Treat as a risk signal, not a block |

## Brand-name blind spots (2026-12-19)

Cause of the Meta kit miss: Facebook brand entry knows only "facebook"; the kit says "Meta Business Help Centre" / "Meta Agency Partner Program". Same pattern found in other live misses:

| Pattern | Example in our crawl | Fix |
|---|---|---|
| Parent or program name not in the brand list | Meta Business (8 pages), PUBG Mobile (1) | Add sub-brand and program names per brand |
| Brand only in page text, not title or host | "Welcome to Telstra Plus" on typedream.app (6 pages match "telstra" in text, 0 normal) | Also read the first visible heading/text |
| Top-10 brand missing entirely | ChatGPT/OpenAI (Check Point Q2 2026 top 10), X/Twitter, TikTok | Add brands |
| Short names skipped by eval's 4-letter floor | DHL, UPS, USPS, IRS | Whole-word match for short names |
| No brand at all | "Document Access Verification" | Covered by login-title + risky host, not brand list |

Candidate keywords tested on 459 normal pages: none matched a non-owner page (Microsoft 365 / Azure only matched Microsoft's own sites). Sample is small: needs a bigger normal set before shipping.

## Phase 0 baseline (2026-12-19, Moat 0.11.399)

`npm run phish:scorecard`: Chrome's own rule matcher, built extension, signed live lists.

| Measure | Result |
|---|---|
| OpenPhish feed, stopped | 261 of 300 (87%), all by the security lists |
| Tranco top 1,000, stopped by a security list | 0 |
| Missed (zero-day set) | 39, mostly netlify.app and blogspot.com pages, a few short links (u.to) |

The 87% is mostly list speed: the live phishing list takes Phishing Army, which takes OpenPhish.
The 13% on 2026-12-18 came from an offline check of the published list file, a different
method; why the two differ this much is not yet explained, and this scorecard replaces it. Phases 1-2 are judged on the missed set and on false alarms.

## Phase 3 result (2026-12-19)

| Measure | Result |
|---|---|
| Hosts in the published security lists | 164,311 |
| Dead in DNS today (NXDOMAIN) | 69,535 (42%); phishing 69,210 of 153,826 (45%) |
| No answer (kept as they are) | 11,692 |
| Time for the whole check | 92 s at 200 lookups at once |
| Fresh OpenPhish hosts in the list that look dead | 0 of 12 |

Hosts dead for 14 days in a row leave the published list (`scripts/lib/deadDomains.mjs`), so the
phishing list should settle near half its size two weeks after this ships. Newly registered
domains were already covered: the daily lookalike list reads HaGeZi's NRD feed.

## List age decides the catch rate (2026-12-26, Moat 0.11.410)

`npm run phish:scorecard`: 295 of 300 OpenPhish addresses stopped (98.3%), 0 of 1,000 popular sites. That
number flatters Moat: Phishing Army lists OpenPhish and Phishunt among its own sources. So today's OpenPhish
hosts (254) were matched against older copies of `live/security-domains.json` from git:

| Age of Moat's list | OpenPhish hosts it knows |
|---|---|
| 1 h | 98% |
| 10 h | 57% |
| 21 h | 16% |
| 33 h and older | 11-13% |

This probably explains the 13% of 2026-12-18 against the 87% of 2026-12-19: a list of a different age.
One day's feed, matched offline by host; repeat over several days before quoting it.

Where the hours go: Phishing Army says its list expires after 4 h; the daily job is set to every 2 h (since
0.11.410) but ran at 18:51, 06:17 and 14:57 UTC on 25-26 December, and GitHub documents that scheduled
runs can be delayed or dropped; the extension fetches every 6 h (`PERIOD_MINUTES`).

Of the 214 hosts the 21 h old list missed, 16 name one of Moat's 50 brands and 10 would get the sign-in card
from the address alone (page titles, which also count, were not tested). 58 are on pages.dev, mostly with
random names. More brands in the address check can't close this gap.

What others do about unseen pages: Push Security ties a password to its real site and stops it being typed
elsewhere, checked on the device with a shortened salted hash. Chrome does the same for managed accounts.
PhishLang's local model needs a separate program and up to 2.5 GB of disk, so it doesn't fit an extension.
AV-Comparatives, November 2026 (250 addresses): Chrome 71%, Malwarebytes 77%, Norton and Avast 94%.

Sources: pushsecurity.com/blog/detecting-and-blocking-phishing-attacks-in-the-browser,
support.google.com/chrome/a/answer/9696707, arXiv 2408.05667,
av-comparatives.org/wp-content/uploads/2026/11/phishing_comp_Q4-2026.pdf

## How security companies handle the unseen page (2026-12-26)

From the vendors' own documents, so their claims, not independent results.

| Company | Method | Where it runs |
|---|---|---|
| Palo Alto | Database first; models on the firewall read the page; suspicious pages go to cloud deep learning. Default advice: block sites registered in the last 32 days and sites nobody has categorised. Separately, checks a typed company user name and password against a bloom filter and blocks or warns by site category | Firewall + cloud |
| Unit 42 (Palo Alto) | Finds domains bought in bulk from certificate logs and passive DNS, 300+ features, on average 34 days before vendors on VirusTotal | Cloud |
| Check Point | Clicking into a form field starts the scan; the gateway sends the page parts to a cloud model | Gateway + cloud |
| Google Chrome | Local list refreshed every 30-60 min, then a live check with a partial hash through a relay that hides the IP. Says most unsafe sites live under 10 min | Browser + cloud |
| Malwarebytes Browser Guard | Page patterns (free hosting + password box + lookalike address, favicon copies), rules refreshed every 30 min | Extension |
| Netcraft | Risk score for unseen sites (new domain, odd port, bare IP); user reports; blocks card and password data leaving for a bad site | Extension + cloud |
| Push Security | Password tied to its real site, salted short hash | Extension |

Test on the 214 OpenPhish hosts a 21 h old Moat list missed (HaGeZi registration lists, 1-35 days):

| Group | Hosts |
|---|---|
| Free hosting Moat already knows | 97 (45%) |
| Domain registered in the last 35 days | 27 (13%) |
| Neither | 90 (42%) |

So "new domain = risky" alone adds little here. What covers all three groups is the moment a password is typed
on a site the person has never used. False alarms of that rule are not measured yet.

Sources: docs.paloaltonetworks.com/advanced-url-filtering (how-url-filtering-works, url-categories,
credential-phishing-prevention), unit42.paloaltonetworks.com/detecting-malicious-stockpiled-domains,
sc1.checkpoint.com R82 Zero Phishing, security.googleblog.com/2024/03/blog-post.html,
malwarebytes.com/blog/inside-malwarebytes/2026/02 (Manifest v3), netcraft.com/apps/browser
