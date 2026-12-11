# Collector DDL regression test plan

Status: test specification only. This document does not add or execute a scanner.

## Purpose

Prevent schema ownership from leaking back into collector execution paths. The target invariant is:

> A collector may perform application-data reads and writes, but it must not create, alter, drop, or repair database schema.

This invariant is distinct from the migration runner, bootstrap tooling, and disposable-database integration tests, which are the only approved places for schema DDL.

## Scope and classification

The initial known runtime DDL sites are:

| File | Current statement / behavior | Required disposition |
|---|---|---|
| `collectors/source_registry.py` | Creates `intelligence_sources` inside `run()` | Move table definition to canonical migration; remove runtime DDL |
| `collectors/provider_health.py` | Creates `provider_runs` inside `record_provider_run()` | Move table definition to canonical migration; remove runtime DDL |
| `collectors/migrations.py` | Contains ALTER/CREATE statements | Retain only as an explicit migration entry point during transition, then replace with the versioned runner |
| `collectors/init_db.py` | Executes `db/schema.sql` | Keep as an explicitly invoked fresh-install/bootstrap tool; never import from routine collector paths |
| `collectors/story_verification.py` | Performs a table-wide DELETE before rebuilding derived rows | Not DDL, but a separately reviewed broad data mutation; excluded from schema tests and never run as a preflight |

This is an initial known-site list, not a claim that every repository DDL statement has been found. A repository-wide source inventory remains a prerequisite.

## Static regression scanner requirements

A future test should inspect Python source using Python's AST rather than a fragile raw-text grep alone.

It should:
1. Parse every tracked Python file under `collectors/` and application runtime directories.
2. Identify SQL passed to cursor execution methods and database helper wrappers.
3. Normalize whitespace and SQL comments before classifying statements.
4. Flag DDL verbs including `CREATE`, `ALTER`, `DROP`, `TRUNCATE`, `COMMENT ON`, and schema-changing `GRANT/REVOKE` statements.
5. Detect DDL assembled across adjacent string literals and common f-string/template patterns.
6. Report file, function, and a short normalized statement prefix; never print credentials or interpolated secret values.
7. Use a narrow explicit allowlist for migration/bootstrap modules only. Every allowlist entry must include a reason and owner.
8. Fail closed for unclassified SQL construction in collector runtime code rather than silently ignoring it.

A text-only scanner is insufficient by itself: it can miss dynamically assembled SQL and can flag harmless strings or documentation. AST inspection plus targeted unit tests and a human-reviewed inventory are required.

## Behavioral tests

For the source registry and provider telemetry modules, add tests that replace the database connection/cursor with recording fakes and assert:
- the normal data-write path issues no DDL;
- missing required tables raise a clear database error;
- no automatic schema repair is attempted;
- only expected INSERT/UPDATE statements are issued;
- errors do not leak DSNs, passwords, API keys, or full provider response bodies.

For other collectors, use the same recording-cursor pattern where feasible. The tests must exercise actual public entry points without calling live providers or production databases.

## Integration tests

Run migration integration tests only against a disposable PostgreSQL instance:
- start from an empty database and apply the baseline plus migrations;
- start from a sanitized legacy-schema fixture and apply the supported upgrade path;
- verify expected tables, columns, constraints, indexes, and migration ledger checksums;
- deliberately remove a required object and confirm the collector fails closed;
- verify a failed migration leaves no success ledger row;
- verify no collector test modifies schema.

Never use Preview or Production as the disposable integration target. Do not invoke broad data refreshes, live provider collectors, or `story_verification.run()` as part of schema validation.

## CI acceptance criteria

The future CI job should:
- run without database credentials for static scanning and unit tests;
- use an ephemeral PostgreSQL service only for migration integration tests;
- fail on newly introduced collector DDL unless the file is a narrowly approved migration/bootstrap entry point;
- publish a concise report of allowlisted DDL sites and detected violations;
- have read-only permissions to repository contents and no deployment secrets.

## Implementation order

1. Finish repository-wide DDL inventory, including SQL, Python, shell scripts, workflow files, and application runtime code.
2. Confirm the complete owner/allowlist map with maintainers.
3. Add the scanner and unit tests in a dedicated branch.
4. Move `intelligence_sources` and `provider_runs` definitions into versioned migrations.
5. Add behavior tests proving their runtime writers no longer issue DDL.
6. Expand the rule to the remaining collectors after each migration owner is established.

## Explicit exclusions

This plan does not change collector behavior, create a scanner, modify schema files,
connect to any database, execute migrations, run collectors, or authorize deployment.
