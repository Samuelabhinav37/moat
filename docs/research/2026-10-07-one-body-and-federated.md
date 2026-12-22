# Moat and Cluster as one body, and how the federated part gets built

Written 2026-10-07. It builds on `docs/federated-learning-plan.md` and on the Cluster research from
2026-10-06 (`cluster-inspect/research/2026-10-06-founder-strategy-open-source-ethics-federated.md`).
Read this for what changed since then and for the build order.

## The direction, in one paragraph

Cluster protects email. Moat protects the web. Each works fully on its own. When both are installed
they share three things: one library of detection code, one signed data file, and a local message
channel. Shared learning happens only in Moat, because Google's Workspace policy forbids training a
shared model on Gmail data. Cluster keeps a personal model on the device.

## What changed since the plan was written

1. **Cloudflare's DAP code is archived.** `cloudflare/daphne` was archived in April 2026. The plan's
   idea of running our aggregator as a Cloudflare Worker no longer has a maintained base. Janus
   (ISRG, Rust) is the one open-source aggregator still in active development, and it needs a normal
   server with Postgres.
2. **Divvi Up is in production.** ISRG reported in July 2026 that Divvi Up processes billions of
   contributions, including from Firefox. It supports counts, sums, histograms and vectors. You can
   use Divvi Up for one role and run the other yourself.
3. **That answers the "second aggregator" question.** The plan said a second organisation must run
   the other half. ISRG running one aggregator and Moat running the other already gives two
   organisations, which is the same setup Firefox uses. Neither half alone can see a single update.
4. **The DAP draft is at version 18 or 19** (May 2026), still not an RFC. `divviup-ts` is still
   maintained (last push 2026-09-30). Expect one breaking upgrade before it is final.
5. **Moat's scam list was dead.** The jarelllama list Moat uses stopped updating in spring 2025 and
   blocks 18 top-10k sites (surveymonkey.com, rei.com). HaGeZi's "Fake" list is updated daily, uses
   GPL-3.0 like Moat, and has no entry in the top 50k sites. This matters for the shared data file:
   both extensions should take scam domains from the same maintained source.

## Part 1: the shared pieces

### 1a. Shared library (`@moat-cluster/shield`, Apache-2.0)

Code both extensions already have in two copies, or need:

