# Entity-key normalization and legacy collision safety

## What the long-key guard changes

The entity collector historically normalized names and truncated the normalized
value to 180 characters. Two distinct names with the same first 180 normalized
characters could therefore resolve to the same entity key. The proposed
normalization guard keeps short keys unchanged and appends a deterministic
SHA-256 discriminator for longer values.

This prevents new truncation collisions. It does not repair historical
collisions or prove that every existing long-name entity can be reconstructed.

## Why a collector rerun is not a migration

The collector upserts entities and links but does not remove obsolete entity
keys or reassign their existing links. After a normalization change, a rerun
could create a new key while the previous key and its links remain. In addition,
if two source names were previously collapsed under one truncated key, the
current entity row's canonical name may reflect only the most recent upsert.
The old key alone cannot reveal every original name.

Alias-candidate rows also reference entity keys through foreign keys. They must
be included in any future key-reconciliation plan; silently deleting and
recreating entities risks losing review history or invalidating references.

## Required rollout before any production collector run

1. Keep collector execution disabled while evaluating the normalization change.
2. Inventory existing long organization/entity keys and compare them with
   source-grounded names in news_items; do not assume the current
   canonical_name is a complete historical record.
3. Build a dry-run reconciliation report that identifies:
   - legacy keys that map to a proposed new key;
   - multiple source names sharing one legacy key;
   - story links and alias-review records attached to each affected key;
   - proposed merges, splits, ambiguous cases, and records requiring human review.
4. Preserve a reversible mapping/audit artifact. Do not auto-split a legacy
   entity when the original source names cannot be distinguished reliably.
5. Design a transactional, idempotent migration that updates dependent
   story_entity_links and entity_alias_candidates safely, handles unique-key
   conflicts, and preserves accepted/rejected review decisions.
6. Validate the migration on a disposable database copy and verify row counts,
   foreign keys, uniqueness, and before/after link provenance.
7. Obtain explicit authorization before any Preview or Production database
   write or collector execution.

## Current safety boundary

The hash-suffix change is a forward-looking collision-prevention fix only.
Until a separately reviewed reconciliation migration exists and has been
validated, do not describe it as repairing existing entity data and do not run
the collector against Production. No database changes are performed by this
document.
