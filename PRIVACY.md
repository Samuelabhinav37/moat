# Privacy Policy

**In four lines:**

- **What Moat reads:** page content on sites you visit, entirely on your
  device, to block ads/trackers/popups and hide ad elements.
- **Where it goes:** nowhere. Moat has no account, no analytics and no
  crash reporting. Its developer receives nothing about you, except a
  problem report you choose to send, shown to you in full before you
  press Send.
- **What's stored:** your settings (filter lists, paused sites, custom
  rules) in your browser's own local storage, never transmitted by default.
- **What leaves your device:** every 6 hours (about every hour for the
  small YouTube fix file) Moat downloads a few static files from a public
  GitHub Pages URL (filter fixes and today's phishing, malware and scam
  domain lists) — a plain file download that carries nothing about you.
  One opt-in feature (off by default) sends something to a third party
  (never to Moat): looking up hidden trackers sends some hostnames to a DNS
  resolver; and a problem report you write reaches Moat's developer only
  when you press Send. All are detailed below.

Moat does not collect, sell, or transmit any user data to Moat or its
developer on its own. The one exception is a problem report: it's sent only
when you fill it in and press Send, and the report page shows you exactly
what it contains first (item 5 below). Nothing is ever sent automatically.
There is no crash reporting, no account or sign-in of any kind, and no
analytics or telemetry of any kind, full stop. This document discloses
every case where Moat's own code talks to a network at all: most are plain
file downloads that carry nothing about you, and two (both off by default)
send something derived from what you typed, to a third party, never to Moat
itself.

## What stays on your device

- All settings (which filter lists are on, paused sites with when and from
  where each was paused, custom block/allow rules, custom cosmetic rules)
  are stored in `browser.storage.local` --
  local to your browser profile, never transmitted anywhere by default, and
  never read by anyone but the extension itself.
- Ad/tracker blocking, popup/redirect blocking, cosmetic element hiding,
  fingerprint resistance, the YouTube ad dimmer, the feed ad scanner, and
  cookie-banner auto-rejection all run entirely inside your browser against
  page content already on your device. None of it sends page content,
  browsing history, or any other data off your device.
- The per-tab block-count breakdown (Ads/Trackers/Popups, and the optional
  by-company detail) is computed and displayed locally from the browser's
  own `declarativeNetRequest` match data and the blocked requests' own
  domains, looked up in a copy of Ghostery's TrackerDB bundled with Moat.
  It is never transmitted.
- Settings' Insights pages read a weekly summary kept in your browser's local
  storage for 14 days and then deleted: blocks per day, per site you visited
  (split into ads, trackers and pop-ups) and per hour, which tracker
  companies were blocked and on which sites, what those trackers were for,
  and the addresses of whole pages Moat refused to load, with the list that
  stopped each one. None of it is synced, exported in a backup, or sent
  anywhere.
- When a list stops a whole page, Moat shows its own block page in that tab
  and remembers, for that browser session only, which address the tab was
  sent there for. "Open anyway" uses that to let the site through for one
  visit; the exception ends when you leave the site, close the tab, or close
  the browser.
- The popup's manual "Clear site data…" button deletes the active tab's own
  cookies, IndexedDB, local storage, and service workers, on your device,
  only when you click it twice to confirm. Nothing about this is sent
  anywhere -- it's a local deletion, not a network request.

## What reaches the network, and when

1. **A roughly once-a-day check for updated ad-redirect domains and
   emergency filter fixes.** Moat's background service worker fetches a
   small set of static files from this project's GitHub Pages site
   (`samuelabhinav37.github.io/moat/live`): a signed `manifest.json` (plus
   its `manifest.json.sig`), a list of known ad-redirect domains for the
   popup/redirect firewall, an emergency "quick fixes" block/allow channel,
   and a "cosmetic fixes" channel of element-hiding selectors -- those
   three empty by default (see the README), there to patch filter breakage
   faster than a full store release allows -- and `security-domains.json`,
   today's copy of the phishing, malicious-URL and scam domain lists that are
   also bundled (about 0.5 MB compressed), so newly reported phishing sites
   are blocked within a day instead of at the next release, and
   `ad-domains.json`, ad and tracker domains added to the oisd list since
   the last release, and `lookalike-domains.json`, sites registered in
   the last few weeks whose names imitate a well-known brand, which Moat
   warns about before they load. All three can only add blocks. Moat verifies each file
   against a SHA-256 hash in the manifest, and the manifest itself against a
   bundled Ed25519 public key, before applying anything; a failed check
   means Moat keeps its bundled baseline. These are plain file downloads --
   no data about you, your browsing, or your device is sent beyond what any
   HTTP request inherently includes (your IP address, to GitHub's CDN, the
   same as loading any web page).
