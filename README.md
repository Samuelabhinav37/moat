<p align="center">
  <a href="https://samuelabhinav.com/moat/"><img src="docs/images/readme-hero.webp" width="900" alt="Moat. Ads gone. Privacy kept. A free ad blocker for Chrome and Firefox. It stops ads, trackers and hijacked pop-ups before they load. Free, no account, open source. Beside it, Moat's popup over a clean news page: 7 blocked on this page."></a>
</p>

<p align="center">
  <a href="#install"><img src="docs/images/btn-chrome.png" height="52" alt="Download for Chrome"></a>&nbsp;
  <a href="#install"><img src="docs/images/btn-firefox.png" height="52" alt="Download for Firefox"></a>&nbsp;
  <a href="https://samuelabhinav.com/moat/"><img src="docs/images/btn-site.png" height="52" alt="Visit the website"></a>
</p>

<p align="center">
  <a href="https://github.com/Samuelabhinav37/moat/releases/latest"><img src="https://img.shields.io/github/v/release/Samuelabhinav37/moat?label=latest&color=3f6fd1" alt="Latest release"></a>
  <a href="https://github.com/Samuelabhinav37/moat/actions/workflows/ci.yml"><img src="https://github.com/Samuelabhinav37/moat/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-1d1d1f" alt="GPL-3.0"></a>
</p>

<p align="center"><b>A free ad blocker that keeps sign-ins, checkouts and logins working.</b></p>

<p align="center"><img src="docs/images/readme-stats.webp" width="860" alt="314,000 ad and tracker filters, built in. 52,000+ dangerous sites, updated every day. 0 accounts to make. 0 analytics sent anywhere."></p>

## Just the page you came for

Moat works as soon as it's installed. On a live sports-streaming page, it cut the ad and tracking
servers that loaded from **264 to 18**. On a news site, the article starts right under the menu.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/readme-wipe-still.webp">
    <img src="docs/images/readme-wipe.webp" width="860" alt="The Daily Post, a demo news site, with a divider sweeping across it. Without Moat: a mattress ad above the article, a travel ad beside it and a savings ad pinned to the bottom. With Moat: the article starts right under the menu.">
  </picture>
  <br>
  <sub>The Daily Post is a demo site. The blocking is real Moat.</sub>
</p>

## What you get

### See who was following you

Settings shows which companies tried to track you this week, how many of your sites they were on,
and what they wanted.

<p align="center"><img src="docs/images/readme-trackers.webp" width="820" alt="The Who tracks you list: Google on 16 of 24 sites with 1,335 blocked, then Microsoft, Amazon, Meta and The Trade Desk."></p>

### Dangerous pages stop before they open

Every page is checked against phishing, malware and scam lists that update every day. A fake
sign-in page never gets the chance to load.

<p align="center"><img src="docs/images/readme-blocked.webp" width="820" alt="Moat's block page on paypa1-secure.top: This site may be dangerous. Moat's Phishing list says this is a fake sign-in page. A Go back button."></p>

### Know at a glance that you're protected

The Safety check says whether everything that keeps you safe is on, and fixes anything that isn't
with one click.

<p align="center"><img src="docs/images/readme-safety.webp" width="820" alt="Safety check: Moat is on, dangerous-site lists are on, and leaked password warnings are off with a Turn on button."></p>

### And more

- **Click the Moat icon** to see what it stopped on any page.
- **Fix this site** when a page doesn't work right. Each press relaxes one more thing on that
  site only, and reloads it. Pausing Moat there is the last step, not the first.
- **Cookie banners answered for you**, with optional cookies turned off.
- **Pop-up tabs that hijack your clicks are closed** before you see them.
- **Hide anything the lists miss**: click the Moat icon, then **Hide something on this page**.
- **Choose how much to block**: Light, Balanced (the default) or Strict.
- **Report a problem** in a few clicks, and see exactly what gets sent first.
- In **English, Spanish, French and German**.

## Install

