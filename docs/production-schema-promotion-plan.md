

## Limits of the current preflight comparator

The current `collectors/schema_preflight.py` compares public base tables, column type/nullability signatures, PostgreSQL constraints returned by `pg_constraint`, and index definitions. It is intentionally a focused structural diff, not a complete PostgreSQL schema-equivalence proof.

It does not currently compare:

- column defaults, generated/identity expressions, collation, comments, or storage settings;
- sequences and their ownership/current values;
- views, materialized views, functions, procedures, triggers, rules, or event triggers;
- enum/domain/composite types, extensions, schemas other than `public`, or partitioning details;
- grants, role memberships, row-level security policies, or ownership;
- data contents, duplicate keys, null distributions, foreign-key orphan checks, or application-level invariants.

The comparison is directional: it reports Preview objects missing or different in Production on shared tables. It does not report Production-only tables, columns, constraints, or indexes. Such target-only objects may be legitimate, but must be reviewed for naming conflicts and application compatibility before any migration.

Accordingly, a green result from this utility means only that the inspected subset of Preview's public schema has no reported differences against Production. It must never be interpreted as full schema equivalence, data compatibility, migration readiness, or authorization to promote.

## Required follow-up before calling a migration plan complete

- Extend or pair the comparator with a reviewed inventory for defaults, identity/sequence ownership, views, routines, triggers, types, extensions, RLS, grants, and non-public schemas where the application depends on them.
- Review Production-only objects and application dependencies, not just Preview-only objects.
- Capture data-quality preconditions and sequence state on a disposable clone, never by changing Production during preflight.
- Keep all additional checks read-only until an isolated rehearsal has been separately approved.
