# PCELL / GCellTherapy production-readiness audit — 2026-12-27

## Scope and evidence

This audit reviewed the current `main` source tree, the latest Vercel Production deployment, the live Persian and English homepages, the global atlas, trial-outcome intelligence, literature, regulatory guidance, company directory, product registry, funding, patents, scientist directory, biobank directory, source-health page, `robots.txt`, `sitemap.xml`, GitHub Actions history, open pull requests, and the linked Neon project metadata.

Production deployment inspected: `b10014b27880081706b7b50da8f2c9aabfa77841` (Vercel state `READY`).

## Verified strengths

- The production domain serves both Persian and English homepages.
- The global clinical atlas is live and reports its source as ClinicalTrials.gov, with a stated sample-size and methodology caveat.
- Trial-outcome intelligence can fall back to ClinicalTrials.gov when the PCELL database is unavailable.
- Literature search can retrieve records from public literature indexes.
- The regulatory guide distinguishes trial registration, clinical-trial authorization, GMP/site status, and marketing authorization.
- The biobank directory has 27 curated records with source links and explicit distinctions between accreditor-listed, independent-directory, and directory-listed records. Its globe markers use approximate city-level coordinates, not facility entrance coordinates.
- `robots.txt` is available and blocks API and private editorial paths. The bilingual sitemap is available.
- The latest push validation, Python tests, collector tests, web validation, and mobile/accessibility QA completed successfully.

## Blocking issue: Neon quota

The scheduled Preview `Collect` workflow on 2026-12-27 failed while opening the Preview migration database connection. The provider returned an account/project quota-exceeded error. The workflow's isolation preflight passed; the failure occurred at the database connection step, before collectors could run.

Consequences observed on the live site:
- The source-health page reports the database quota limit and says source telemetry is unknown.
- The homepage index metrics are unavailable, although separate public-source fallbacks still show live trial and literature records.
- Company, patent, and scientist database-backed directories report an unavailable state.
- The product page previously rendered an unavailable database as though the index were simply empty. Manufacturing, safety and gene-delivery modules also converted unavailable database reads into zero counts. This audit branch corrects those states, provides direct official FDA/EMA references, and uses the existing public ClinicalTrials.gov fallback for gene-delivery records.

No paid Neon upgrade, quota purchase, production migration, production collector activation, or database write was performed. Neon project metadata indicates the quota reset date is 2027-01-01. Re-run Preview collection only after the provider quota is available again.

## Changes merged into main (PR #424 and #425)

1. Added `getRegulatoryProductsWithStatus()` so a successfully queried empty product registry is distinct from a database outage; retained the existing list-returning helper for compatibility.
2. Updated the product registry UI to show an honest database-unavailable state, avoid false zero/empty claims, and link directly to official FDA CBER and EMA references.
3. Added complete bilingual canonical, Open Graph, and Twitter metadata to the atlas page.
4. Added dedicated bilingual metadata to trial-outcome intelligence.
5. Added a public ClinicalTrials.gov fallback to gene-delivery intelligence when the PCELL database is unavailable, with an explicit notice that the registry sample is not the internal archive.
6. Preserved unknown status (rather than false zero counts) for manufacturing and regulatory/safety signal dashboards during database outages.
7. Added regression tests for outage-state and metadata contracts across the affected modules.
8. Merged PR #425: corrected unavailable-vs-empty states in grants, global radar, competitive intelligence, breakthroughs, trial-change monitoring, and daily briefing; competitive intelligence now uses the public ClinicalTrials.gov fallback.

## Validation and deployment status

- PR #424 was merged into `main` as commit `5e3d8f846fafb431b371b412c4f88d06c9d2118b`.
- GitHub Actions passed: 258 Node security/regression tests, TypeScript type-check, production build, Python unit tests, and collector compilation/tests.
- Vercel did not publish the merged commit. Its GitHub deployment check reported `api-deployments-free-per-day` (more than 100 deployments in the free daily window; retry in 24 hours). The current Production alias therefore remains on `b10014b27880081706b7b50da8f2c9aabfa77841` until a new Production deployment succeeds.
- A Vercel Preview deployment exists for an earlier audit-branch commit, but it is protected by SSO and is not a substitute for validating the final merged build in Production.

## Open pull-request review

The repository had 22 pre-existing open pull requests at the time of this audit. Several are drafts or depend on stacked feature branches. They were not merged blindly:
- PR #122 is explicitly marked as superseded on current `main`; its remaining detail-page SEO ideas require selective porting, not direct merge.
- PRs #30–34 contain useful publication-date and feed-order provenance improvements, but are draft, non-mergeable against current `main`, and overlap collector/UI files. They need a coordinated rebase and test review before porting.
- PR #35 changes entity-key normalization to prevent long-name collisions. Its own documentation requires a read-only reconciliation audit before any collector rerun; merging it without a reviewed legacy-key plan could create duplicate entities or orphaned links.
- PR #41 adds a large read-only Preview-to-Production schema preflight. It is still a draft and should be reviewed before production collector activation, but it does not resolve the current Neon quota limit.
- PRs #79–89 form a stacked member-authentication, private messaging, Q&A, collaboration and event-management sequence. They need a separate security/privacy review and should not be merged as isolated fragments.
- PRs #59 and #99 depend on unmerged feature branches; they are not standalone changes against `main`.
- PR #57 adds Google Cloud Translation and explicitly requires enabling a billable Google Cloud API. It was not adopted because it conflicts with the free-first operating constraint.
- PR #58 introduces Developer API tables, key provisioning and a database migration. It requires a separate migration and admin-token review; it was not applied while Neon is quota-blocked.
- PR #18 is a stale dashboard-count fix that is non-mergeable; current `main` already contains newer dashboard and outage-state handling.

## Remaining release blockers

- Neon quota recovery and successful Preview collector execution.
- Re-check source-health telemetry and data freshness after the quota resets.
- Verify and, where needed, backfill FDA/EMA product records, company entities, patent records, and scientist profiles from approved public sources.
- Re-run the Vercel Production deployment and live page checks after the free daily deployment cap resets; verify the new Production commit and all updated UI states.
- Confirm domain-level indexing in Google Search Console and Bing Webmaster Tools; the existence of a sitemap alone does not prove indexing.
- Complete a full source-by-source provenance review for the 27 biobank records before presenting the directory as comprehensive.

## Safety boundary

No Production database writes or migrations were run. No secrets were read into the report. No paid integrations were enabled. The code changes are merged, but they are not yet live on the custom domain because Vercel's free daily deployment limit blocked the Production release. No claim is made that the database, collector schedule, global registry coverage, or all pending pull requests are complete.
