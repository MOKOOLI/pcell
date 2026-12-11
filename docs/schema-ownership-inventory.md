# Schema ownership inventory (static review)

This document records the current schema-definition ownership visible in the repository.
It is an inventory for planning only: it does not execute SQL, infer that a migration
has been applied, or authorize any Preview/Production change.

## Current definition map

| Object family | Current definition / mutation source | Runtime behavior | Consolidation target |
|---|---|---|---|
| `news_items` | `db/schema.sql`; additional columns and a source-type constraint are also declared in `collectors/migrations.py` | `collectors/init_db.py` executes `db/schema.sql`; migrations separately alters the table | One canonical baseline plus explicit, versioned migrations; remove duplicate ownership |
| Newsletter tables (`newsletter_*`) | `db/schema.sql` and overlapping `CREATE TABLE/INDEX IF NOT EXISTS` statements in `collectors/migrations.py` | Bootstrap and migration paths can both declare the same objects | Keep one canonical owner and make the other path call/version-check it |
| Trial monitoring (`trial_snapshots`, `trial_change_events`, `trial_field_change_events`) | `collectors/migrations.py` | Trial collector code consumes and writes these structures | Versioned migration ownership; collectors must not create schema |
| Entity and editorial tables (`intelligence_entities`, `entity_alias_candidates`, `story_entity_links`, `editorial_queue`) | `collectors/migrations.py` | Entity/editorial modules consume and write the tables | Versioned migration ownership |
| Story evidence (`story_evidence_groups`) | `collectors/migrations.py` | `collectors/story_verification.py` rebuilds derived rows; its current implementation issues a table-wide `DELETE` before reinserting | Keep table DDL in migrations; keep collector limited to explicitly approved data refresh behavior |
| Source registry (`intelligence_sources`) | Inline `CREATE TABLE IF NOT EXISTS` in `collectors/source_registry.py` | The source-registry collector creates the table and upserts source metadata | Move DDL to a versioned migration; collector should fail clearly if schema is absent |
| Provider telemetry (`provider_runs`) | Inline `CREATE TABLE IF NOT EXISTS` in `collectors/provider_health.py` | Provider telemetry writer creates the table before inserting a run | Move DDL to a versioned migration; writer should fail clearly if schema is absent |
| Collector health history (`collector_runs`) | Inline `CREATE TABLE IF NOT EXISTS` in `collectors/health.py` | `health.record()` creates the table before inserting each run; exceptions are swallowed and logged | Add to canonical versioned schema ownership; change writer to fail/alert observably when required schema is absent |
| Daily briefing archive (`daily_briefings`) | Inline `CREATE TABLE IF NOT EXISTS` in `collectors/daily_briefing.py` | `daily_briefing.run()` creates the table before querying and upserting the daily digest | Add to canonical versioned schema ownership; remove DDL from the collector only after a reviewed rollout |

## Verified repository entry points

- `collectors/init_db.py` reads and executes `db/schema.sql`.
- `collectors/migrations.py` contains both additive `ALTER TABLE` statements and multiple table/index definitions.
- `collectors/source_registry.py` creates `intelligence_sources` from its `run()` path.
- `collectors/provider_health.py` creates `provider_runs` from its telemetry-write path.
- `collectors/health.py` creates `collector_runs` inside `record()`.
- `collectors/daily_briefing.py` creates `daily_briefings` inside `run()`.
- `collectors/story_verification.py` deletes all rows from `story_evidence_groups` before rebuilding that derived table. This is a data mutation, not schema DDL, and must not be used as a schema-preflight or migration test.

## Newly confirmed implementation blockers

- The first full pass over the 25 Python modules in `collectors/` found two additional runtime DDL sites that were absent from the earlier focused inventory: `collector_runs` in `health.py` and `daily_briefings` in `daily_briefing.py`. The previous inventory was therefore incomplete.
- `collectors/migrations.py` currently executes an unversioned statement list and then separately creates `trial_snapshots` and `trial_change_events`. The nearby comment says `trial_snapshots` is created by `trial_monitor`, but the inspected `trial_monitor.py` contains no DDL; the comment is stale and should be corrected as part of the migration refactor.
- `intelligence_sources` and `provider_runs` are present in the inspected Preview catalog, but their definitions are still embedded only in runtime modules; they are absent from the inspected baseline and migration statement list. Their Preview presence does not establish a reproducible fresh-install or upgrade path.
- The inspected Production schema is also missing `collector_runs` and `daily_briefings` (read-only catalog comparison); removing their runtime DDL before a reviewed migration path exists would break those writer paths.
- The current migration function has no version ledger/checksum mechanism. It must not be treated as a deterministic, replay-safe migration runner.
- Removing runtime DDL before a reviewed migration path exists would make deployments against the currently inspected Production schema fail when those writers execute. Therefore code-removal changes are blocked until schema definitions, migration ordering, and environment rollout are separately reviewed.

## Required consolidation rules

1. Assign every table, constraint, and index one canonical schema owner.
2. Represent every post-baseline change as an ordered, versioned migration with an explicit version ledger.
3. Keep collectors and request-time application code free of `CREATE`, `ALTER`, `DROP`, and schema-repair side effects.
4. Make missing required schema fail with a clear diagnostic; do not silently create it during ingestion or telemetry writes.
5. Separate schema deployment from data collection. A collector run must never be the mechanism that upgrades its own database.
6. Treat destructive or broad data refreshes (including the story-evidence table-wide delete) as a separate operational concern with independent approval and tests.
7. Before any promotion, reconcile repository definitions with both actual Neon branch catalogs. Repository declarations alone do not prove that an object exists in either database.

## Safe implementation sequence

1. Complete a static inventory of all DDL statements and their callers.
2. Resolve duplicate definitions and choose canonical ownership without changing runtime behavior.
3. Add migration-version metadata and deterministic migration ordering in an isolated development branch.
4. Add tests that prove collectors do not issue DDL and that missing schema fails closed.
5. Validate migrations only against a disposable database created for tests; never against Production.
6. Review the resulting schema diff and data-preservation plan separately before any operator-authorized environment change.

## Explicit non-goals

This inventory does not generate or run migrations, compare application data, repair schemas,
execute collectors, alter secrets, or authorize a Production deployment.
