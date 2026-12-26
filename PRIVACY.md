# Privacy Policy

**In four lines:**

- **What Moat reads:** page content on sites you visit, entirely on your
  device, to block ads/trackers/popups and hide ad elements.
- **Where it goes:** nowhere. Moat has no account, no analytics, no
  crash reporting and no report form. Its developer receives nothing
  about you from the extension.
- **What's stored:** your settings (filter lists, paused sites, custom
  rules) in your browser's own local storage, never transmitted by default.
- **What leaves your device:** every hour Moat downloads a few static files from a public
  GitHub Pages URL (filter fixes and today's phishing, malware and scam
  domain lists) — a plain file download that carries nothing about you.
  One feature (off by default, part of the Strict level) sends something
  to a third party (never to Moat): looking up hidden trackers sends some
  hostnames to a DNS resolver. All are detailed below.

Moat does not collect, sell, or transmit any user data to Moat or its
developer. Nothing is ever sent automatically. There is no crash reporting,
no report form, no account or sign-in of any kind, and no analytics or
telemetry of any kind, full stop. This document discloses every case where
Moat's own code talks to a network at all: most are plain file downloads
that carry nothing about you, dark mode (off by default) downloads a page's
own styles again, and one (off by default, part of the Strict level) sends some hostnames to a third-party DNS resolver, never to Moat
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
- "Private" is off until you switch it on for a site. While that visit lasts,
  Moat keeps the site's addresses and the pages that were open, on your
  device. About 30 seconds after you close the site's last tab, Moat deletes
  the site's cookies and stored data, the pages you visited since you
  switched it on, its own counts for the site, and the note that the site was
  private. What the site itself keeps about you, such as searches saved to an
  account, stays with the site.
- To notice when a bank, email, payment, Apple or Microsoft password is typed
  on the wrong site, Moat reads password boxes. It never keeps the password.
  After you sign in on the real site it keeps a short scrambled mark of it
  that can't be turned back into the exact password, and a scrambled mark of
  each lesser-known site you use a password on. Neither leaves your browser,
  nothing is learned in a private window, and turning off "Warn me about scam
  sites" deletes them.
- When a list stops a whole page, Moat shows its own block page in that tab
  and remembers, for that browser session only, which address the tab was
  sent there for. "Open anyway" uses that to let the site through for one
  visit; the exception ends when you leave the site, close the tab, or close
  the browser.

## What reaches the network, and when

1. **A check every hour for updated ad-redirect domains and
   emergency filter fixes.** Moat's background service worker fetches a
   small set of static files from this project's GitHub Pages site
   (`samuelabhinav37.github.io/moat/live`): a signed `manifest.json` (plus
   its `manifest.json.sig`), a list of known ad-redirect domains for the
   popup/redirect firewall, an emergency "quick fixes" block/allow channel,
   and a "cosmetic fixes" channel of element-hiding selectors -- those
   three empty by default (see the README), there to patch filter breakage
   faster than a full store release allows -- and `security-base.json` and
   `security-changes.json`, the current phishing, malicious-URL and scam
   domain lists that are also bundled (about 1.2 MB compressed once, then
   only what changed, about 0.1 MB or less), so newly reported phishing sites
   are blocked within hours instead of at the next release, and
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
   "Catch hidden trackers" in Settings (it's part of the Strict level, and
   a switch under Advanced), Moat looks up the canonical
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
   turn it on or pick the Strict level.
3. **The uninstall page.** When you remove Moat, your browser opens
   samuelabhinav.com/moat/goodbye/ with the removed version in the address
   (for example `?v=0.11.287`), and nothing else about you or your
   install. The page asks one optional question. If you answer, it sends
   your reason, your note if you wrote one, and that version to Moat's
   report service, a Cloudflare Worker that files it as an issue in a
   private GitHub repository only Moat's developer can read. Your IP
   address reaches Cloudflare, as with any web request; the service keeps
   no logs, uses it only to limit how many answers one address can send,
   and never stores it. The website runs no analytics and loads nothing from
   anyone else.
4. **Dark mode's colours.** "Dark mode" is off until you switch it on. To
   work out the dark colours, Moat may download again a stylesheet or
   background picture the page already uses, from the same address and
   without your cookies. Auto works out sunset on your device from its time
   zone, and never asks for your location.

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
