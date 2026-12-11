# Collector DDL regression test plan

Status: initial AST scanner and unit tests are present on the feature branch. Runtime collectors and database schemas remain unchanged.

## Purpose

Prevent schema ownership from leaking into collector execution paths. The target invariant is:

> A collector may perform application-data reads and writes, but it must not create, alter, drop, or repair database schema.

This invariant is distinct from the migration runner and fresh-install bootstrap tooling.

## Confirmed source inventory (initial)

The following files were directly inspected on the feature branch. This is a focused inventory of the relevant collector modules, not yet a proof that every repository path has been covered.

| File | Confirmed behavior | Risk / disposition |
|---|---|---|
| `collectors/source_registry.py` | `run()` executes `CREATE TABLE IF NOT EXISTS intelligence_sources`, then upserts catalog rows and writes health status | Runtime DDL must move to a versioned migration. Preserve source upsert and health updates as ordinary DML. |
| `collectors/provider_health.py` | `record_provider_run()` executes `CREATE TABLE IF NOT EXISTS provider_runs` before inserting telemetry | Runtime DDL must move to a versioned migration. Keep the writer fail-closed if the table is absent. |
| `collectors/trial_monitor.py` | Reads `news_items`, then inserts/updates `trial_snapshots` and `trial_change_events`; no DDL found in this file | Schema prerequisites must be explicit and owned by migrations. |
| `collectors/entities.py` | Reads `news_items`; writes `intelligence_entities`, `story_entity_links`, and `entity_alias_candidates`; no DDL found in this file | Three table definitions and their constraints/indexes need canonical migration ownership. |
| `collectors/editorial_queue.py` | Reads `news_items`; inserts/updates `editorial_queue`; no DDL found in this file | Table definition and indexes need canonical migration ownership. |
| `collectors/story_verification.py` | Rebuilds `story_evidence_groups` using a full-table `DELETE` followed by inserts; no DDL found | Not DDL, but a broad destructive DML operation. It needs a separate atomicity/concurrency/data-loss review and must not run during preflight. |
| `collectors/migrations.py` | Holds a list of ALTER/CREATE statements and executes them, plus creates trial snapshot/change-event tables | Transitional migration entry point; do not run during this work. Replace with explicit versioned migration runner after canonicalization. |
| `collectors/init_db.py` | Executes the complete `db/schema.sql` file | Fresh-install/bootstrap only; must never be imported or called by normal collector execution. |
| `db/schema.sql` | Defines `news_items` and newsletter tables/indexes | Candidate fresh-install baseline; currently overlaps with migration definitions and needs reconciliation. |

### Important schema ownership gaps

- `intelligence_sources` and `provider_runs` are created inline by runtime modules, but their definitions were not present in the inspected `db/schema.sql` or in the inspected migration list.
- `trial_snapshots` and `trial_change_events` are created by `collectors/migrations.py`; `trial_monitor.py` assumes they already exist.
- `intelligence_entities`, `story_entity_links`, `entity_alias_candidates`, `editorial_queue`, and `story_evidence_groups` are migration-owned, while their runtime writers only perform DML.
- Newsletter definitions are duplicated between `db/schema.sql` and `collectors/migrations.py`.
- `news_items` definitions also overlap between baseline schema and additive migrations. Canonicalization must reconcile the complete column/index/constraint contract rather than blindly copying one source.

## Current scanner and known limits

The branch now contains:
- `collectors/ddl_scan.py`: AST-based scan of literal SQL passed to `execute` / `executemany`, including simple assigned SQL lists and loop variables.
- `tests/test_collector_ddl_scan.py`: tests for multiline SQL, ALTER/DROP, f-strings, list-driven migration statements, harmless SELECT/DML strings, and explicit path classification.

The scanner is a conservative first pass, not a complete SQL parser. It does not yet prove coverage for:
- DDL hidden inside PL/pgSQL blocks such as a `DO $$ ... $$` string whose first token is `DO`;
- SQL sent through wrappers or APIs other than `execute` / `executemany`;
- dynamically assembled SQL beyond simple literal/f-string/list cases;
- shell scripts, workflow commands, JavaScript/TypeScript runtime code, or SQL files;
- imported aliases and indirect function calls.

Therefore a clean scan must not be represented as proof that the repository contains no runtime DDL. The allowlist is currently path-based and intentionally narrow; it still needs maintainer review and an owner/reason record for each entry.

## Current rollout blocker

The inspected Production schema is missing both `intelligence_sources` and `provider_runs`. Removing their runtime `CREATE TABLE IF NOT EXISTS` statements before a separately reviewed schema promotion would cause the respective collector paths to fail in Production. Do not combine code removal and schema rollout into an unreviewed change. The current `collectors/migrations.py` is an unversioned DDL runner, not a safe substitute for the proposed migration framework.

The current CI validates the scanner's unit fixtures and compiles collectors; it does not yet run the scanner across every tracked runtime language or prove database migration behavior.

## Behavioral tests required before removing runtime DDL

