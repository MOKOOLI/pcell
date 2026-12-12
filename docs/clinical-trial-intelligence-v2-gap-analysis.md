# Clinical Trial Intelligence v2 — repository gap analysis

**Reviewed against:** `main` at 2026-12-11  
**Related contract:** `docs/clinical-trial-intelligence-v2.md`  
**Scope:** read-only code review; no database or Production changes.

## Existing implementation confirmed

### Collector — `collectors/clinicaltrials.py`

- Calls ClinicalTrials.gov API v2.
- Uses pagination with a 10-page cap and page size 100.
- Runs a global search and a separate Iran-location search, merging records by NCT ID.
- Normalizes NCT IDs and registry dates.
- Extracts status, study type, phase, enrollment count, start/completion dates, conditions, interventions, countries, results-section presence, and lead sponsor.
- Filters broad search results through the existing technology taxonomy before indexing.
- Stores source confidence as `primary_registry`.
- Records provider telemetry and surfaces partial provider failures.

### Snapshot monitor — `collectors/trial_monitor.py`

- Builds deterministic JSON snapshots and SHA-256 fingerprints.
- Creates a baseline for new studies.
- Upgrades legacy snapshots with null `snapshot_data` without emitting false change events.
- Compares a fixed field list and stores a before/after event when the snapshot changes.
- Updates `last_seen_at` when no change is observed.

### Upsert/event path — `collectors/common.py`

- Refreshes existing clinical-trial rows conservatively.
- Avoids replacing known values with blank text, nulls, or empty arrays.
- Emits field-level changes for a separate event table during upsert.
- Canonicalizes source URLs before conflict handling.

### Database — `collectors/migrations.py`

- Adds structured trial fields to `news_items`.
- Maintains snapshot and change-event tables/indexes.
- Includes a field-level event table for trial updates.

## Verified gaps against the v2 contract

| Area | Current state | Required work |
|---|---|---|
| Enrollment semantics | Count is stored; enrollment type is included only in display summary | Persist anticipated/actual type as a structured field and compare only like-for-like values |
| Timeline | Start and completion dates are stored | Add primary completion date and preserve registry date precision |
| Outcomes | Not extracted into structured fields | Extract primary and secondary outcome measures with bounded text |
| Collaborators | Lead sponsor is stored | Preserve source-reported collaborator names separately |
| Snapshot comparison | Existing monitor compares a fixed field set | Extend snapshot fields only after additive schema mapping |
| Event taxonomy | Existing events identify changed field names | Add deterministic event categories while retaining exact field names |
| Modality tags | Existing taxonomy classifier supplies technology tags | Preserve original intervention text and tag-rule/version metadata |
| Signal layer | Raw changes are recorded | Add explainable derived indicators linked to event IDs; no composite efficacy score |
| Failure behavior | Provider failures are recorded; previous values are conservatively retained | Add explicit tests proving failed/partial fetches never erase the last successful snapshot |

## Important compatibility notes

1. The collector is called `clinicaltrials`, not `clinical_trials`.
2. The current schema is managed by `collectors/migrations.py`; no Prisma schema was found at the conventional path.
3. `collectors/run_all.py` runs both `clinicaltrials` and `trial_monitor` as separate modules.
4. The general collector workflow is manual-dispatch only and is gated behind the explicit Preview-isolation repository variable and Preview database secret.
5. Do not enable a scheduled Production write as part of this feature.
6. Do not interpret a missing registry field as evidence that the event did not occur.
7. Do not change existing event semantics or remove legacy fields without a compatibility migration.

## Recommended implementation order

1. Add tests first for date precision, enrollment type, outcomes, collaborator normalization, and snapshot diff behavior.
2. Add additive nullable columns / JSON fields through the existing migration mechanism.
3. Extend collector extraction and the conservative upsert allowlist together.
4. Extend snapshot payload and field comparison in lockstep with the schema.
5. Add event category mapping as a derived attribute; preserve existing field-level records.
6. Add read-only API/UI timeline views and filters.
7. Run all collector and security tests against an isolated Preview database only.

## Current verification boundary

This review confirms repository code and workflow configuration only. It does not prove that GitHub Actions secrets/variables are configured, that a Preview collection has run successfully, that the live database contains every expected field, or that the latest code is deployed to Production.