**Chrome, Edge or Brave:** install Moat from the
[Chrome Web Store](https://chromewebstore.google.com/detail/moat/milopilhjmgnbeiieepbiggdobnofbjb).

Moat is on its way to Firefox Add-ons. Until then it takes about a minute to install from here.

**From source (any Chromium browser)**

1. Download **`chrome.zip`** from the [latest release](https://github.com/Samuelabhinav37/moat/releases/latest)
   and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped folder.
4. Pin Moat: click the puzzle piece in the toolbar, then the pin next to Moat.

**Firefox**

1. Download **`firefox.zip`** from the [latest release](https://github.com/Samuelabhinav37/moat/releases/latest)
   and unzip it.
2. Open `about:debugging#/runtime/this-firefox` and click **Load Temporary Add-on**.
3. Choose `manifest.json` in the unzipped folder. Until the Add-ons listing is live, Firefox
   removes it when it restarts.

Works in Chrome 137, Firefox 140 and Firefox for Android 142, or later.

<details>
<summary><strong>Build it from source</strong></summary>

You'll need [Node.js](https://nodejs.org/) 24 or later.

```sh
git clone https://github.com/Samuelabhinav37/moat.git
cd moat
npm ci
npm run filters:update   # download the filter lists
npm run build            # builds dist/chrome and dist/firefox
```

Then load `dist/chrome` or `dist/firefox/manifest.json` as above.

</details>

## How Moat compares

| | Pop-ups | Scripts in pages | Things a site needs | List updates | Install warning |
|---|---|---|---|---|---|
| **Moat** | Blocked when a list names the site, an ad frame opens a third site, or an invisible layer catches your click | On about 12,000 listed pop-up sites, and in cross-site frames | Load without cookies | Daily, signed | One: read and change data on all sites |
| **uBlock Origin Lite** | Blocked when a filter names the pop-up's address | On sites a filter names | Exceptions in the lists | With each release | None until you raise a site's level |
| **AdGuard** | Filter lists | Per site | Exceptions in the lists | From AdGuard's server | Several, including data on all sites |
| **Privacy Badger** | Not blocked | A few, per site | Load without cookies (its "yellowlist") | From EFF's crawler | Several, including data on all sites |

<sub>From each project's own source and docs, November 2026.</sub>

## Report a broken site

Click the Moat icon on that page, then **Report a problem**. You see exactly what gets sent before
it goes, and it never includes your other browsing. Or
[open a bug report](https://github.com/Samuelabhinav37/moat/issues/new?template=bug_report.yml) with
the site's address and what went wrong.

## How the lists are built

`npm run filters:update` downloads the public lists named in [NOTICE.md](NOTICE.md) and turns them
into Chrome's blocking rules. Several lists have a minimum size, so a broken download stops the update
instead of shipping a short list, and `npm run check:chrome-load` loads the build in a real Chrome
and checks every pattern rule before a release.
Fraud checks, PayPal and site tools that Ghostery's TrackerDB files as utilities, hosting, chat
or video players load without cookies instead of being blocked, the way Privacy Badger handles
what sites need. New dangerous sites arrive between releases through a daily list that Moat only
uses if its signature checks out. The scripts are in [`scripts/`](scripts/).

## Private by design

- **No account.** Install it and it works.
- **No analytics** and no crash reports.
- **Blocking happens in your browser.** The pages you visit aren't sent anywhere to be checked.
- **Signed daily updates.** Moat checks the signature on every list update before using it, and
  downloading one says nothing about you.
- **Reports only when you send one**, and you see what's in it first.
- **Open source**, so anyone can read the code and build it themselves.

Every case is spelled out in the [privacy policy](PRIVACY.md).

## Questions

**Is Moat free?**
Yes. There's no paid version and no subscription. The code is open source under GPL-3.0.

**Will it break websites?**
Rarely. Things sites need to work, like fraud checks at checkout, PayPal and video players, load
without their cookies instead of being blocked. If a site still doesn't work, click the Moat icon,
then **Fix this site**. Every other site stays protected.

**Why does it need to read every site?**
To block ads and trackers on a page, it has to see the page's requests. That happens inside your
browser and isn't recorded or sent anywhere. The [overview](docs/overview.md#permissions) explains
each permission.

**Something got through. What should I do?**
Click the Moat icon, then **Report a problem**, or
[open an issue](https://github.com/Samuelabhinav37/moat/issues/new/choose). Fixes often reach every
copy within a day, without an update. Security problems go
[here, privately](https://github.com/Samuelabhinav37/moat/security/advisories/new).

More answers are in the [website FAQ](https://samuelabhinav.com/moat/support/#faq).

## For developers

```sh
npm run typecheck        # types
npm test                 # unit tests
npm run lint             # ESLint
npm run build            # dist/chrome and dist/firefox
npm run dev:chrome       # rebuild on change (also dev:firefox)
```

- [Overview](docs/overview.md): every feature, the permissions, known limitations and third-party
  data
- [Design notes](docs/design-notes.md): how blocking, the pop-up firewall and cosmetic filtering
  work
- [Enterprise](docs/enterprise.md), [Releasing](docs/RELEASING.md), [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md)

## License

Moat is released under the [GPL-3.0](LICENSE) license. Third-party filter lists and data keep
their own licenses, listed in [NOTICE.md](NOTICE.md).
