# Third-party notices

Moat -- a quiet ad blocker and popup/redirect firewall for Chrome and Firefox.
Copyright (C) 2026 Samuelabhinav37. Licensed under the GNU General Public
License v3.0; the full text is in [LICENSE](LICENSE).

Moat's own code is [GPL-3.0](LICENSE). This file lists every third-party
license and data source bundled into the distributed extension, per each
license's own terms. See `README.md`'s "Licensing note" for the plain-English
summary and where each one is used in the code.

This file ships inside the built extension package (`chrome.zip`/`firefox.zip`),
not just the source repository, so the terms travel with every copy that's
actually distributed.

---

## AdGuard filter lists and `$redirect` resources -- GPL-3.0-only

Source: [AdguardTeam/AdguardFilters](https://github.com/AdguardTeam/AdguardFilters),
distributed via the `@adguard/dnr-rulesets` and `@adguard/scriptlets` npm
packages (both `GPL-3.0-only`/`GPL-3.0`). Compiled into `rules/dnr/*.json` by
`scripts/update-filters.mjs`. GPL-3.0 is compatible with Moat's own license by
design -- the combined work is distributed under the same terms, in full, as
`LICENSE` in this repository.

## uBlock Origin cosmetic filters ("Annoyances - others") -- GPL-3.0

Source: [uBlockOrigin/uAssets](https://github.com/uBlockOrigin/uAssets)
(`annoyances-others.txt`), GPL-3.0. Parsed for cosmetic (element-hiding) rules
only by `scripts/update-cosmetics.mjs`. Same compatibility as above.

The pop-up guard's site list (`rules/dnr/popup-sites.json`) is read from the
domains of `nowoif`-style rules in uAssets `filters.txt` and `filters-<year>.txt`, and of
`prevent-window-open` rules in AdGuard Base and Popups filters (plain text from the
AdguardTeam/FiltersRegistry repository), by `scripts/lib/popupSites.mjs`. Same licenses as above.

The site fixes (`scriptlets/s*.js`, built from `rules/dnr/scriptlet-rules.json`) are the
scriptlet rules (`##+js(...)` and `#%#//scriptlet(...)`) from the same uAssets and AdGuard files
plus uAssets `quick-fixes.txt` and `unbreak.txt`, read by `scripts/lib/scriptletRules.mjs`.
The functions they call are `@adguard/scriptlets`' own code. Same licenses as above.

## HaGeZi DNS Blocklists ("Fake") -- GPL-3.0

Source: [hagezi/dns-blocklists](https://github.com/hagezi/dns-blocklists)
(`wildcard/fake-onlydomains.txt`), GPL-3.0. A list of fake shops, fake
streaming sites, subscription traps and similar scams, updated several times
a day. Fetched and
compiled into `rules/dnr/ruleset_scam-blocklist.json` by
`scripts/update-filters.mjs`, under the existing "Scam" Filter Lists toggle
alongside AdGuard's own Scam Blocklist. Same compatibility as the AdGuard
entry above.

## HaGeZi newly registered domains -- GPL-3.0

Source: [hagezi/nrd](https://github.com/hagezi/nrd) (`domains/nrd7.txt`,
based on Stamus Labs data), GPL-3.0. Domains registered in the last week.
`scripts/update-live-lookalikes.mjs` keeps only the names that imitate a
brand and publishes them daily as `live/lookalike-domains.json`, which Moat
warns about before they load.

## BadWebsiteBlocklist -- CC0-1.0

Source: [popcar2/BadWebsiteBlocklist](https://github.com/popcar2/BadWebsiteBlocklist)
(`uBlacklist.txt`), CC0-1.0. AI-written and ad-farm articles and fake
download sites. `scripts/update-live-search-slop.mjs` keeps the whole-site
entries and publishes them daily as `live/search-slop-domains.json` (and
`rules/seo-spam-domains.json` in each release) for "Hide low-quality search
results".

## uBlock-Origin-dev-filter -- Unlicense

Source: [quenhus/uBlock-Origin-dev-filter](https://github.com/quenhus/uBlock-Origin-dev-filter)
(`data/*_copycats.txt`, `data/seo_spam.txt`), Unlicense. Copycats of Stack
Overflow, GitHub, npm and Wikipedia, in the same list as the entry above.

## oisd small -- GPL-3.0

Source: [sjhgvr/oisd](https://github.com/sjhgvr/oisd) (`small.oisd.nl`), GPL-3.0.
A community-maintained aggregate of dozens of independent ad/tracker/malware
source lists. Fetched and parsed for plain domain-block entries only
(`||domain^`, no exceptions/regex/cosmetic rules) into
`rules/dnr/ruleset_oisd*.json` by `scripts/update-filters.mjs`, under its own
"Community blocklist" Filter Lists toggle. Same compatibility as the AdGuard
entry above.

## Peter Lowe's Ad and tracking server list -- no stated redistribution license

Source: [pgl.yoyo.org](https://pgl.yoyo.org/adservers/), maintained by Peter
Lowe since 2003. The site does not publish an explicit redistribution
license for the list itself; it is, by long-standing convention, one of the
internet's most widely redistributed ad-server lists, bundled as-is by
numerous other ad/tracker blockers (pfBlockerNG, AdGuard Home, Pi-hole
third-party list directories, among others), with attribution to the
maintainer requested and given here. Fetched and compiled into
`rules/dnr/ruleset_peter-lowe.json` by `scripts/update-filters.mjs`, under
the existing "Tracking Protection" Filter Lists toggle alongside AdGuard's
own Tracking protection filter.

## Ghostery TrackerDB -- CC-BY-NC-SA-4.0 (NON-COMMERCIAL)

Source: [ghostery/trackerdb](https://github.com/ghostery/trackerdb), via the
`@ghostery/trackerdb` npm package, licensed
**Creative Commons Attribution-NonCommercial-ShareAlike 4.0**
(https://creativecommons.org/licenses/by-nc-sa/4.0/). Copyright 2017 Ghostery
GmbH. Used only to attribute a blocked domain to the company operating it
(`rules/dnr/rule-companies.json`, `rules/dnr/company-info.json`, the
Trackers/"By company" UI) -- informational only, no code from this package
ships.

**This license term is load-bearing and does not travel with a relicense of
Moat itself:** "NonCommercial" means not primarily intended for or directed
toward commercial advantage or monetary compensation. Moat's use is
compliant today because Moat has no ads, no paid tier, no sale, and no
monetary compensation tied to distribution. If that ever changes -- a paid
version, a sponsorship tied to the extension, selling the project, bundling
it with a commercial product -- this data source must be dropped or replaced
first, or a separate commercial license obtained directly from Ghostery.

## Consent-O-Matic -- MIT

Source: [cavi-au/Consent-O-Matic](https://github.com/cavi-au/Consent-O-Matic).
Two separate uses, both under the MIT terms below:

1. **Vendored rule data** (`rules/dnr/consent-rules.json`, via
   `scripts/vendor-consent-rules.mjs`) -- their `Rules.json`, used as-is.
2. **Ported interpreter** (`src/content/consent/*.ts`) -- Moat's own
   from-scratch TypeScript implementation of the same declarative
   action/matcher vocabulary their extension defines, not a copy of their
   source files. Written independently against their public rule schema.

```
MIT License

Copyright (c) 2019,2020,2021,2022 Janus Bager Kristensen and Rolf Bagge,
CAVI - Center for Advanced Visualization and Interaction, Aarhus University

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## AdGuard CNAME-cloaked trackers list -- MIT

Source: [AdguardTeam/cname-trackers](https://github.com/AdguardTeam/cname-trackers)
(`data/combined_original_trackers_justdomains.txt`), vendored by `scripts/vendor-cname-list.mjs`
into `rules/dnr/cname-cloak-destinations.json`, with the last good copy committed at
`rules/cname-cloak-destinations.json`.

```
Copyright 2021 Adguard Software Ltd

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

## NextDNS CNAME-cloaking destination list -- MIT

Source: [nextdns/cname-cloaking-blocklist](https://github.com/nextdns/cname-cloaking-blocklist).
Moat used this list until 0.11.129. The upstream repo stopped resolving on 2026-09-25. Two of its
domains that AdGuard's list doesn't carry (`hs.eloqua.com`, `k.madmetrics.com`) are still
merged in by `scripts/vendor-cname-list.mjs`, so its license stays below.

```
MIT License

Copyright (c) 2022 NextDNS

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Dark Reader -- MIT

Source: [darkreader/darkreader](https://github.com/darkreader/darkreader), the
`darkreader` npm package, bundled into `dark-mode.js`: it works out the dark
colours when "Dark mode" is on. The Wikipedia entries in
`src/content/darkFixes.ts` come from its list of site fixes.

```
MIT License

Copyright (c) 2026 Dark Reader Ltd.

All rights reserved.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## IANA time zone database -- public domain

Source: [data.iana.org/time-zones](https://data.iana.org/time-zones/tzdb/)
(`zone.tab` and `backward`). The place of each time zone, to the nearest degree,
in `src/shared/timeZonePlaces.ts`: dark mode's Auto works out sunset from it.

## webextension-polyfill -- MPL-2.0

Source: [mozilla/webextension-polyfill](https://github.com/mozilla/webextension-polyfill),
Mozilla Public License 2.0. Used unmodified as a runtime dependency
(`node_modules/webextension-polyfill`, bundled into every entry point at
build time). MPL-2.0 is file-level copyleft and does not require the rest of
this repository to be relicensed; the polyfill's own license text travels
with its source file per MPL-2.0 Section 3.1, satisfied by linking to the
upstream repository above and keeping the dependency unmodified.

## Simple Icons -- CC0-1.0

Source: [simple-icons/simple-icons](https://github.com/simple-icons/simple-icons) 16.33.0,
CC0 1.0 Universal. The path data for the YouTube, Instagram, Cloudflare, Meta,
TikTok, X, Google, Firefox, GitHub and Have I Been Pwned marks in
`src/options/brandIcons.ts` comes from this package. The Settings page shows each
mark unaltered, only beside the name of the site, service or tracker company it
stands for, to say which site a setting acts on, who receives data, or which
company tried to track you. Moat is not affiliated with or endorsed by any of them. All
product names, logos and trademarks are the property of their respective owners.

## Privacy Badger data -- GPL-3.0

Source: [EFForg/privacybadger](https://github.com/EFForg/privacybadger)
(Electronic Frontier Foundation), GPL-3.0. Moat uses its list of sites where
the Global Privacy Control signal breaks checkout or booking
(`src/data/pbconfig.json` `sitefixes.gpc`, in `src/shared/gpcSiteFixes.ts`),
and follows its approach of leaving localhost alone (`data/dnr/ignore.json`).
Its cookie-blocked tracker list and company site groups (`seed.json`,
`multiDomainFirstParties`), its crawler's tracker list, yellowlist, site fixes
and embed domains (`pbconfig.json`, `socialwidgets.json`) are vendored into `rules/privacy-badger.json` by
`scripts/vendor-privacy-badger.mjs` and build the Tracker cookies list and
`ruleset_pb-trackers` (`scripts/lib/pbTrackerRules.mjs`); the company site
groups also build `ruleset_same-company` (`scripts/lib/sameCompanyRules.mjs`),
which leaves a tracker alone on its own company's sites; the
script-cookie guard (`src/content/cookieClobber.ts`) follows its
`clobbercookie.js`. The wrapped-link skip and Google click-ping rules
(`scripts/lib/linkRules.mjs`) follow its `data/dnr/bypass_redirects.json` and
`data/dnr/gen204.json` (mv3-chrome branch), and the Gmail and Docs link
cleaner (`src/content/googleLinkCleaner.ts`) its `js/firstparties/google.js`.

## Chrome UX Report -- CC BY 4.0

Source: [Chrome UX Report](https://developer.chrome.com/docs/crux/methodology) by
Google, Creative Commons Attribution 4.0 International. `rules/popular-sites.bin`
is made from its list of the most visited sites (the first 500,000, turned into
32-bit hashes by `scripts/update-popular-sites.mjs`), read from the monthly copy at
[zakird/crux-top-lists](https://github.com/zakird/crux-top-lists).

## Fonts -- SIL Open Font License 1.1

Marcellus (Copyright 2012 Brian J. Bonislawsky, Astigmatic), used for the
wordmark, is bundled in `src/ui/fonts/` with its licence
(`OFL-marcellus.txt`), from Google Fonts.
