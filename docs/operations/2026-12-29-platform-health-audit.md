# PCELL platform health audit — 2026-12-29

## Executive status

This is a read-only operational audit of the public PCELL deployment, GitHub repository, Vercel deployment metadata, and Neon project metadata. It does not authorize or perform a Production release, database write, migration, collector run, billing change, or credential change.

| Area | Observed state | Evidence / implication |
|---|---|---|
| Public site | `https://gcelltherapy.ir` serves Persian and English landing pages | Both localized pages expose canonical URLs, language metadata, viewport metadata, and index/follow directives. |
| Public data presentation | The homepage explicitly says the archived database is temporarily unavailable and shows separately sourced live-feed records | The visible live feed is not evidence that the full historical index is available. Keep the distinction clear in product copy and metrics. |
| GitHub | `MOKOOLI/pcell`, default branch `main` | Latest observed main commit: `d6ed327b487c80d35cb51f46220313afe152e368`. |
| Vercel | Latest observed Production deployment is `READY` from `main` at the commit above | This confirms deployment status, not application-level browser QA or database health. |
| Neon project | Project `pcell` exists in AWS us-east-2 | Project metadata reports quota reset at `2027-01-01T00:00:00Z`. |
| Neon Production branch | `production` branch is reported `ready` | A read-only catalog inspection could not run: Neon returned HTTP 402, stating the account/project exceeded its quota. No SQL write was attempted. |
| Neon Preview branch | `pcell-preview` is `archived` | It is not currently a usable active Preview compute. No restore/unarchive action was taken. |

## Confirmed CI and pull-request state

### PR #441 — platform landing page sitemap discovery
- Branch: `seo/include-platform-in-sitemap-20261228`
- Head: `c8be910f810988c9fcba96cc89cb97ce907b61f5`
- Validate, Python unit tests, and Web Validation completed successfully.
- Vercel Preview deployment was reported READY in the PR metadata.
- PR remains open; it was not merged because merging to `main` can trigger the Production deployment path.

### PR #442 — newsletter token endpoint request limits
- Branch: `security/bound-newsletter-token-request-bodies-20261228`
- Head: `e7762b9624b0623e73779936c0e718b5fa420951`
- Collector tests, Python unit tests, Web Validation, and Validate completed successfully.
- Vercel Preview deployment was reported READY in the PR metadata.
- PR remains open; it was not merged because merging to `main` can trigger the Production deployment path.

### Other open work observed
- PR #438 (duplicate PCELL title suffix) and PR #439 (reciprocal promotion) reported merge conflicts / `mergeable=false` at audit time. Rebase/revalidation is required before either can be considered.
- PR #440 (atomic public event rate limits) and PR #437 (public event rate-limit identity hardening) are merged into `main`.
- No Production database migration or collector execution was initiated as part of this audit.

## Data and reliability interpretation

1. Treat the full archived index as unavailable until a read-only query against the intended database succeeds.
2. Keep live registry/API fallback records visibly distinct from archived/indexed records, with provider, retrieval time, and original source link.
3. Do not convert a failed database read into a numeric zero. Prefer an explicit unavailable state and avoid stale metrics being presented as current.
4. Preserve the current fail-closed collector design: Preview workflows must verify the explicit isolation flag and approved Preview endpoint; Production collection must remain separately guarded.
5. Keep the static sitemap independent of Neon availability. The current sitemap implementation explicitly documents this resilience boundary.

## Recovery plan — free-first, no Production writes

### Gate A: after the reported Neon quota reset
- Recheck project quota and branch states.
- Confirm the intended Preview branch is active and isolated from Production before connecting.
- Run read-only catalog inspection first.
- Compare counts and freshness for `news_items`, `trial_snapshots`, source-health history, and collector-run records where those tables exist.
- Validate ClinicalTrials.gov coverage and Iran-site counts from stored source records, not from homepage display counts alone.
- Check duplicate identifiers, stale records, source provenance, and collector error history.

### Gate B: Preview-only recovery
- If the existing Preview branch remains archived, evaluate a safe Preview-only restore or replacement branch from the documented Preview baseline. Do not repoint application secrets until host matching is verified.
- Run schema migrations only with the Preview migration role and only after confirming the exact Preview endpoint host.
- Run collectors against Preview only; capture run IDs, counts, rejected records, and source freshness.
- Exercise read-only APIs and rendered pages against Preview.
- Do not copy Preview data into Production automatically.

