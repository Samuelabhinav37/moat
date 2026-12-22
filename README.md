<p align="center">
  <img src="site/icons/logo.svg" width="88" alt="">
</p>

<h1 align="center">Moat</h1>

<p align="center"><b>A free ad blocker for Chrome</b><br>Blocks ads, trackers and scam sites. No account, and nothing you do leaves your browser.</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/moat/milopilhjmgnbeiieepbiggdobnofbjb"><img src="docs/images/btn-chrome.png" height="52" alt="Add to Chrome"></a>&nbsp;
  <a href="https://samuelabhinav.com/moat/"><img src="docs/images/btn-site.png" height="52" alt="Visit the website"></a>
</p>

<p align="center">
  <a href="https://github.com/Samuelabhinav37/moat/actions/workflows/ci.yml"><img src="https://github.com/Samuelabhinav37/moat/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-1d1d1f" alt="GPL-3.0"></a>
</p>

<p align="center"><img src="store-assets/1-read.png" width="860" alt="A recipe page with its ads swept away, and Kai the robot saying: All swept away! Just the recipe now"></p>

## What it does

<table>
  <tr>
    <td width="50%"><img src="store-assets/2-youtube.png" alt="A YouTube video starting right away, no ad"></td>
    <td width="50%"><img src="store-assets/3-popups.png" alt="A pop-up stopped before it opens"></td>
  </tr>
  <tr>
    <td><b>Videos start right away</b><br>Ads before and during YouTube videos are skipped</td>
    <td><b>Pop-ups stay shut</b><br>Tabs that open behind your click are closed before you see them</td>
  </tr>
  <tr>
    <td><img src="store-assets/4-tracking.png" alt="Moat's popup on a dictionary page: 13 blocked"></td>
    <td><img src="store-assets/5-scams.png" alt="Moat's warning page on a scam site"></td>
  </tr>
  <tr>
    <td><b>Trackers stopped</b><br>Companies that follow you from site to site are blocked</td>
    <td><b>Scam sites stopped</b><br>Phishing, malware and scam lists update every day</td>
  </tr>
</table>

Moat also answers cookie banners for you and lets you hide anything the lists miss. It's in English,
Spanish, French and German.

## Install

**Chrome, Edge or Brave:** add Moat from the
[Chrome Web Store](https://chromewebstore.google.com/detail/moat/milopilhjmgnbeiieepbiggdobnofbjb).
Then pin it: click the puzzle piece in the toolbar, then the pin next to Moat.

Works in Chrome 137 or later.

<details>
<summary><strong>Build it from source</strong></summary>

You'll need [Node.js](https://nodejs.org/) 24 or later.

```sh
git clone https://github.com/Samuelabhinav37/moat.git
cd moat
npm ci
npm run filters:update   # download the filter lists
npm run build            # builds dist/chrome
```

Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose
`dist/chrome`.

</details>

## If a site breaks

Click the Moat icon on that site, then **Pause on this site**. The page reloads without Moat, and
every other site stays protected. Moat comes back on there after an hour, or pick **1 day** or
**Always** instead.

To tell us about it, click the Moat icon, then **Something not right?** and **Report a problem**.
You see what gets sent before it goes. Or
[open a bug report](https://github.com/Samuelabhinav37/moat/issues/new?template=bug_report.yml).

## Private by design

- **No account.** Install it and it works.
- **No analytics** and no crash reports.
- **Blocking happens in your browser.** The pages you visit aren't sent anywhere.
- **Signed daily updates.** Moat checks the signature on every list update before using it.
- **Reports only when you send one**, and you see what's in it first.

Every case is spelled out in the [privacy policy](PRIVACY.md).

## Questions

**Is Moat free?**
Yes. There's no paid version and no subscription.

**Why does it need to read every site?**
To block ads and trackers, it has to see a page's requests. That happens inside your browser and
isn't recorded or sent anywhere. The [overview](docs/overview.md#permissions) explains each
permission.

**Something got through. What should I do?**
Click the Moat icon, then **Something not right?** and **Report a problem**. Fixes often reach every
copy within a day, without an update. Security problems go
[here, privately](https://github.com/Samuelabhinav37/moat/security/advisories/new).

More answers are in the [website FAQ](https://samuelabhinav.com/moat/support/#faq).

## For developers

```sh
npm run typecheck        # types
npm test                 # unit tests
npm run lint             # ESLint
npm run build            # dist/chrome
npm run dev:chrome       # rebuild on change
npm run zip              # chrome.zip for the store
```

**Images.** The pictures above are the Chrome Web Store images, in [`store-assets/`](store-assets/).
To change them, edit `store-assets/source/index.html` and run `node store-assets/source/render.mjs`.
That updates the store images and this page together. See the
[store-assets README](store-assets/README.md).

**Lists.** `npm run filters:update` downloads the public lists named in [NOTICE.md](NOTICE.md) and
turns them into Chrome's blocking rules. Dangerous sites and ad domains also arrive every day
through signed lists in [`live/`](live/), built by the workflows in
[`.github/workflows/`](.github/workflows/).

- [Overview](docs/overview.md): every feature, the permissions and known limitations
- [Design notes](docs/design-notes.md): how blocking and the pop-up firewall work
- [Releasing](docs/RELEASING.md), [Changelog](CHANGELOG.md), [Enterprise](docs/enterprise.md)
- [Contributing](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md)

## License

Moat is released under the [GPL-3.0](LICENSE) license. Third-party filter lists and data keep
their own licenses, listed in [NOTICE.md](NOTICE.md).
