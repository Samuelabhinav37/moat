# Store images

What gets uploaded to the Chrome Web Store (and reused for Firefox Add-ons).

| File | Size | Store slot |
|---|---|---|
| `1-read.png` | 1280×800 | Screenshot 1: Read the page, not the ads (a recipe without / with Moat) |
| `2-youtube.png` | 1280×800 | Screenshot 2: YouTube without the ads |
| `3-popups.png` | 1280×800 | Screenshot 3: No more pop-ups (Moat's pop-up notice on AccuWeather) |
| `4-tracking.png` | 1280×800 | Screenshot 4: Stop ads following you (the popup over a real site) |
| `5-scams.png` | 1280×800 | Screenshot 5: Warned before scam sites |
| `promo-tile-440x280.png` | 440×280 | Small promo tile (required) |
| `marquee-1400x560.png` | 1400×560 | Marquee (optional, for featured placement) |

The five screenshots are one 6400×800 strip cut into five, with Kai on its stands in a costume,
holding a prop and speaking each slide's line. The strip lives in `source/`:

- `source/index.html`: the whole strip. Open it in a browser to see it; edit the headlines, Kai's
  lines, costumes, stands and props in the `slides` list at the bottom.
- `source/img/`: the captures (light mode) and Kai renders it uses.
- `node store-assets/source/render.mjs`: writes the five PNGs above.

The store shows screenshots at 584×365, so each image keeps one headline and one window.
The description to paste is in `docs/store-listing.md`.

## Rebuilding the promo tile and marquee

- Wording or layout change: edit `scripts/store-images/build.mjs`, then `npm run store:build`.
- Fresh captures (after a UI change): `npm run build`, then
  `npm run store:capture -- some/review/folder` to capture somewhere safe first. Ads and counts
  change daily, so look before copying them into `captures/` and rebuilding.
