# Proposed legacy entity-key reconciliation protocol

Status: design only. This document does not implement or execute a migration.

## Non-negotiable invariants

- Never infer that two source names are the same organization merely because a legacy key collided.
- Never turn an accepted or rejected alias decision into a different decision as a side effect of rekeying.
- Preserve every source-linked story relationship and its evidence fields/values.
- Do not delete a legacy entity while any story link or alias candidate still references it.
- A conflict that cannot be resolved without changing meaning must stop the transaction and be reviewed by a human.
- Keep a reversible, durable mapping from each old key to its approved target key(s), with the evidence and reviewer decision that authorized it.

## Phase 0 — inventory only

Use the read-only audit to identify candidate keys. The current audit is intentionally limited to the same 10,000 most recently published records as the entity collector. It is not a complete inventory of all historical rows or orphaned entity keys.

Before proposing any mapping, separately inventory:
- all existing entity keys and canonical names;
- story links grouped by entity key, including their evidence fields and values;
- alias candidates grouped by both endpoint and review_status;
- all source-grounded names available beyond the collector sample, if an approved read-only process can retrieve them.

Do not infer missing source names from canonical_name.

## Phase 1 — explicit mapping review

For every affected legacy key, classify it as one of:

1. one_to_one: one legacy key has one source-grounded target key.
2. split_candidate: one legacy key has multiple distinct source-grounded target keys.
3. merge_candidate: multiple legacy keys appear to point to one target key.
4. unresolved: evidence is incomplete or contradictory.

Only a reviewed one_to_one mapping may be eligible for a later migration. A split_candidate must remain blocked until a human can attribute each affected story link and alias endpoint to a specific source name using evidence independent of the collided key. If that attribution is impossible, retain the legacy entity and mark the case unresolved.

A proposed target key is not itself proof that the historical story links belong to that target.

## Phase 2 — transaction preflight

A future migration must be separately reviewed and explicitly authorized. It should run in a transaction with a durable mapping/audit record and acquire appropriate locks before changing references.

Preflight must detect, before any update:
- target entity key already exists with incompatible entity type or canonical identity;
- a story link would violate UNIQUE(news_item_id, entity_key, evidence_field, evidence_value) after remapping;
- an alias candidate would violate UNIQUE(left_entity_key, right_entity_key) after remapping;
- remapping would violate the ordered-endpoint check (left_entity_key < right_entity_key);
- both endpoints of an alias candidate would map to the same target key, creating a self-link that violates the ordered-endpoint check;
- an alias candidate's endpoints would need to be swapped; if so, left/right names and all related evidence must be swapped consistently, without changing the review decision;
- alias decisions for rows that would otherwise collapse conflict (pending_review, accepted, or rejected);
- any reference outside the known dependency inventory.

If any conflict exists, abort the whole transaction. Do not silently deduplicate story links, choose an alias decision, reverse endpoints without a recorded rule, or discard review notes/timestamps.

## Phase 3 — reviewed one-to-one migration only

For an approved one-to-one mapping, the eventual implementation should:

1. Insert or verify the target entity row without overwriting an incompatible canonical name.
2. Update dependent story links while preserving news_item_id, evidence_field, evidence_value, confidence, and creation metadata.
3. Update alias-candidate endpoints using a deterministic endpoint-ordering rule, preserving review_status, reviewed_by, review_note, reviewed_at, timestamps, and the semantic pairing of left_name/right_name with their respective endpoints. If endpoint order changes, swap the paired names too. Never convert a candidate into a self-link; abort for human review.
4. Abort on uniqueness collisions rather than silently merging rows.
5. Verify no old-key references remain in any dependent table before considering removal of the old entity row.
6. Retain the old-to-new mapping and before/after counts for audit and rollback.

The exact SQL and lock strategy must be reviewed against the live schema and tested on a disposable database copy before any Preview or Production execution.

## Phase 4 — verification and rollback readiness

Verify:
- every migrated story link has the same source record and evidence tuple as before;
- alias candidate row counts and each review-state count are unchanged;
- left/right endpoint-to-name pairing is unchanged, including candidates whose endpoints had to be reordered;
- reviewer identity, note, and review timestamps are unchanged;
- all foreign keys and unique constraints pass;
- no unexpected old-key references remain;
- rerunning the migration is idempotent;
- rollback can restore the previous keys and references from the durable mapping.

## Explicit exclusions

This protocol does not authorize a database read, write, migration, collector run, Preview change, or Production change. It is a design checklist only. Do not run collectors/entities.py or the audit script as part of this work without separate explicit approval.
