# Production schema promotion plan (review only)

Status: **BLOCKED — planning document only. No SQL in this document is approved for execution.**

This plan records the read-only Preview/Production comparison performed against Neon project `pcell` on 2026-12-11. It is deliberately not an executable migration.

## Observed baseline

The direct catalog comparison returned 428 schema objects on Preview and 95 on Production:

- Preview: 18 public tables.
- Production: 5 public tables.
- Preview-only tables: 13.
- Missing columns on shared tables: 16.
- Incompatible shared-column signatures: 0.
- Missing constraints on shared tables: 3.
- Missing indexes on shared tables: 3.
- Changed shared constraint/index definitions: 0.

Preview-only tables observed:

- `editorial_queue`
- `intelligence_entities`
- `intelligence_sources`
- `newsletter_campaign_deliveries`
- `newsletter_campaign_dispatches`
- `newsletter_campaign_events`
- `newsletter_campaigns`
- `newsletter_rate_limits`
- `newsletter_subscribers`
- `provider_runs`
- `story_entity_links`
- `story_evidence_groups`
- `trial_field_change_events`

Missing columns on shared tables observed:

- `news_items.completion_date`
- `news_items.conditions`
- `news_items.countries`
- `news_items.enrollment_count`
- `news_items.external_id`
- `news_items.interventions`
- `news_items.patent_applicant`
- `news_items.patent_application_number`
- `news_items.patent_filing_date`
- `news_items.patent_publication_number`
- `news_items.results_available`
- `news_items.source_confidence`
- `news_items.start_date`
- `news_items.study_type`
- `news_items.trial_status`
- `trial_snapshots.snapshot_data`

Three missing NOT NULL constraints correspond to Preview's `news_items.conditions`, `news_items.countries`, and `news_items.interventions` columns. Three missing indexes observed are `news_items.idx_news_external_id`, `news_items.idx_news_trial_status`, and `trial_change_events.idx_trial_events_nct`.

## Important source-to-schema inconsistencies

The current `collectors/migrations.py` on main describes more schema changes than were observed in the Preview catalog:

- It declares `patent_publication_date`, `patent_grant_date`, `patent_family_id`, and `patent_family_source` on `news_items`; these were not present in the observed Preview schema.
- It declares `entity_alias_candidates`; this table was not present in the observed Preview schema.
- Preview contains `intelligence_sources` and `provider_runs`, whose creation was not found in that migration file.

Therefore, the observed Preview schema cannot yet be treated as a complete, authoritative representation of the repository's intended schema. Determine which other migration/provider paths own these objects before designing a production rollout. Do not assume that a successful collector workflow proves every migration statement was applied to the inspected branch.

## Proposed gated rollout (not authorized)

1. **Identity and provenance**
   - Independently verify the exact Neon branch identity for both configured connection endpoints.
   - Record branch IDs, database name, role, and observation timestamp without exposing credentials.
   - Reconcile the GitHub Actions Preview secret destination with the Neon branch inspected manually.
2. **Schema inventory**
   - Inventory every schema creator/migration path in the repository, including provider-specific table creation.
   - Re-run read-only catalog comparison after the inventory is reconciled.
   - Resolve the four migration-vs-Preview inconsistencies listed above.
3. **Data preconditions**
   - On a disposable isolated clone only, assess existing values before adding NOT NULL, CHECK, UNIQUE, or foreign-key constraints.
   - Identify duplicate keys, nulls, invalid enum values, orphan references, and sequence/identity state.
   - Define explicit backfill rules and rollback/restore criteria.
4. **Migration design**
   - Split additive nullable columns, deterministic backfills, constraint validation, index creation, and new tables into separately reviewable steps.
   - Prefer staged constraints (where supported) and validate before enforcing.
   - Assess lock duration, table size, index build strategy, and application compatibility.
   - Keep newsletter delivery/dispatch tables out of any automatic rollout until their operational semantics and data-retention requirements are reviewed.
5. **Isolated rehearsal**
   - Restore/clone Production to a disposable Neon branch.
   - Apply the reviewed migration only to that disposable branch after explicit approval.
   - Run schema checks, application tests, collector dry-runs or isolated tests, and rollback rehearsal there.
6. **Production change window**
   - Requires a separate, explicit approval naming the exact Production branch and the exact migration commit.
   - Take and verify a restorable backup/restore point.
   - Pause writers/collectors as required, apply only the approved migration, verify application health and data invariants, then resume.
   - No automatic Preview-to-Production row copy is proposed.

## Hard safety boundaries

- This document is planning only.
- Do not run `collectors/migrations.py`, `collectors/run_all.py`, provider collectors, or any DDL/DML as part of preflight.
- Do not merge or deploy this PR as a side effect of schema planning.
- Do not copy Preview application rows into Production.
- Any actual database change requires a new, explicit approval after the exact SQL, target branch, backup, and rollback plan are reviewed.
