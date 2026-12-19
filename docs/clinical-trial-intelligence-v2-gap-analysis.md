# Clinical Trial Intelligence v2 — repository gap analysis

**Reviewed against:** `main` at 2026-12-19  
**Related contract:** `docs/clinical-trial-intelligence-v2.md`  
**Scope:** read-only code review and unit-test hardening; no database or Production changes.

## Existing implementation confirmed

### Collector — `collectors/clinicaltrials.py`

- Calls ClinicalTrials.gov API v2 with bounded pagination (10 pages, 100 studies per page).
- Runs a global search and a dedicated Iran-location search, merging results by canonical NCT ID.
- Normalizes partial registry dates without inventing day/month precision.
- Extracts trial status, study type, phase, enrollment count and enrollment type, start/completion/primary-completion dates (raw and normalized), conditions, interventions, countries and results-section presence.
- Extracts bounded primary/secondary outcome measures with description and time frame, plus deduplicated collaborator names and registry-reported classes.
- Filters broad results through the PCELL CGT taxonomy and records provider telemetry and partial provider failures.

### Snapshot monitor — `collectors/trial_monitor.py`

- Builds deterministic JSON snapshots and SHA-256 fingerprints.
- Tracks enrollment semantics, all three timeline fields, structured outcomes and collaborators as well as core trial metadata.
- Creates baselines for new studies and upgrades older snapshots missing newly tracked fields without emitting false change events.
- Compares the tracked field set and records both legacy snapshot events and normalized field-level events.
- Updates `last_seen_at` when no tracked field changes.

### Upsert/event path — `collectors/common.py`

- Refreshes existing trial rows conservatively and does not replace known values with blank text, nulls or empty arrays.
- Emits field-level changes only when an existing row is actually being refreshed.
- Normalizes date/list values for deterministic comparison; empty optional outcome/collaborator arrays do not create false deletion events.
- Canonicalizes source URLs before conflict handling.

### Tests and schema

- `collectors/tests/test_clinicaltrials_metadata.py` covers outcomes, collaborators, bounds, malformed provider payloads and false-deletion protection.
- `tests/test_trial_monitor.py` covers deterministic fingerprints and field-level event semantics; this review adds explicit snapshot-upgrade and structured-field regression cases.
- `collectors/migrations.py` and the ordered SQL migrations remain the schema authority.

## New offline implementation in this branch\n\n- `collaborator_entity_candidates` derives deterministic organization-candidate keys from ClinicalTrials.gov collaborator names.\n- Each candidate retains the NCT identifier, registry field path, registry class, original display name, match key, and an explicitly unresolved review status.\n- Matching normalizes Unicode, case, punctuation, and whitespace only. It deliberately preserves legal suffixes, so `Inc.` and `Ltd.` names are not silently merged.\n- Candidate confidence describes the source evidence (`registry_named_collaborator`); it is not proof of legal identity or an approved entity link.\n- This is an offline extraction layer only. It does not write to Neon, create canonical entities, or alter trial records. Persistence is deferred until the schema and isolated Preview database can be verified.\n\n## Collaborator candidate persistence added in this branch

- ClinicalTrials.gov ingestion now attaches deterministic collaborator candidates to each accepted trial record.
- `save()` persists candidates in the additive `trial_collaborator_entity_candidates` table after the parent `news_items` row is available, in the same database transaction.
- Candidate refreshes are idempotent by `(news_item_id, match_key)` and update source evidence fields without resetting a human review decision.
- The migration is a new file (`20261219_01`); previously released migrations remain immutable.
- Candidate records remain unresolved by default. This does not create canonical entities, approve aliases, or merge organizations.
- Persistence is gated by `PCELL_TRIAL_COLLABORATOR_CANDIDATES_ENABLED=true`; leave unset/false until the migration is applied and verified in isolated Preview. The migration and persistence path are not live-verified while Neon quota access is blocked.

## Derived trial-change taxonomy added

- Each normalized field-level change now receives a stable category: status, enrollment, timeline, outcomes, collaboration, interventions, geography, results availability, trial design, or record metadata.
- The category is stored on the field-level event row and indexed for category-oriented queries.
- Legacy `trial_change_events` records and their `change_type` semantics remain unchanged.
- Categories describe registry-record changes only. They are not clinical efficacy, safety, or quality judgments.
- The additive migration is `20261219_02_trial_change_event_categories.sql`; live application and event backfill are not verified while Neon quota access is blocked.

## Remaining verified gaps

| Area | Current state | Remaining work |
|---|---|---|
| Enrollment and timeline | Structured values and raw precision are extracted and tracked | Add UI filters/labels that distinguish anticipated vs actual enrollment and partial dates consistently |
| Outcomes | Primary/secondary measures, descriptions and time frames are stored | Add outcome-focused filters and evidence-aware comparison; do not treat registry outcomes as proof of efficacy |
| Collaborators | Names and registry classes are stored and tracked | Resolve organizations to canonical entity IDs with reviewable provenance |
| Change taxonomy | Exact changed fields are recorded | Add stable derived event categories while preserving existing field names and historical event compatibility |
| Signal layer | Raw changes are available | Add explainable indicators linked to event IDs; do not create an opaque efficacy score |
| Failure behavior | Provider failures are recorded and conservative upserts retain prior values | Add integration tests for partial API failure against an isolated Preview database |
| Production evidence | Code, tests and deployment can be inspected independently | Confirm live schema, row counts, recent collector runs and representative records only after Neon access is restored |

## Safety and compatibility constraints

1. The collector module is named `clinicaltrials`; `collectors/run_all.py` also runs `trial_monitor` separately.
2. Do not interpret a missing registry field as proof that an event did not occur.
3. Do not convert a registry outcome into a clinical efficacy conclusion.
4. Do not remove legacy event fields or change historical event semantics without an additive compatibility plan.
5. Do not run migrations or collectors against Production while database quota access is blocked or Production credentials/role separation are unverified.
6. Preview testing must remain isolated and use only its dedicated credentials.

## Next implementation sequence

1. Add outcome-focused read-only UI filters and stable change-category labels.
2. Add entity-resolution candidates for trial collaborators, with human review before canonical linking.
3. Add isolated Preview integration tests for provider partial failures, idempotent upserts and snapshot upgrades.
4. After Neon access returns, verify schema migration state and representative records before any Production collector activation.

## Verification boundary

This document and its unit tests describe repository behavior only. They do not prove that GitHub environment secrets/variables are configured, that the live database contains every expected field, that the current collector has run successfully, or that Production ingestion is active.
