# Crowd reports, guardrails against poisoning, and lists that learn

Written 2026-10-07. Builds on `2026-10-07-one-body-and-federated.md` (the federated plan) and on
Moat 0.11.250. Read this for how users report problems, how Moat stops people from abusing that,
and how Moat gets better at applying its lists over time.

## In plain words

- **Reporting should feel like Waze.** One tap. Moat tries a fix on the spot, asks "Fixed now?",
  and sends what worked. The next person who visits gets the fix the next day.
- **Reports can loosen low-risk things on their own, never dangerous ones.** Enough people saying
  "Moat broke this site" can switch off element hiding there automatically. Nothing a report says
  can ever unblock a scam or phishing site, or block a popular site, without a person approving.
- **Moat learns in small, bounded steps.** First on each device (which rules matter on your
  sites), then from Moat's own crawls (which rules never fire anywhere), then, with consent, from
  counts across users that no one can trace back to a person. Any model only ever adds soft
  warnings. It can't block, unblock or rewrite the lists.

## What other services do

| Service | What they do | What Moat takes from it |
|---|---|---|
| **Waze** | One-tap reports. Each report has a set lifetime. Drivers passing by tap "Still there" or "Not there", which lengthens or shortens it. Reports from higher-ranked drivers weigh more. ([Waze help](https://support.google.com/waze/answer/12237550), [Waze forum](https://www.waze.com/discuss/t/invalid-reports/164413)) | Reports expire. The next visitors confirm or reject a fix. Weight by track record, with a cap. |
| **Firefox "Report broken site"** | In the main menu. Sends the address without its query string, the version and the tracking-protection settings. The user can edit the address first. ([Mozilla support](https://support.mozilla.org/kb/report-breakage-due-blocking)) | Send the site, not the full address. Include Moat's settings and what Moat changed on the page. |
| **Brave** | Breakage reports go to people. To cut breakage at the source, Brave stopped blocking a site's *own* files by default and kept blocking third parties ("aggressive" mode brings it back). ([Brave](https://brave.com/privacy-updates/9-web-compat-blocking/)) | The gentle automatic fix for "broken": allow the site's own files on that site, keep blocking other companies. |
| **AdGuard** | An opt-in, off-by-default setting sends which rules fired on which sites. AdGuard uses it to delete dead rules, which saves memory and speeds up pages. ([AdGuard](https://adguard.com/kb/general/ad-filtering/tracking-filter-statistics/)) | The idea is right, but sending site names is too much for Moat. Count rule hits through DAP instead, with no sites attached (below). |
| **EasyList study** | Measured over 10,000 sites for two months: 90.16% of EasyList's blocking rules gave users no benefit. A trimmed set kept over 99% of the coverage and was 62.5% faster. ([Snyder, Vastel, Livshits, SIGMETRICS 2020](https://brave.com/research/who-filters-the-filters-understanding-the-growth-usefulness-and-efficiency-of-crowdsourced-ad-blocking/)) | Moat already has the crawl tool (`scripts/benchmark/crawl-rule-hits.mjs`). Use it to drop rules that never fire. |
| **"Blocked or Broken?"** | A method that loads a page with and without a privacy change and detects breakage automatically. ([PETS 2022](https://www.petsymposium.org/popets/2022/popets-2022-0096.php)) | Every automatic fix is tested by a crawl before it ships. |
| **Community Notes (X)** | A note is shown only when people who usually disagree both rate it helpful. The algorithm and data are public. Even so, researchers showed up to 10.7% of weaker notes could be pushed over the line with fewer than 10 coordinated ratings. ([arXiv 2511.02615](https://arxiv.org/abs/2511.02615)) | Require agreement from different kinds of reporters, publish the decisions, and still assume coordinated groups will try. |
| **PhishTank** | About 25 moderators cast 74% of the votes. 97% of submissions were real phishing, so an attacker could earn trust by voting "yes" on easy cases, then protect their own sites. ([Moore & Clayton, FC 2008](https://www.cl.cam.ac.uk/~rnc1/folly.pdf)) | Trust can be farmed. Cap how much any reporter's history counts, and never let trust alone unblock a danger-list site. |

## The reporting flow

1. **One tap.** The popup has "Something broken?" and "Report a scam". No form unless the person
   wants to add detail.
2. **Fix first, then ask.** For "broken", Moat applies the gentle fixes one at a time on that tab:
   pause element hiding, then allow the site's own files, then skip the cookie-banner clicker. After
   each it asks "Fixed now?". The person's problem is solved right away, and the report carries
   *which* fix worked. That is the information a list maintainer usually spends the most time
   finding.
3. **What is sent:** the site name (registrable domain), the problem type, the fix that worked,
   Moat's version and settings summary, and one anonymous token (see guardrail 3). No full address,
   no history, nothing about the person.
4. **Report a scam:** Moat blocks the site for that person right away (their own block list), and
   the report joins the review queue.
5. **Confirm loop, like Waze:** after a fix goes out, the next few visitors to that site get one quiet
   question in the popup: "Is this site working?" Their yes or no keeps the fix or rolls it back.

## The scoring

Per site and problem:

- Each report or confirmation counts 1, from distinct reporters only. It fades over 14 days.
- Reporter weight goes from 1 up to at most 2, based on how often their past reports held up. The
  cap is the PhishTank lesson.
- Reports must come from at least 3 different "kinds" of reporter: different countries (from the
  report service's coarse location, never stored), browsers or Moat versions. That's a cheap version
  of the Community Notes rule that agreement has to cross groups.
- **"Broken" passes at a score of 5** → the crawl tests the fix → it goes into the next daily signed
  file → the confirm loop watches it.
- **"Scam" passes at a score of 3** → the top of the human review queue → once approved, it goes
  into the next daily signed file.

## Guardrails, so no one can poison Moat

1. **Asymmetry is the main defence.** Automatic changes can only loosen ad and tracker handling on
   one site. The worst an attacker gets is ads coming back on that site. Danger lists, popular
   sites (the Tranco top 10,000 guard from 0.11.247) and anything that adds a block need a person.
2. **Everything goes through the signed file.** The report service can't push anything to users
   directly. Only the daily job signs, and it already sends suspicious changes to review (more than
   5 popular-site hits, more than 5,000 changes, a list shrinking by half). Add one more rule: more
   than 20 automatic fixes in one day means a person reviews them first.
3. **Bots pay a cost, people don't.** Privacy Pass tokens ([RFC 9576](https://www.rfc-editor.org/rfc/rfc9576.html),
   [RFC 9578](https://www.rfc-editor.org/rfc/rfc9578.html)): each install gets a few anonymous
   tokens a week, and each report spends one. The server can't link a token to who spent it. Plus
   the report service's existing per-IP and per-site limits (the IP is used as a key only, never
   stored).
4. **Test before trusting.** No automatic fix ships unless the crawl shows it changes the reported
   site and doesn't let a danger-list resource through.
5. **Small blast radius.** A fix applies to one site only, never to a list as a whole. It expires
   unless confirmed. Bad fixes roll back from the "Not working" answers.
6. **Public decisions.** Publish a weekly log of what changed and why (site, problem, count, fix).
   Anyone can check it, the way Community Notes publishes its data.
7. **A model can't overrule anyone.** A learned model only ever adds a soft warning on sites that
   aren't on any list. It never blocks, never unblocks and never edits lists. A person signs every
   new version of it. It isn't a generative model, so it can't "hallucinate" new rules. It gives one
   score per site name.
8. **Kill switch.** One flag in the signed file turns off every automatic fix at once.

## Lists that learn, bit by bit

What makes Moat faster and cheaper, in order of payoff:

1. **Trim dead rules at build time.** Run `crawl-rule-hits.mjs` over the Tranco top 10,000 monthly.
   Rules that never fire, and aren't in the danger lists, move to a "rare" ruleset that only Strict
   mode turns on. Following the EasyList study, this could remove most ad and tracker rules with
   almost no loss in what's blocked. Chrome's own matching speed barely depends on rule count, so
   the gains are memory, package size, update time and Moat's own element-hiding work.
2. **Learn on each device.** Moat already sees what it blocks on your sites. Keep a small local
   count of which lists actually fire for you. If a list hasn't blocked anything on your sites in 30
   days, offer to turn it off. Chrome also lets an extension switch off single bundled rules (about
   5,000 per list) without a new release, so a rule that breaks a site can be turned off on the spot
   once that's been confirmed.
3. **Count rule hits across users, with no sites attached (opt-in).** Instead of AdGuard's
   site-by-site report, each opted-in Moat sends a weekly histogram of rule hits through DAP (the
   same privacy system as the federated plan, with Divvi Up). The server learns only "rule 12345
   fired 8,000 times this week across everyone", never who or where. This drives step 1 with real
   usage instead of a crawl. This is federated *analytics*: much simpler than federated learning,
   and useful from about 1,000 users.
4. **Then the learned scam-name model** (Phase 0 to 2 of the federated plan), with guardrail 7.

## Build order

1. One-tap "Something broken?" with fix-first, on the device only. No server change. Users benefit
   from day one.
2. Send the report with the fix that worked, through the existing report service.
3. Monthly dead-rule trimming from the crawl (build time only).
4. Scoring, the review queue and the confirm loop in the report service. Automatic "broken" fixes
   start in review-only mode. The founder turns automatic mode on later.
5. Privacy Pass tokens.
6. Opt-in rule-hit counts through DAP.
7. The learned model.

## Decisions for the founder

1. Automatic "broken" fixes: start review-only and switch to automatic later? (Recommended.)
2. Thresholds: 5 for "broken", 3 for "scam" to reach review, 14-day fade. Adjust?
3. Privacy Pass now, or start with rate limits and add tokens before the user count grows?
4. Dead-rule trimming: move unused rules to a Strict-only list (recommended) or delete them?

## Sources

- Waze help, reporting and confirming: https://support.google.com/waze/answer/12237550
- Waze forum, invalid reports: https://www.waze.com/discuss/t/invalid-reports/164413
- Mozilla, Report a broken site: https://support.mozilla.org/kb/report-breakage-due-blocking
- Brave, web compatibility and first-party blocking: https://brave.com/privacy-updates/9-web-compat-blocking/
- AdGuard, filter usage statistics: https://adguard.com/kb/general/ad-filtering/tracking-filter-statistics/
- Snyder, Vastel, Livshits, "Who Filters the Filters", SIGMETRICS 2020: https://brave.com/research/who-filters-the-filters-understanding-the-growth-usefulness-and-efficiency-of-crowdsourced-ad-blocking/
- "Blocked or Broken? Automatically Detecting When Privacy Interventions Break Websites", PETS 2022: https://www.petsymposium.org/popets/2022/popets-2022-0096.php
- "Community Notes are Vulnerable to Rater Bias and Manipulation", arXiv 2511.02615: https://arxiv.org/abs/2511.02615
- Moore and Clayton, "Evaluating the wisdom of crowds in assessing phishing websites", FC 2008: https://www.cl.cam.ac.uk/~rnc1/folly.pdf
- RFC 9576, Privacy Pass architecture: https://www.rfc-editor.org/rfc/rfc9576.html
- RFC 9578, Privacy Pass issuance: https://www.rfc-editor.org/rfc/rfc9578.html
