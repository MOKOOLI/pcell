# Clinical trial metadata v2 — implementation status

## Implemented on `feat/clinical-trial-intelligence-v2`

- Added additive `news_items` columns for `enrollment_type`, `primary_completion_date`, and raw registry date strings for start, completion, and primary completion dates.
- ClinicalTrials.gov ingestion now extracts enrollment type and primary completion date.
- Raw date strings retain registry precision (day, month, or year); the existing DATE columns remain for compatibility and continue to use a normalized first-of-month / first-of-year representation when the source date is partial.
- Upsert conflict handling preserves known values when incoming fields are blank or NULL.
- Field-level change detection and trial snapshots include the new metadata.
- Added focused unit tests for date normalization and an isolated, database-free GitHub Actions unit-test workflow.

## Safety boundary

No database migration has been executed and no collector has been run. The migration is additive and will execute only when the existing collector entry point runs against its configured database. The existing collection workflow remains gated behind the explicit isolated-Preview flag and Preview database secret.

## Next slice

Add structured primary and secondary outcome measures and collaborators, including stable source provenance and snapshot/change-event coverage.