2. **DNS resolution for CNAME-uncloaking, off by default.** If you turn on
   "Catch hidden trackers" in Settings, Moat looks up the canonical
   (CNAME) name of hostnames your browser contacts, so it can tell whether a
   tracker is disguising itself behind a site's own subdomain -- checked only
   for hostnames that already look like a subdomain of the page you're on,
   not every request. On Firefox, this uses your browser's normal,
   already-configured DNS resolver -- Moat does not run or contact any
   resolver of its own. Chrome has no equivalent API for extensions, so
   there Moat instead sends the candidate hostname to Cloudflare's public
   DNS-over-HTTPS resolver (`cloudflare-dns.com`) -- a third party sees that
   narrow, filtered set of hostnames, though never your full browsing
   history or which page you were on. Nothing is looked up for a site
   you have paused. Either way, this never runs at all unless you
   explicitly enable it.
3. **Problem reports, only when you press Send.** "Report a problem…" in
   the popup opens a short form right there (Settings and "More options"
   open the same form as a page inside Moat). Nothing is sent until you
   press Send, and "What will be sent" shows the whole report first. A
   report contains: the site's name (the full page address only if you
   tick "Include the full page address"), which problem you chose, whether
   pausing Moat fixed it, your note if you wrote one, Moat's version, your
   browser and its major version (for example "Chrome 141"), your blocking
   level, and the names of the filter lists you have on. It also lists the
   names of up to 30 other sites Moat blocked on that page (names only,
   like "ads.example.net", never full addresses), unless you untick
   "Include the addresses Moat blocked here". Those names are what makes a
   report fixable. Nothing else: no browsing history, no cookies, no
   other tabs. It goes to Moat's report service, a Cloudflare Worker that
   files it as an issue in a private GitHub repository that only Moat's
   developer can read. The service keeps no logs. It stores two things:
   how many reports it filed today, a single number with nothing about
   you, so a flood of fake reports stops at a daily limit; and, for each
   site and problem, a scrambled form of the last 7 days' reporters' IP
   addresses, made with a secret random key, so it can tell 3 different
   people reporting a site from one person reporting it 3 times. The
   scrambled forms and their key are deleted 7 days after the last report
   for that site. Your IP address reaches Cloudflare, as with any web
   request; the service uses it only for those two things, never stores
   it as it is, and never passes it on. If you'd rather, the same page can
   copy the report or open it as a public GitHub issue instead.

4. **The uninstall page.** When you remove Moat, your browser opens
   samuelabhinav.com/moat/goodbye/ with the removed version in the address
   (for example `?v=0.11.287`), and nothing else about you or your
   install. The page asks one optional question. If you answer, it sends
   your reason, your note if you wrote one, and that version to the same
   report service. The website runs no analytics and loads nothing from
   anyone else.

Nothing else in Moat makes a network request. In particular: the full
filter lists and cosmetic-hiding rules that block ads and trackers are
bundled into the extension at build time (see the project's README for
exactly which lists), not fetched live -- only the files in item 1 above are, and those only
patch or refresh the bundled baseline.

## Permissions

See the [permissions table](docs/overview.md#permissions) for what
each requested browser permission is used for and why.

## Changes to this policy

If what Moat collects or transmits ever changes, this document will be
updated in the same pull request as the code change, and the version history
is public in this repository's commit log.

## Contact

Questions or concerns: open an issue on this project's GitHub repository.