| Piece | Moat today | Cluster today |
|---|---|---|
| Ed25519 signed-file check | `src/background/liveSignature.ts` | `src/lib/datasetSignature.ts` (says it copies Moat's) |
| Public Suffix List, registrable domain | not used in the extension | `publicSuffix.ts` (10,334 rules) |
| Lookalike and punycode checks | `PROTECTED_DOMAINS` only | `punycode.ts`, combosquat check |
| Brand list | none | signed brand allow-list |

How to share it: start with a plain folder in a new small repo, added to both as a git submodule.
Move to an npm package only when a third consumer appears. Both build with esbuild or Vite, so plain
TypeScript source works without a publish step. License it Apache-2.0 so it can sit inside both
GPL-3.0 extensions.

### 1b. One signed data file

Publish one file next to `live/security-domains.json`, for example `live/shield.json`, signed with
the key Moat already uses. Contents: scam and phishing domains, the brand list, and later the model
weights. Cluster already verifies the same signature format, so it only needs Moat's public key.
Cluster's GitHub Pages publishing never worked (Pages is off). Serving both from Moat's existing
pipeline removes that problem.

### 1c. The local link between the two extensions

- Chrome: add `externally_connectable: { "ids": ["<other extension id>"] }` to both manifests and
  listen with `runtime.onMessageExternal`. Without the key, any extension can message them.
- Firefox supports the `ids` part of `externally_connectable` too. Firefox add-on ids are fixed in
  the manifest, so this works there as is.
- Chrome ids only become fixed after the first store upload. Set a `key` in each manifest before
  submitting, so the unpacked build and the store build get the same id. Moat has not been
  submitted yet, so this is the moment to do it.
- Messages, all small and versioned: `hello` (versions, what each side offers), `domainsSeen`
  (Cluster to Moat: domains from held scam email, so Moat can warn on a click), and `verdict`
  (Moat to Cluster: "this link's site is on the scam list").
- Cluster's test that asserts `externally_connectable` is undefined (`security.test.ts:47`) changes to
  assert the exact id list.
- The Gmail firewall from the plan still holds: anything from Cluster is tagged
  `source: "cluster"` and can never reach Moat's training data. A unit test enforces it.

## Part 2: the federated part, step by step

What the phases are for: Phase 1 gives every user value with no upload. Phase 2 only pays off with
thousands of opted-in users. So build Phase 0 and Phase 1 now, and keep Phase 2 designed but parked.

### Phase 0: offline model (now)

- Training data: HaGeZi Fake and malware-filter phishing domains as scams, Tranco top sites as
  known good. Check each licence. Leave OpenPhish out (its community terms forbid this use).
- Features from the host name and page shape only, as listed in the plan.
- Model: logistic regression, a few hundred weights. Train in a Node script under `scripts/`.
- Success test: on a held-out set, it flags new scam domains that are not on any list yet, with
  close to zero hits in the Tranco top 50k. If it can't do that, stop here.

### Phase 1: on the device (next)

- Ship the weights inside the signed shared file.
- Score only hosts that are not on any list and only show a soft warning (never a hard block) for
  a high score.
- The user's taps on the warning ("This is a scam" / "This site is fine") tune a personal copy
  stored locally. Nothing leaves the device, so Moat's privacy promise does not change.

### Phase 2: opt-in shared learning (parked until about 5,000 weekly users)

- Each opted-in device clips its weight change, adds noise, and sends it with DAP using
  `divviup-ts`, as a fixed-point vector sum (Prio3 SumVec). Each update is a few KB.
- Divvi Up runs the leader. Moat runs a Janus helper on a small VM with Postgres (expect about
  $10 to $20 a month). A Cloudflare Worker can't host Janus.
- Weekly rounds, at least 1,000 contributors, then the release gate from the plan (a person signs
  every new model, and the model can only add warnings automatically).
- Store and privacy changes before launch: Firefox's `data_collection_permissions` moves from
  `none` to an optional category, the Chrome Web Store disclosures change, and `PRIVACY.md`
  gets an opted-in section.

### A cheaper source of labels: one-tap reports

User reports that a person reviews are often worth more than federated updates at small scale.
Moat already has `report-worker/`. A "Report this site" tap that sends only the host name, with
consent each time, feeds the same signed list after review. This works from the first user and
needs no new crypto. It is the right thing to build before Phase 2.

## Recommended order

1. Swap the scam source to HaGeZi Fake and add the popular-site guard (in the Moat fix plan).
2. Set fixed Chrome ids with `key` in both manifests before the store submission.
3. Create the shared library and move the signed-file check into it first.
4. Publish the shared signed file from Moat's pipeline and point Cluster at it.
5. Add the local link (`hello`, `domainsSeen`, `verdict`) with the Gmail firewall test.
6. Phase 0 offline model. Go on only if it passes its test.
7. Phase 1 on-device scoring with soft warnings.
8. One-tap reporting with human review.
9. Phase 2 when the user count supports it.

## Decisions for the founder

1. Fix the Chrome ids now with a manifest `key`? (Recommended, before the first store upload.)
2. Is Divvi Up as leader plus a Moat-run Janus helper acceptable as the "two organisations"?
3. Which training sources are allowed (HaGeZi Fake GPL-3.0, malware-filter, Tranco)?
4. One-tap reporting before federated learning?

## Sources

- Divvi Up, "Production Multi-Party Computation Is Here", 2026-07-22: https://divviup.org/blog/pepr-26/
- DAP draft 18, May 2026: https://www.ietf.org/archive/id/draft-ietf-ppm-dap-18.html
- Janus: https://github.com/divviup/janus
- Daphne (archived 2026-04): https://github.com/cloudflare/daphne
- MDN, `externally_connectable` (Firefox supports `ids`): https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/externally_connectable
- HaGeZi DNS blocklists (GPL-3.0): https://github.com/hagezi/dns-blocklists
- jarelllama Scam-Blocklist (list last modified 2025-03-20): https://github.com/jarelllama/Scam-Blocklist