For `source_registry.py` and `provider_health.py`, add tests using recording fake connections/cursors that assert:
- normal writer paths issue no DDL;
- missing required tables cause a clear database error;
- no automatic schema repair is attempted;
- only expected INSERT/UPDATE statements are issued;
- error messages do not expose DSNs, passwords, API keys, or full provider response bodies.

For other collectors, use the same recording-cursor pattern where feasible. Exercise public entry points without live providers or production databases.

## Scanner CI status

The latest checked workflow run completed successfully: Python tests, collector compilation, web typecheck, and web build all passed. The new procedural-block fixture also passes. This validates the current branch build and unit tests only; it does not mean the known runtime DDL findings have been removed.

## Integration tests

Run migration integration tests only against a disposable PostgreSQL instance:
- start from an empty database and apply baseline plus migrations;
- start from a sanitized legacy-schema fixture and apply the supported upgrade path;
- verify expected tables, columns, constraints, indexes, and migration ledger checksums;
- deliberately remove a required object and confirm the collector fails closed;
- verify a failed migration leaves no success ledger row;
- verify no collector test modifies schema.

Never use Preview or Production as the disposable integration target. Do not invoke broad data refreshes, live provider collectors, or `story_verification.run()` as part of schema validation.

## CI acceptance criteria

- Static scanning and unit tests run without database credentials.
- Migration integration tests use an ephemeral PostgreSQL service only.
- CI fails on newly introduced collector DDL outside a reviewed migration/bootstrap allowlist.
- CI publishes a concise report of allowlisted DDL sites and detected violations.
- CI has read-only repository permissions and no deployment secrets.

## Next implementation order

1. Extend the inventory beyond the inspected collector modules to all tracked Python, SQL, shell, workflow, and application runtime code.
2. Improve scanner handling for PL/pgSQL blocks, wrappers, and dynamic SQL; add explicit tests for each supported pattern.
3. Reconcile canonical definitions for every table and remove duplicated ownership between baseline and migration code.
4. Add versioned migration definitions for `intelligence_sources` and `provider_runs`.
5. Remove inline DDL from those two runtime writers and add fail-closed behavior tests.
6. Add disposable-PostgreSQL migration integration tests.
7. Re-run read-only Preview/Production comparison and prepare an operator-reviewed promotion plan.

## Safety boundary

This inventory and test plan do not modify collector behavior or schema files, connect to databases, execute migrations, run collectors, or authorize merge/deployment. Preview and Production remain untouched.


## Expanded collector Python pass (2026-12-11)

A read-only directory listing returned 25 Python modules under `collectors/`; all 25 were fetched and inspected for literal schema-changing SQL and execution sites. This is broader than the earlier focused review, but it is not a complete scan of SQL/JS/TS/shell/workflow assets or indirect dynamic SQL.

Two additional runtime DDL sites were found:
- `collectors/health.py`: `health.record()` creates `collector_runs` before inserting a health row.
- `collectors/daily_briefing.py`: `daily_briefing.run()` creates `daily_briefings` before querying and upserting the digest.

The previously known runtime DDL remains:
- `collectors/source_registry.py`: creates `intelligence_sources`.
- `collectors/provider_health.py`: creates `provider_runs`.

The expanded pass found no other directly visible literal DDL in the remaining inspected collector modules using the simple `execute` / `executemany` patterns. `coverage_audit.py` sets its transaction read-only and performs catalog queries. `trial_monitor.py` contains application-data reads/writes but no DDL; the nearby attribution comment in `migrations.py` is stale.

### Additional blockers and tests

The inspected Production schema is missing all four runtime-created tables: `intelligence_sources`, `provider_runs`, `collector_runs`, and `daily_briefings`. Therefore none of these four runtime DDL statements can be removed until a reviewed versioned migration and separately authorized rollout path exists.

Before removing runtime DDL, add recording fake-connection/cursor tests for all four modules proving:
- no runtime DDL is issued;
- missing tables fail clearly rather than being silently repaired;
- only expected application DML is issued;
- errors do not expose DSNs, credentials, API keys, or full provider response bodies;
- the health recorder does not silently hide missing-schema failures from scheduler observability.

The AST scanner does not parse the external `db/schema.sql` read dynamically by `init_db.py`, and it does not cover non-Python runtime assets or indirect SQL construction. CI currently tests scanner fixtures but does not execute the scanner over every tracked runtime language. Treat this pass as a source inventory, not proof of absence of DDL.

The docs-only update has not yet been associated with a fresh CI run. No collector was executed, no database was modified, and no migration was run during this review.


## Runtime DDL inventory guardrail added

`tests/test_runtime_ddl_inventory.py` now asserts that the scanner reports exactly the four currently known runtime DDL sites:
- `daily_briefing.run()` → `daily_briefings`
- `health.record()` → `collector_runs`
- `provider_health.record_provider_run()` → `provider_runs`
- `source_registry.run()` → `intelligence_sources`

This is a debt-inventory guardrail: it catches unexpected additional findings and forces an explicit test update when one of the known sites is removed. It does **not** prove that those runtime DDL sites are safe, and it is not a substitute for the planned recording-cursor/fail-closed behavioral tests. The four existing sites remain intentionally unchanged pending canonical versioned migrations and a separately approved rollout.


