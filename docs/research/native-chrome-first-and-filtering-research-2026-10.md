# Let Chrome do the heavy lifting, then Moat fills the gaps (2026-10-30)

Companion to [blocking-strength-accuracy-and-platforms-2026-10.md](blocking-strength-accuracy-and-platforms-2026-10.md)
and [enterprise-web-control-landscape.md](enterprise-web-control-landscape.md). Claims marked
*(verify)* need a primary check before code depends on them.

## 1. The idea

Chrome already ships protections that run natively, cost Moat no CPU, and are tested on
billions of installs. Moat should switch on, or point people to, the ones that never break
sites. It should not repeat work Chrome already does, and should spend its own rules and
scripts only on what Chrome leaves open.

What Moat uses from Chrome today (`src/background/privacySettings.ts`): the WebRTC IP
policy, the third-party cookie switch (opt-in), the Firefox-only fingerprinting switches,
and GPC. It uses none of the settings below.

## 2. Chrome features, and what each leaves for Moat

| Chrome does | Can an extension control it? | What's left for Moat |
|---|---|---|
| **Safe Browsing** blocks phishing and malware from Google's own crawl. Enhanced mode checks in real time. | `privacy.services.safeBrowsingEnabled` can be **read**. An extension may only turn it off, never on. | Show "Safe Browsing is off" in Security's Safety check with a button to `chrome://settings/security`, and recommend Enhanced. Moat's daily scam lists stay as the second net for fresh scams Google hasn't listed yet. |
| **HTTPS by default.** "Always use secure connections" turns on for everyone in Chrome 154 (October 2026), after Enhanced Safe Browsing users in Chrome 147. | User setting only | Nothing. Don't add HTTPS-upgrade rules. |
| **Pop-up blocker** blocks pop-ups opened without a click. | `contentSettings.popups`, per site | Moat's guard only needs the gap Chrome leaves: pop-ups and pop-unders that hijack a real click, and tab-under redirects. For a site the user marks as bad, `contentSettings.popups` set to block may handle it natively *(verify whether it also stops click-opened pop-ups)*. |
| **Heavy ad intervention** unloads an ad with no user interaction once it uses 4 MB of network, 15 s of CPU in any 30 s, or 60 s of CPU in total ([Chrome](https://developer.chrome.com/docs/web-platform/heavy-ads-intervention)). | Always on | Nothing. It covers the worst ads Moat's lists miss. |
| **Link auditing pings** (`<a ping>`) | `privacy.websites.hyperlinkAuditingEnabled`, can set false | Turn it off while Moat is on and clear it when Moat is off. It never breaks a page, and it replaces a network rule. |
| **Topics, Protected Audience (Fledge), Attribution Reporting** | `topicsEnabled`, `fledgeEnabled`, `adMeasurementEnabled`, extensions may only disable | Turn all three off. Google is retiring these APIs ([Search Engine Land](https://searchengineland.com/google-officially-shuts-down-privacy-sandbox-463561)), so this costs nothing and covers versions that still have them. |
| **Secure DNS (DoH)** with a custom provider | Not by extensions. Enterprise policy only. | Router-style whole-domain blocking for all of Chrome at zero Moat cost, if the user picks a blocking resolver. Onboarding can suggest it when someone says they don't block on their router. |
| **declarativeNetRequest** is Chrome's own native matcher | Moat already uses it | Keep moving work from scripts into rules wherever a rule can do it. |
| **Third-party cookies:** Chrome kept them | `thirdPartyCookiesAllowed` | The browser-wide switch broke sign-ins in the field (2026-10-14). Keep it opt-in and keep the per-tracker cookie guard as the default. |

Not worth touching: `networkPredictionEnabled` (turning it off slows every page),
`referrersEnabled` (breaks sites; Chrome's default referrer policy already trims to the
origin), `doNotTrackEnabled` (GPC replaced it).

**Rule for any browser-wide switch:** it must never break a site, because Moat's pause
can't undo a browser-wide setting for one site. That's what went wrong with the cookie
switch. Every row above that Moat sets passes this test.

## 3. Safari, in more depth

- **How it blocks.** A content blocker is a JSON list of trigger and action rules. The
  actions are block, block cookies, hide with a CSS selector, and ignore earlier rules.
  Safari compiles the list to bytecode and runs it for each request in the network process.
  The blocker never sees which pages you visit
  ([InfoQ](https://www.infoq.com/articles/safari-content-blockers), [WebKit](https://webkit.org/blog/3476/content-blockers-first-look/)).
  Moat's DNR design is the Chrome equivalent, and "Moat never sees your traffic" is the same
  promise.
- **Intelligent Tracking Prevention.** Since Safari 14, cookies from CNAME-cloaked
  third-party responses are capped at 7 days, the same cap as cookies written by script.
  Domains that bounce visitors through many sites get their cookies forced to
  SameSite=Strict ([PortSwigger](https://portswigger.net/daily-swig/apples-safari-browser-blocks-cname-cloaking-in-big-sur-privacy-boost)).
  The lesson is to limit what a tracker can keep, not only to block it. Moat's tracker-cookie
  guard already works this way.
- **Advanced Fingerprinting Protection** is on for all browsing in Safari 26. It adds noise
  only for scripts on Apple's known-fingerprinter list
  ([ppc.land](https://ppc.land/safari-26-tracking-changes-to-impact-marketing-measurement/)).
  It's the same lesson as the Cloudflare loop: target known bad scripts, never every page.
- **Safari Web Extensions** support declarativeNetRequest, with up to 30,000 dynamic and
  session rules combined. Header changes are reportedly limited and can fail silently
  ([MDN](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/declarativeNetRequest/MAX_NUMBER_OF_DYNAMIC_AND_SESSION_RULES);
  header claim from a forum, *(verify)*). A Safari port needs a pass over Moat's
  header-changing rules (GPC, Referer fixes).

## 4. DuckDuckGo, in more depth

- **Tracker Radar** is a dataset, not a block list. A Puppeteer crawler visits top sites and
  records every third party's prevalence, owner, fingerprinting use, cookies and
  performance. DuckDuckGo builds its block list from it
  ([Spread Privacy](https://spreadprivacy.com/duckduckgo-tracker-radar/)). The licence is
  reported as **CC BY-NC-SA** *(verify)*, so check before Moat ships any of it.
- **Protections beyond blocking:** surrogate scripts so pages that need a blocked tracker
  still work (Moat has these as `redirect-resources`), AMP pages swapped for the publisher's
  own, tracking parameters removed from links, referrer trimming, social embeds that load
  on click, and Google sign-in pop-ups blocked on sites Google doesn't own
  ([comparison](https://duckduckgo.com/compare-privacy)).
- **Gaps against Moat:** AMP replacement and blocking Google sign-in pop-ups on
  non-Google sites. Both are small, and the second fits Moat's pop-up firewall.

## 5. What security teams and companies use

How companies stop staff reaching bad sites, and what Moat can borrow. The architecture
detail is in [enterprise-web-control-landscape.md](enterprise-web-control-landscape.md).

1. **Block newly registered domains.** Palo Alto's Unit 42 found that over 70% of newly
   registered domains were suspicious, not safe for work, or malicious, and only 8.4% could
   be confirmed benign. They advise blocking them for 32 days
   ([The Register](https://www.theregister.com/2019/08/21/palo_alto_domain_blocking/),
   [Unit 42](https://unit42.paloaltonetworks.com/newly-registered-domains-malicious-abuse-by-bad-actors/)).
   One study DNSFilter cites found a third of phishing pages gone within 24 hours
   ([DNSFilter](https://dnsfilter.com/blog/risks-and-dangers-of-new-domains)). **For Moat:** an
   opt-in "warn before opening very new sites" using a daily newly-registered-domain list,
   checked in the worker on top-level navigations only. That's one lookup per page, not a
   DNR rule per domain. Warn, don't block, because false positives are real.
2. **Protective DNS and response policy zones.** Companies push threat feeds (Spamhaus,
   Quad9, oisd) into their resolver, which rewrites answers for bad domains
   ([ISC](https://www.isc.org/docs/RPZ-webinar7.ppt.pdf)). **For Moat:** this is the Secure DNS row in
   section 2, plus the Android DNS-only VPN plan.
3. **Audit mode before blocking.** Microsoft Defender network protection and Chrome
   Enterprise Premium both offer a log-only mode before a rule blocks. **For Moat:** run
   new risky rule sets in log-only mode in our own crawler, never on users' machines, and
   promote them once breakage is zero. It's the breakage canary from the companion doc.
4. **Category feeds** (gambling, adult and so on) are licensed databases. Moat has none, and
   it isn't Moat's job. Skip.
5. **Chrome's own enterprise URL blocklist is capped at 1,000 entries,** because Chrome
   checks it on every navigation
   ([Chrome Enterprise](https://chromeenterprise.google/policies/url-blocklist/)). DNR has no
   such cost, which is why Moat's network side is already better than the managed policy.
6. **Chrome policies for organisations using Moat.** Document a recommended set next to
   Moat's managed settings in `docs/enterprise.md`: Enhanced Safe Browsing, HTTPS-only,
   Secure DNS with a filtering resolver, Moat force-installed, and download restrictions.
   *(Verify each policy name against chromeenterprise.google before publishing.)*

## 6. Research worth reading

- **Snyder, Vastel, Livshits, "Who Filters the Filters" (SIGMETRICS 2020).** On 10,000
  sites, 90.16% of EasyList's blocking rules never did anything. A trimmed list kept 99% of
  coverage and was 62.5% faster on desktop
  ([paper](https://www.doc.ic.ac.uk/~livshits/papers/pdf/sigmetrics20.pdf)). A 2025 PoPETs
  study found only 7% of regional-list rules effective
  ([PoPETs 2025](https://crysp.petsymposium.org/popets/2025/popets-2025-0063.pdf)). **For Moat:** our own
  crawler can count which rules ever match and prune dead ones. That frees rule budget for
  router-style blocking (see `dead-rule-pruning-feasibility.md`).
- **AdGraph (2018) and WebGraph (USENIX 2022).** These build a graph of a page's HTML,
  network and scripts and classify ads and trackers from it. AdGraph matched filter-list
  labels with 95.33% accuracy. WebGraph classifies by behaviour (storing or sharing an ID),
  which cut evasion from near-perfect to about 8%. Filter lists can take up to 3 months to
  catch a new tracker ([WebGraph](https://www.umariqbal.com/papers/webgraph-usenix2022.pdf)).
  **For Moat:** run a behaviour classifier in CI over a crawl to find new tracker domains
  for the daily list, with a person reviewing the result. Nothing runs on users' machines.
- **Google Safe Browsing v5.** A local hash-prefix database plus real-time checks, with
  user IPs hidden behind Oblivious HTTP
  ([Google](https://developers.google.com/safe-browsing/reference/Local.Database)). Chrome
  already does this, so Moat shouldn't rebuild it. It's a good model if Moat ever needs a
  private lookup on mobile.
- **Tor Browser design** (see the 2026-09 Tor doc): uniformity over randomization, no
  extensions.

## 7. Suggested next steps, smallest first

1. Turn off link pings, Topics, Fledge and ad measurement while Moat is on, and clear them
   when it's off. One change in `privacySettings.ts`, with a test.
2. Read Safe Browsing's state and show it in the Safety check.
3. The Cloudflare guard fix (waiting on the user).
4. A crawler that counts rule matches, to prune dead rules and test for breakage.
5. Opt-in warning for newly registered domains.
6. Onboarding: suggest Secure DNS with a blocking resolver to people who don't block on
   their router.

## Sources

- [Chrome privacy API](https://developer.chrome.com/docs/extensions/reference/api/privacy)
- [Chrome heavy ad intervention](https://developer.chrome.com/docs/web-platform/heavy-ads-intervention)
- [HTTPS by default in Chrome (Google, Oct 2025)](https://security.googleblog.com/2025/10), [CyberInsider](https://cyberinsider.com/chrome-will-default-to-https-for-all-public-sites-starting-october-2026/)
- [Privacy Sandbox retired (Search Engine Land)](https://searchengineland.com/google-officially-shuts-down-privacy-sandbox-463561)
- [Chrome Enterprise URLBlocklist](https://chromeenterprise.google/policies/url-blocklist/)
- [InfoQ: Safari content blockers](https://www.infoq.com/articles/safari-content-blockers)
- [WebKit: content blockers](https://webkit.org/blog/3476/content-blockers-first-look/)
- [PortSwigger: Safari CNAME cloaking defence](https://portswigger.net/daily-swig/apples-safari-browser-blocks-cname-cloaking-in-big-sur-privacy-boost)
- [Safari 26 tracking changes](https://ppc.land/safari-26-tracking-changes-to-impact-marketing-measurement/)
- [MDN: DNR dynamic and session rule limit](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/declarativeNetRequest/MAX_NUMBER_OF_DYNAMIC_AND_SESSION_RULES)
- [DuckDuckGo Tracker Radar](https://spreadprivacy.com/duckduckgo-tracker-radar/), [DuckDuckGo compare privacy](https://duckduckgo.com/compare-privacy)
- [Unit 42: newly registered domains](https://unit42.paloaltonetworks.com/newly-registered-domains-malicious-abuse-by-bad-actors/), [The Register](https://www.theregister.com/2019/08/21/palo_alto_domain_blocking/), [DNSFilter](https://dnsfilter.com/blog/risks-and-dangers-of-new-domains)
- [ISC: response policy zones](https://www.isc.org/docs/RPZ-webinar7.ppt.pdf)
- [Who Filters the Filters (SIGMETRICS 2020)](https://www.doc.ic.ac.uk/~livshits/papers/pdf/sigmetrics20.pdf), [PoPETs 2025 regional lists](https://crysp.petsymposium.org/popets/2025/popets-2025-0063.pdf)
- [WebGraph (USENIX 2022)](https://www.umariqbal.com/papers/webgraph-usenix2022.pdf), [AdGraph](https://cs.paperswithcode.com/paper/adgraph-a-machine-learning-approach-to)
- [Google Safe Browsing v5 local database](https://developers.google.com/safe-browsing/reference/Local.Database)
