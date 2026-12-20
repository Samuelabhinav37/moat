# Benchmark

Compares Moat with other blockers in real Chrome, and stress-tests Moat. Not part of CI: the
benchmark loads live sites (numbers move day to day) and takes about 25 minutes.

```sh
npm run build
node scripts/benchmark/fetch-competitors.mjs   # uBO Lite, AdGuard, Ghostery, ABP + d3ward host list
node scripts/benchmark/bench.mjs               # or: bench.mjs moat,ubol
node scripts/benchmark/stress.mjs              # Moat only, local pages, ~5 minutes
```

Everything lands in the gitignored `.cache/benchmark/`: competitor packages, `bench-results.json`,
`stress-results.json`. Chrome for Testing comes from `scripts/chrome-for-testing.mjs`.

What `bench.mjs` measures, per blocker at its own defaults in a fresh profile:
- **d3ward's 131 hosts** (ads, analytics, error trackers, social, mixed, phone telemetry): which ones
  Chrome refuses (`ERR_BLOCKED_BY_CLIENT`).
- **Eight ad-heavy sites**: requests, blocked requests, bytes, first paint, LCP, main-thread time,
  visible ad slots left (visible third-party frames plus visible ad-named containers, a proxy), and
  visible cookie banners (only meaningful from an EU connection).
- **Cloudflare Turnstile** with Cloudflare's always-pass test key, 3 attempts.
- **cnn.com**: blocked requests in 15 seconds (catches retry loops).
- **Worker memory and startup time.**

Ghostery blocks nothing until its onboarding is accepted, so the script clicks "Continue" for it.

The first full run is written up in `docs/research/test-audit-2026-09.md`.

## Performance budget

```sh
npm run perf:budget        # Moat vs uBO Lite, 3 rounds, ~25 minutes, exit 1 when over budget
npm run perf:soak          # Moat alone, 30 tabs for 4 hours, exit 1 when memory keeps growing
```

Budgets are in `perf-budget.json`: Moat's median whole-Chrome memory within 10% of uBO Lite,
CPU within 5%, extension worker asleep no more than 10 points less often than uBO Lite's (uBO Lite's own is awake ~65% of a busy run), and soak memory growth after a
30-minute warm-up within 15%. Measured from the OS (every Chrome process), not from Chrome's own
counters. Windows (PowerShell 7) and Linux (procps). Written up in
`docs/research/2026-12-18-performance-audit.md`.

## Phishing scorecard

```sh
npm run build && npm run phish:scorecard   # ~5 minutes
```

Loads the built extension with today's signed live lists and asks Chrome's own matcher whether each
address would be stopped: the OpenPhish public feed (catch rate) and the Tranco top 1,000 home pages
(false alarm = a security list stops one; ad and tracker lists stop ad servers on purpose). Moat's
live phishing list takes Phishing Army, which takes OpenPhish, so the catch rate mostly measures list
speed; the `missed` addresses in `.cache/benchmark/phish-scorecard-<date>.json` are the zero-day set.
One line a run goes to `.cache/benchmark/phish-history.jsonl`. Plan:
`docs/research/2026-12-18-zero-day-phishing.md`.

## Breakage bisect

```
npm run build && npm run breakage:bisect -- --url=https://site/page --check="css selector"
```

Finds which Moat rule breaks a page. `--check` is a selector that must be visible when the page
works (or `--js="expression"` that must be truthy). It loads the page without Moat (must pass), with
Moat (must fail), then allows the requests Moat blocked or swapped for a stand-in back, half at a
time, and names the rule Chrome matched. If no request is to blame it does the same with Moat's
registered page scripts. Example, 2026-12-19: speedtest.net with "gpt.js downloads" as the check
found `securepubads.g.doubleclick.net/tag/js/gpt.js`, rule `ruleset_trackers-3/696349623`, in 5
reloads. Result in `.cache/benchmark/bisect-<host>.json`.
