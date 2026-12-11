# Versioned schema migration design (proposal)

Status: design only. No migration is created or executed by this document.

## Objectives

- Establish one canonical owner for each PostgreSQL object.
- Make schema changes ordered, reviewable, and attributable to a migration version.
- Prevent collectors and application request paths from creating or repairing schema.
- Keep schema promotion separate from ingestion and application deployment.
- Preserve existing data; no destructive or rewrite migration is allowed without a separate reviewed plan.

## Proposed layout

```text
db/
  schema.sql                 # canonical fresh-install baseline only
  migrations/
    0001_<descriptive_name>.sql
    0002_<descriptive_name>.sql
collectors/
  migrate.py                 # explicit operator entry point; not imported by collectors
```

The exact filenames and migration boundaries must be finalized only after a complete DDL inventory and comparison against the intended canonical baseline. Existing `collectors/migrations.py` must not simply be renamed or run wholesale: it mixes baseline creation, additive changes, constraint replacement, and table/index creation.

## Migration ledger

A proposed ledger table, owned by the migration framework:

- `version` — immutable migration identifier, primary key.
- `name` — descriptive migration name.
- `checksum` — SHA-256 of the exact migration file bytes.
- `applied_at` — timestamp recorded by the migration runner.
- `execution_id` — unique identifier for the application attempt.

The runner must reject:
- a previously applied version whose checksum has changed;
- gaps or out-of-order versions;
- duplicate version identifiers;
- an unrecognized or malformed migration file;
- a database that is not explicitly selected as the intended environment.

## Runner safety contract

1. Require an explicit environment selector; never infer Production from a missing variable.
2. Print only a sanitized environment label and migration plan, never a DSN or credential.
3. Acquire a PostgreSQL advisory lock to prevent concurrent migration runners.
4. Read the ledger and calculate pending migrations before any schema change.
5. Default to plan-only mode. Applying requires an explicit command-line flag and a separately reviewed authorization step.
6. Execute one migration at a time in a transaction where PostgreSQL supports transactional DDL.
7. Record the ledger row in the same transaction as the migration.
8. Stop on the first failure; do not skip, auto-repair, or continue to later migrations.
9. Verify the post-migration schema against the expected snapshot.
10. Never run automatically from a collector, scheduler, web request, or deployment build.

Non-transactional PostgreSQL operations, such as certain concurrent index operations, require a separately designed execution mode and recovery procedure. They must not be silently mixed into ordinary transactional migrations.

## Collector contract

Collectors may read and write application data only. They must not issue schema DDL:

- no `CREATE TABLE/INDEX`;
- no `ALTER TABLE`;
- no `DROP`;
- no schema-repair or bootstrap statements.

A missing required table or column should produce a clear, actionable error that identifies the expected migration version. It must not trigger an implicit migration.

The current DDL in `collectors/source_registry.py` and `collectors/provider_health.py` is a known first remediation target. The table definitions should move into canonical migrations before those runtime CREATE statements are removed.

## Testing strategy

Use disposable PostgreSQL databases in CI or local test infrastructure. Tests must prove:

- fresh install from the baseline reaches the expected schema;
- each migration applies in order and is idempotently recognized through the ledger;
- checksum drift is rejected;
- interrupted/failed migration does not get recorded as applied;
- concurrent runner attempts are serialized;
- collectors fail clearly when required schema is absent;
- collector SQL paths contain no schema DDL;
- schema snapshots after each migration match the reviewed expected snapshot.

Unit tests with mocked cursors are useful for runner control flow but do not replace integration tests against disposable PostgreSQL.

## Staged implementation plan

### Stage A — inventory and canonicalization
- Complete repository-wide DDL inventory, including SQL strings, scripts, tests, and deployment entry points.
- Identify duplicate object definitions and choose one canonical owner per object.
- Reconcile intended schema with Preview and Production catalogs; do not treat either branch as automatically canonical.
- Define a fresh-install baseline and migration boundaries.

### Stage B — framework only
- Add ledger schema and a plan-only migration runner.
- Add parser/ordering/checksum validation and tests.
- Do not apply migrations to Preview or Production.

### Stage C — first isolated migration set
- Move only unambiguous, additive definitions into numbered files.
- Remove duplicate DDL from runtime collectors only after the migration definitions and tests exist.
- Validate from an empty disposable PostgreSQL database and from a disposable copy of the known legacy schema.

### Stage D — operational review
- Produce before/after schema diff, data-preservation checks, rollback/recovery notes, and an environment-specific execution plan.
- Obtain explicit authorization for any non-disposable environment change.
- Treat Production as a separate approval and deployment decision.

## Known blockers before implementation

- The current Preview catalog is not proven to be a complete representation of every intended migration.
- `collectors/migrations.py` contains object definitions that overlap with `db/schema.sql`.
- Some objects exist in runtime DDL paths outside the migration module.
- The schema preflight comparator intentionally covers only a subset of PostgreSQL schema features.
- A schema-compatible report does not validate row-level data, application invariants, or migration safety.

## Explicit exclusions

This proposal does not add a migration runner, modify existing DDL, change collectors,
connect to Neon, execute SQL, migrate data, alter secrets, or authorize Preview/Production changes.


## Additional execution-path findings (2026-12-11)

A source-level review of the current workflow and runner found an important gap between the target design above and today's execution path:

- Both `.github/workflows/collect.yml` and `.github/workflows/news-radar.yml` execute `python run_all.py` with the working directory set to `collectors/`.
- `collectors/run_all.py` currently calls `migrations.run()` unconditionally before importing/running collector modules.
- Therefore schema mutation is currently coupled to the collection pipeline, despite the target design requiring a separately invoked migration operation.
- The scheduled workflow is also gated by `PCELL_PREVIEW_DB_ISOLATED == 'true'` and uses the Preview secret, but this gate does not change the coupling between collection and schema mutation.
- The existing migration module is a large unversioned statement list and executes all statements in one connection context. It has no immutable version ledger, file checksums, advisory lock, plan-only mode, explicit apply confirmation, or per-version audit record.

This coupling is a release blocker for the eventual framework transition. Do not simply remove `migrations.run()`: the current Preview runtime may depend on objects created by it. First define and rehearse the versioned schema, prove all required objects exist in a disposable database, then change the runner/collector contract in a separately reviewed release.

## Direct-script import compatibility

The collection workflows run from `collectors/`, so helper imports must work both as package imports (for tests) and as top-level imports (for the actual workflow). A direct-import regression test now covers `health`, `provider_health`, and `source_registry` using fake dependencies. The source modules use a relative-import-first fallback for the shared diagnostics helper. This test does not execute a collector or contact a provider.