## Health writer characterization test added

`tests/test_health_writer_contract.py` uses a fake connection/cursor and no database credentials to characterize the current `health.record()` behavior:
- on the success path it currently issues `CREATE TABLE IF NOT EXISTS collector_runs` followed by an INSERT;
- on a simulated database error it currently prints a diagnostic and swallows the exception.

This is deliberately a characterization test, not the desired end state. The swallowed error means the caller cannot reliably distinguish a successful health write from a failed one. A future change should make persistence failure observable to the scheduler/runner without exposing secrets, and should remove runtime DDL only after a versioned migration and separately reviewed rollout. The current collector implementation is unchanged.


## Writer error-handling and diagnostic review (2026-12-11)

A read-only source inspection of the four runtime-DDL writers and `collectors/common.py` found additional behavior that must be addressed separately from schema ownership:

| Writer | Current error behavior | Security / reliability concern |
|---|---|---|
| `provider_health.record_provider_run()` | Inserts the caller-provided `error` string after truncating it to 1,000 characters; database errors propagate | Truncation is not redaction. Callers may pass response fragments, tokens, signed URLs, or other sensitive text. |
| `source_registry.run()` | Captures exception type and up to 450 characters of exception text, persists it in `last_error`, and prints it | HTTP/client exceptions can contain full endpoint URLs, query parameters, or response-derived text. The current code does not redact these values. |
| `health.record()` | Prints exception type and raw exception text, then swallows the exception | Can expose connection details and makes persistence failure invisible to the caller/scheduler. |
| `daily_briefing.run()` | Database errors propagate; the function writes the generated digest with an upsert | No local diagnostic redaction layer is present; rely on a centralized safe logging policy at the runner boundary. |

The source review did not execute any writer or contact an external provider. It does not prove that sensitive values are currently present in stored error rows; it identifies a path by which they could be exposed if supplied by an upstream exception or caller.

### Required follow-up before changing runtime behavior

1. Introduce one small, tested diagnostic sanitizer with explicit rules for DSN-like strings, URL user-info, sensitive query parameter names, bearer/API-key patterns, and bounded output. Prefer allowlisted error categories over storing raw exception text.
2. Add fake-connection tests for `provider_health` covering status validation, numeric normalization, parameter bounds, insert failure propagation, and proof that secrets in the supplied error are not persisted.
3. Add fake HTTP + fake DB tests for `source_registry` covering source catalog upsert/update behavior, skipped manual/credentialed endpoints, and redaction of exceptions before both persistence and console output. No live HTTP.
4. Replace the current health characterization test only when the scheduler contract is deliberately changed: persistence failures should be observable to the runner, while diagnostics remain sanitized. Do not silently change exception propagation without reviewing every caller.
5. Add a fake-cursor test for `daily_briefing` that supplies a fixed row set and verifies deterministic serialization and expected SQL without connecting to a database.
6. Only after the above, remove inline DDL alongside canonical, versioned schema migrations and explicit rollout approval.

No source code or runtime behavior was changed in this review. No live provider, collector, migration, database write, Preview deployment, Production deployment, or merge was performed.


## Diagnostic sanitizer prototype added (2026-12-11)

Added `collectors/diagnostics.py` with a bounded `sanitize_error()` helper and `tests/test_diagnostics.py` covering:
- PostgreSQL DSN redaction;
- URL user-info and common sensitive query-parameter redaction;
- Bearer token and common secret-assignment redaction;
- whitespace normalization, output bounds, and invalid limit rejection.

This is a defensive first-pass utility, not a complete secret detector. It does not yet redact every provider-specific credential format, arbitrary secrets embedded in response bodies, PEM/private keys, or secrets encoded/obfuscated in text. It has **not** been wired into the four writers. Do not treat this helper alone as approval to persist arbitrary exception strings. The next step is caller-specific tests and a reviewed integration that emits safe error categories rather than raw exception bodies wherever possible.

The helper and tests are branch-only. No collector, external HTTP request, database, migration, or deployment was run.


## Health telemetry writer integration (2026-12-11)

The initial health-writer characterization was replaced with fake-DB contract tests for the updated behavior:
- `health.record()` validates status and duration before opening the database;
- supplied error text passes through the bounded diagnostic sanitizer before persistence;
- database persistence failures now propagate from the writer rather than being silently swallowed;
- the runner wraps telemetry writes in `record_health()`, logs a sanitized diagnostic if telemetry is unavailable, and does not allow that telemetry failure to mask the collector's own outcome;
- collector exception output in `run_all.py` is sanitized before printing.

The runner's telemetry wrapper is intentionally best-effort: if the health table is unavailable, the pipeline can continue, but the missing telemetry is visible in the job log. This avoids misclassifying a successful collector as failed merely because its health row could not be written. It does not guarantee durable health history during a database outage.

The writer still contains runtime `CREATE TABLE IF NOT EXISTS collector_runs`. Removing it remains blocked on canonical versioned schema migrations and a separately approved rollout. The runner also invokes the existing unversioned `migrations.run()` before collection; this was identified by source inspection only and was not executed. No collector, migration, HTTP request, or database write was run for this change.
