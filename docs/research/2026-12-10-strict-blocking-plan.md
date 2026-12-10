# Strict, simple blocking: plan (2026-12-10)

Goal: Moat blocks harder and is easier to understand. One way to block, one way out.

## Step 1: measure (DONE)

`scripts/benchmark/bench.mjs none|moat|moat-strict|ubol`, 13 ad-heavy sites + 30 Tranco sites.
Logs in `.cache/benchmark/logs-2026-12-10/`.

| 13 ad sites | none | Moat | Moat, all lists | uBO Lite |
|---|---|---|---|---|
| Visible ad boxes | 230 | 4 | 4 | 36 |
| d3ward hosts blocked /131 | 0 | 131 | 131 | 92 |
| Tracker requests reached | 2,117 | 21 | 29 | 21 |

Turning every list on gave no visible gain. Leaks Moat alone lets through come from AdGuard
allow rules that let Google's ad script load on named sites (anti-adblock-wall exceptions).
Do not run two Moat variants in parallel: they share `dist/chrome` and Chrome fails to parse rules.

## Build order (one versioned commit each)

| Version | Step | What changes | Check |
|---|---|---|---|
| 0.11.349 (DONE 4d96d06) | YouTube ads | MAIN-world script on youtube.com strips ad fields from the player data (`adPlacements`, `playerAds`, `adSlots`) before the player reads them; when an ad still plays, mute it and jump to its end, then click Skip. The grey-out stays as the last resort | Unit tests on the pruning; live YouTube check in headed Chrome |
| 0.11.350 | Feed and in-app ads | Sponsored-post removal on by default (now opt-in); add Facebook, X and Reddit to Instagram, LinkedIn and YouTube; refresh LinkedIn's post wrapper | Unit tests on labels; live check needs the owner's signed-in browser |
| 0.11.351 | Same-company exemption removed | Delete `ruleset_same-company` | Canary vs 0.11.348 |
| 0.11.352 | AdGuard ad-script exceptions dropped | At build, drop allow rules whose target is an ad or tracker host Moat blocks (doubleclick, googlesyndication, amazon-adsystem ...). Other allow rules stay, they unbreak real sites | Bench + canary: count "turn off your ad blocker" walls |
| 0.11.353 | Pop-ups | No-click pop-ups blocked on every site, not only the 12,031 listed ones | `signin-popups.mjs` must stay green |
| 0.11.354 | One level | Every list on, levels removed from the UI and settings; the 4 Settings switches stay | Rule count fits Chrome's limit |
| 0.11.355 | One way out | Kai's "Turn off here" is the only loosening; Fix-this-site ladder and "Allow it here" removed | e2e for pause |
| 0.11.356 | Hide something | Picker gets the new look and a clear place in the popup; Settings lists what you hid with Undo. **Mockup first** | Mockup approved by the owner |
| - | Measure again | Same bench as step 1 | No more broken pages than today |
| - | Break it and watch it heal | Red team: new ad domains, renamed YouTube fields, a broken site. Time how long the daily live lists (ad-domain delta, quick fixes, site exceptions) take to reach an install and block the new thing; check signature failures are refused | Timeline per case: found, published, on the install, blocked |

## Limits

- "In-app ads" means ads inside sites and web apps in the browser. Moat can't reach ads in phone or
  desktop apps.
- YouTube changes its player often and fights blockers. The script is a best effort, the
  mute-and-skip fallback covers what slips through.

## Premium competitor: AdGuard (paid apps)

The paid blocker reviewers recommend most is AdGuard's desktop/mobile app (about $30/year, or a
lifetime licence). Total Adblock (bundled with TotalAV) is the other paid pick, sold on ease.

| AdGuard paid has | Moat | Can Moat do it? |
|---|---|---|
| Filters every app on the computer, not just the browser | Browser only | No (extension); would need a desktop app |
| HTTPS filtering (own root certificate) | Chrome's rule engine | No, and it is a security risk Moat avoids |
| YouTube/Facebook/X ads via scripts on the page | Grey-out only | Yes: step 0.11.349 |
| Phone apps (Android local VPN, iOS) | None | Later, see platforms research |
| DNS protection | Tip to turn on Secure DNS | Partly |
| Parental control, Windows telemetry blocking, download virus check | None | Out of scope |
| User scripts, filtering log | Picker, own rules | Picker: step 0.11.356 |

Moat has and AdGuard paid doesn't: free with no account, lookalike-site warnings, leaked-password
check, cookie pop-up auto-reject without a filter subscription, Kai.
Sources: adguard.com/en/blog/in-depth-review-adguard-for-windows.html,
adguard.com/kb/adguard-for-windows/features/network/, allaboutcookies.org/total-adblock-review.

## Done since: 0.11.355 to 0.11.358 and the leak loop (10 Dec 2026)

| Step | Result |
|---|---|
| 0.11.355 dangerous sites | No Open anyway for phishing, malware or scam. Phishing Army added: fresh OpenPhish links caught 1% -> 97%. Lists refresh every 6 h. |
| Live channel | Unpublished since 18 Nov (PR #19 never merged). Guard now counts additions only; the job fails and emails the owner past 48 h stale. |
| 0.11.356 one way out | Fix this site and Allow it here gone from the popup. |
| 0.11.357/358 dashboard | Home and site pages centred; site page Back button was under the top bar. |
| Re-measure | 13 ad sites: battery 131/131, visible ad boxes 4 (none: 230, uBOL: 36). 30 top sites: no new breakage, Turnstile 3/3. |
| YouTube break test | Ad remover switched off: the backup cut a 20 s ad to 0.5 s. |

### Ad leak loop (.cache/opt/leak-hunt.mjs, 82 sites)

| Round | Sites | Real leaks | Fix |
|---|---|---|---|
| 1 | 46 news, weather, recipe | Allrecipes sponsored row, HuffPost Connatix box, WebMD sponsored doctor cards | live/cosmetic-fixes.json |
| 2 | same 46 | 0 (all three gone) | none |
| 3 | 36 new: recipe, entertainment, tech | 0 visible | none |

Left on purpose: USA Today's ex.co player and Variety's Connatix player. Both carry the
site's own videos, the ad files inside them stay blocked, and no ad showed.
The cosmetic fixes reach installs after merge to master (sign-live.yml re-signs).
