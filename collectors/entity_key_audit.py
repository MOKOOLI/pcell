"""Read-only dry-run audit for legacy entity-key truncation collisions."""
import json
import re
import unicodedata
from collections import defaultdict

try:
    from .common import conn
    from .entities import extract_record_entities, normalize_key
except ImportError:
    from common import conn
    from entities import extract_record_entities, normalize_key


COLLECTOR_SAMPLE_LIMIT = 10000
ALIAS_REVIEW_STATES = ("pending_review", "accepted", "rejected")


def legacy_entity_key(entity_type, name):
    """Reproduce the pre-hash entity-key rule for migration analysis only."""
    normalized = unicodedata.normalize("NFKC", str(name or "")).casefold()
    normalized = re.sub(r"[^\w]+", "-", normalized, flags=re.UNICODE).strip("-")
    return (str(entity_type) + ":" + normalized[:180]) if normalized else ""


def _alias_review_breakdown(alias_counts, entity_key):
    """Read status-aware counts while tolerating older aggregate test fixtures."""
    value = (alias_counts or {}).get(entity_key, 0)
    if isinstance(value, dict):
        return {
            state: int(value.get(state, 0))
            for state in ALIAS_REVIEW_STATES
        }
    return {"total_unclassified": int(value)}


def build_entity_key_audit(records, entities, link_counts, alias_counts):
    """Build a source-grounded collision report; never merge or mutate records."""
    rows = list(records or [])
    groups = defaultdict(dict)
    for row in rows:
        for entity_type, name, evidence_field, evidence_value, _basis in extract_record_entities(row):
            old_key = legacy_entity_key(entity_type, name)
            new_key = entity_type + ":" + normalize_key(name)
            if not old_key or not new_key:
                continue
            item = groups[old_key].setdefault(name, {
                "source_name": name, "proposed_key": new_key, "record_ids": set(),
                "evidence_fields": set(),
            })
            item["record_ids"].add(row.get("id"))
            item["evidence_fields"].add(evidence_field)

    entity_by_key = {item["entity_key"]: item for item in (entities or [])}
    findings = []
    for old_key, names in sorted(groups.items()):
        proposed_keys = sorted({item["proposed_key"] for item in names.values()})
        if len(proposed_keys) < 2:
            continue
        existing = entity_by_key.get(old_key)
        alias_breakdown = _alias_review_breakdown(alias_counts, old_key)
        findings.append({
            "legacy_key": old_key,
            "collision_type": "multiple_source_names_share_legacy_key",
            "source_name_count": len(names),
            "proposed_key_count": len(proposed_keys),
            "source_names": [{
                "name": item["source_name"],
                "proposed_key": item["proposed_key"],
                "record_count": len(item["record_ids"]),
                "record_ids": sorted(value for value in item["record_ids"] if value is not None),
                "evidence_fields": sorted(item["evidence_fields"]),
            } for item in sorted(names.values(), key=lambda value: value["source_name"].casefold())],
            "existing_entity_found": existing is not None,
            "existing_canonical_name": existing.get("canonical_name") if existing else None,
            "existing_link_count": int((link_counts or {}).get(old_key, 0)),
            "alias_review_counts": alias_breakdown,
            "alias_review_count": sum(alias_breakdown.values()),
            "requires_human_review": True,
            "automatic_split_allowed": False,
        })
    return {
        "scope": "source-grounded names in the supplied indexed-record sample only",
        "mode": "dry_run_read_only",
        "records_examined": len(rows),
        "collector_sample_limit": COLLECTOR_SAMPLE_LIMIT,
        "candidate_legacy_keys": len(findings),
        "ambiguous_legacy_keys": findings,
        "limitations": [
            "The audit sample is limited to the same 10,000 most recently published records used by the entity collector.",
            "A collision candidate does not prove historical data loss.",
            "The current canonical name may not preserve every previously collapsed source name.",
            "Source names absent from the indexed records cannot be reconstructed by this audit.",
            "Alias review states are counted separately; this report does not reassign or change their decisions.",
            "No split, merge, key update, or deletion is performed.",
        ],
    }


def run():
    """Print a read-only audit report. This function is not run by module import."""
    with conn() as db, db.cursor() as cur:
        cur.execute("SET TRANSACTION READ ONLY")
        cur.execute("""
            SELECT id, source_type, title_en, summary_en, original_url, company,
                   external_id, tags, conditions, interventions,
                   patent_application_number, patent_publication_number,
                   patent_number, patent_applicant
            FROM news_items
            WHERE status = 'published'
            ORDER BY published_at DESC NULLS LAST, id DESC
            LIMIT %s
        """, (COLLECTOR_SAMPLE_LIMIT,))
        columns = [item[0] for item in cur.description]
        records = [dict(zip(columns, row)) for row in cur.fetchall()]
        cur.execute("SELECT entity_key, canonical_name FROM intelligence_entities")
        entities = [{"entity_key": row[0], "canonical_name": row[1]} for row in cur.fetchall()]
        cur.execute("""
            SELECT entity_key, COUNT(*) FROM story_entity_links GROUP BY entity_key
        """)
        link_counts = dict(cur.fetchall())
        cur.execute("""
            SELECT entity_key, review_status, COUNT(*)
            FROM (
              SELECT left_entity_key AS entity_key, review_status
              FROM entity_alias_candidates
              UNION ALL
              SELECT right_entity_key AS entity_key, review_status
              FROM entity_alias_candidates
            ) alias_keys
            GROUP BY entity_key, review_status
        """)
        alias_counts = defaultdict(dict)
        for entity_key, review_status, count in cur.fetchall():
            alias_counts[entity_key][review_status] = int(count)
    report = build_entity_key_audit(records, entities, link_counts, alias_counts)
    print(json.dumps(report, ensure_ascii=False, indent=2, default=str))


if __name__ == "__main__":
    run()
