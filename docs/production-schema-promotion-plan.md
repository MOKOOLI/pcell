

## Repository schema ownership map (static source review, 2026-12-11)

A repository-wide Python-file inventory found that schema ownership is distributed. This is a static review of source files on `main`; it does not prove which code path ran against either Neon branch.

| Schema object / area | Source of schema definition or creation | Operational implication |
|---|---|---|
| `news_items`, newsletter tables and their baseline indexes | `db/schema.sql`, loaded by `collectors/init_db.py` | This is a second schema-definition source alongside `collectors/migrations.py`; reconcile both before preparing a single canonical migration. |
| Trial snapshot and change-event tables | `collectors/migrations.py` creates them; `collectors/trial_monitor.py` consumes and updates them | The monitor assumes the migration schema already exists and expects the newer trial columns on `news_items`. |
| Entity registry and relationship tables | `collectors/migrations.py` creates `intelligence_entities`, `story_entity_links`, and `entity_alias_candidates`; `collectors/entities.py` writes to them | Preview's missing `entity_alias_candidates` is a concrete migration-vs-observed-schema discrepancy. |
| Editorial review queue | `collectors/migrations.py` creates `editorial_queue`; `collectors/editorial_queue.py` writes to it | Runtime module assumes schema exists. |
| Evidence grouping | `collectors/migrations.py` creates `story_evidence_groups`; `collectors/story_verification.py` refreshes its contents | Static source contains `DELETE FROM story_evidence_groups`; never execute this module as part of a schema preflight or rehearsal against a shared database. |
| Source catalog | `collectors/source_registry.py` contains runtime `CREATE TABLE IF NOT EXISTS intelligence_sources` | Schema is created by a runtime module, not by the inspected central migration file. Separate this DDL from routine collector execution in a future design. |
| Provider run ledger | `collectors/provider_health.py` contains runtime `CREATE TABLE IF NOT EXISTS provider_runs` | Same concern: runtime DDL currently owns part of the schema. |

### Additional blockers surfaced by this inventory

- `db/schema.sql` defines newsletter tables and indexes that overlap with `collectors/migrations.py`. Maintain one canonical, versioned schema history rather than allowing independent definitions to drift.
- The inspected `db/schema.sql` includes `idx_news_trial_status` and `idx_news_external_id`, while the catalog comparison found those indexes missing on Production. This is evidence that the file's presence in the repository is not evidence it was applied to Production.
- The runtime-created `intelligence_sources` and `provider_runs` tables explain why those Preview objects were not found in `collectors/migrations.py`; their presence still needs provenance confirmation.
- `story_verification.py` is not a harmless read-only verifier: it deletes existing evidence-group rows before rebuilding them. Keep it out of all preflight and migration validation commands unless a separately reviewed isolated test explicitly authorizes that behavior.
- A future canonicalization change should make runtime collectors fail clearly when required schema is absent, rather than silently owning DDL as a side effect of data collection.

This source map refines the earlier discrepancy list: some differences are caused by schema definitions living in multiple files and runtime modules. It does not remove the requirement to explain the observed absence of `entity_alias_candidates` and the four patent fields from the inspected Preview catalog.