### Gate C: Production release gate
Production deployment, Production schema changes, Production collectors, and Production data changes require a separate explicit approval after Preview validation. Keep the current Production environment and database untouched until that gate is passed.

## Follow-up checklist

- [ ] Recheck Neon quota after 2027-01-01T00:00:00Z.
- [ ] Restore/activate an isolated Preview compute and verify its endpoint host.
- [ ] Complete read-only schema and data-quality audit on Preview.
- [ ] Run Preview collectors and capture source-level coverage/freshness.
- [ ] Test public APIs, primary journeys, and mobile rendering on a reachable Preview deployment.
- [ ] Rebase and revalidate PRs #438 and #439.
- [ ] Review and merge PRs #441 and #442 only through the normal release gate.
- [ ] Obtain explicit Production approval before any Production migration, collector run, or release action.

## Expanded public-route QA — 2026-12-29

A second read-only content pass inspected the Persian and English homepages, the bilingual platform landing page, the sitemap and robots rules, and representative routes for clinical development, literature, products, funding, grants, investment, manufacturing, regulatory intelligence, opportunities, researchers, source health, evidence, competitive intelligence, and the developer hub.

### Confirmed public behavior

- Persian and English homepages render, and the bilingual platform landing pages expose CGT-specific titles, descriptions, and substantive module explanations.
- The live Production sitemap currently contains 92 URLs (46 per language). The /fa/platform and /en/platform landing pages were not present in that sitemap snapshot; PR #441 adds those two entries and remains unmerged.
- The homepage reports the archived index as temporarily unavailable and shows a separate public-source fallback of 8 live trials and 9 research records. These counts are fallback records, not total archive counts.
- The source-health page explicitly reports database_quota_exceeded and says source telemetry and indexed-data status are unknown. This corroborates the provider quota blocker without inferring table or row state.
- The researcher directory, product registry, grants data, investment metrics, manufacturing signal counts, and evidence graph report unavailable/unknown states rather than claiming that the underlying entities do not exist. The opportunity board currently reports zero published opportunities and states that its Production database foundation is not ready.
- The competitive-intelligence route falls back to a bounded sample of ClinicalTrials.gov records and explains that the sample is not the full global market. It distinguishes explicit technology tags from text mentions.
- The industry page describes a roadmap/request gateway, not an active transactional marketplace. It explicitly disclaims GMP certification, online transactions, and automatic purchasing.

### Brand and deployment follow-up

- The live homepage's visible hero and several module/footer strings used cell-therapy-only wording while its metadata and platform pages already described cell and gene therapy. PR #444 updates the Persian/English hero, relevant module labels, partner copy, footer and root default metadata. It is a source-only change and is still awaiting CI/Preview completion.
- PR #444 is separate from PR #443 and must be reviewed independently; neither PR authorizes Production deployment.
- The Vercel Preview URLs for the audit and brand-fix branches require Vercel authentication. Public content extraction therefore cannot verify the protected Preview render. Production public pages were inspected, but no visual browser, authenticated Preview, or interactive form test was performed.

### Refreshed pull-request and CI snapshot

- PR #441 and #442 remain open; their Validate, Python, Web Validation and (for #442) Collector test workflows passed. PR #443 is open and its Validate, Python and Web Validation workflows passed.
- PR #438 and #439 now report mergeable and their Python, Collector, Validate and Web Validation workflows passed; they still require normal review and release handling.
- PR #430 and #432 have passing GitHub Actions workflows, but their Vercel checks report a build-rate-limit/plan restriction. This is a Preview infrastructure blocker, not a failed application test.
- PR #444 has passed Python unit tests; Validate and Web Validation were still running at the time of this refresh, and its Vercel Preview was still building. Recheck before treating it as validated.
## Audit limitations

- Browser-based visual and interactive QA was not completed; the remote browser run was blocked by an insufficient automation-wallet balance. Static page content and metadata were inspected instead.
- Neon schema introspection was blocked by the provider's HTTP 402 quota response. No database structure or row-level state is inferred from that failed inspection.
- This report does not certify accessibility, performance, security, clinical validity, or regulatory compliance.
