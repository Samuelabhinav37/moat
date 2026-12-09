# Moat editorial redesign: research and plan

Date: 2026-12-09. Status: plan, nothing built. Mockups come first and need the user's OK
before any build.

## Outcome (2026-12-09, chosen by the user)

The first proposal below was too busy for Moat's users, who are not technical. The chosen design
is the mockup at `docs/mockups/editorial/index.html` (open it in a browser):

- **Popup:** logo, Kai, "29 ads blocked", one button "Turn off for this site". Tapping Kai also
  turns Moat off; its eyes close.
- **Home:** logo top left, gear top right. "2,104 ads blocked" beside Kai, This week / This month,
  "What Moat stopped" (ads, trackers, pop-ups with one plain line each, after pie.org), a day
  chart, "Where the ads were".
- **Settings:** Done top right. Blocking switches, "Ads allowed on these sites", Look, Help.
- **Welcome:** "You're all set". **Scam page:** the only red.
- Type: Hanken Grotesk + Marcellus wordmark. Colours: mist F2F3F5, ink 000, graphite 64666C.
- Open before build: "time saved" needs a real formula or gets dropped; dark and phone layouts.

The sections below are the original research and the first plan, kept for reference.

## What Gentle Monster actually does (measured on gentlemonster.com, 2026-12-09)

| Part | Value |
|---|---|
| Page colour | cool paper grey `#F3F4F6`, white only for raised panels |
| Ink | `#111111` text, `#858585` quiet text, `#DFE3E8` hairlines |
| Dark surfaces | `#1C1A1A` and `#111111` (warm near-black, not blue-black) |
| Type | one serif for the wordmark and big titles; a light sans for everything else |
| Weights | 400 and 350 only. No bold anywhere |
| Sizes | 11, 12, 13 (most text), 14, 16, 18, 28, 34 |
| Nav | 13 px light sans, plain words, no icons, no boxes |
| Shapes | pill chips for filters, 24 px rounded image panels, one black filled button |
| Layout | one object per screen, huge empty space around it, centred titles, 3-column grids with wide gutters |
| Colour | none. The product is the only thing with tone |

Why it is easy on the eyes: low contrast page (grey, not white), one weight, small quiet
text, and a lot of space so each screen has one thing to look at.

## Dashboards checked on Mobbin

| App | What to take |
|---|---|
| [Framer Analytics](https://mobbin.com/screens/27a96864-839c-45f8-b1f4-479672827122) | numbers in a plain row with no boxes, hairlines between sections, chart without a frame |
| [Time2book Overview](https://mobbin.com/screens/262f1f7f-fff4-427b-a89f-728a90de0df3) | title + range as the whole header, hairline-split halves below |
| [Uxcel Dashboard](https://mobbin.com/screens/1ae8b679-e2c1-4c9e-8181-2edb011d5c5f) | this period vs previous period as two big numbers, the second one greyed |
| [Airbnb Privacy](https://mobbin.com/screens/fb98988d-3bfe-48e3-8c33-0a41db9e4afc) | settings as headed groups of switch rows, black switches, no cards |
| [Arcade Privacy](https://mobbin.com/screens/4ff5f6bc-41b8-4aca-8783-1948c1275bc1) | one bold line + one grey line per row, hairline rows, wide column |
| [KOBU](https://mobbin.com/sites/sections/f5959421-5ded-4adb-98db-49143db77839) | editorial label beside a title, small caption under it |

Avoid from the same set: boxed KPI cards (Exa, Mintlify, Whop), colourful charts (folk, Mixpanel).

## How Cluster was made calm (what we reuse)

From `cluster-inspect/docs/redesign-plan-2026-11-05.md` and `apple-redesign-plan.md`:

1. **One frame first.** Sidebar, top bar, one centred 1120 px column, same on every screen.
2. **A few shared parts, built once.** Number row, table, tabs, switch list, menu, Kai panel.
   Every page is then just those parts in a different order.
3. **Rules not taste.** 8 px steps only, hairlines instead of cards, one muted colour, red only
   for real danger, no subtitles, bare numbers, verb-only buttons.
4. **Stages, not a big bang.** CSS layer first (no behaviour change, ids kept), then the frame,
   then page by page. One commit per stage, tests green, shots at 1440 and 390 px in light and dark.

## The new Moat identity (proposal)

| Token | Light | Dark |
|---|---|---|
| Page | `#F3F4F6` | `#111111` |
| Raised | `#FFFFFF` | `#1C1A1A` |
| Ink | `#111111` | `#EDEDED` |
| Quiet | `#858585` | `#8A8A8A` |
| Hairline | `#DFE3E8` | `#2A2828` |
| Danger | `#B3261E` (scams and real harm only) | `#E5484D` |

- **Type:** a serif for the Moat wordmark, page titles and the one big number per page; a light
  sans for the rest. Both bundled as woff2 (extension pages can't load remote fonts). Candidates
  shown side by side in the mockup, OFL only.
- **Weights:** 400 everywhere. Hierarchy comes from size and space, not bold.
- **Sizes:** 12 / 13 / 15 / 18 / 28 / 44 (title) / 64 (hero number).
- **Space:** 8 px steps. Sections 96 px apart on the dashboard, 48 px in the popup.
- **Shapes:** pills for chips and segmented controls, 24 px radius only on the one big panel per
  page, black filled button for the single main action, everything else text buttons.
- **Switches:** black on, grey off (Airbnb style). No blue anywhere.
- **Kai and the cookie characters:** shown as sculptural objects on the grey page (like GM shows a
  frame), one per screen at most, never as stickers.
- **Motion:** 0.6 s fade-up only, respects reduced motion.

## The plan (Cluster-style split)

| Step | What | Output |
|---|---|---|
| 0 | Identity board: palette, two font pairs, wordmark, switch, button, chip, row | one HTML mockup, true size, light + dark |
| 1 | Mockups of 3 key screens: popup, Dashboard, Settings (Protection) | true-size HTML, user picks |
| 2 | Tokens layer: rewrite `src/ui/theme.css` + `components.css` to the new tokens, add fonts | CSS only, every element id kept |
| 3 | Frame: sidebar as plain words, header = serif title + range, one 1120 px column | dashboard shell |
| 4 | Shared parts: number row, list row, switch group, chip row, menu, empty state | built once in `components.css` |
| 5 | Dashboard pages one at a time: Dashboard, Trackers, Sites, Security, Settings, Exceptions, About | one version each |
| 6 | Popup | one version |
| 7 | Edge pages: welcome, blocked, warning, report, docs, logger | one version each |
| 8 | Later, separate: launch site, store images, icon | after the app is done |

Every step: one version commit, `npm test` + lint + typecheck + build + smoke green, shots via
`.cache/opt/ui-shots.mjs` at 1440 and 390 px, light and dark. Local only until told to push.

## Decisions for the user

1. Light grey as the default (like GM), dark as the option? Today Moat defaults to dark.
2. Serif titles, or one sans only?
3. Kai and cookies as large objects, or drop characters from the app entirely?
4. Keep the current logo, or redraw it to match the serif wordmark?
5. Build on top of `feat/dashboard-2026-11` (unpushed 0.11.322-330) or start from master?
