"""Conservative cross-source story grouping and evidence summaries.

A corroborated label requires independent publisher hosts; Google News itself
is not counted as a publisher. This is source corroboration, not fact-checking.
"""
import json
from collections import defaultdict
try:
    from .common import conn
except ImportError:
    from common import conn


def summarize_group(records):
    publishers = {}
    for row in records:
        tags = row.get("tags") or []
        host = next((tag.split(":", 1)[1] for tag in tags
                     if tag.startswith("publisher-host:")), "unknown")
        tier = next((tag.split(":", 1)[1] for tag in tags
                     if tag.startswith("evidence-tier:")), "unknown")
        if host in ("", "unknown", "news.google.com"):
            continue
        item = {
            "title": row.get("title_en"),
            "url": row.get("original_url"),
            "source": row.get("source_name"),
            "publisher_host": host,
            "evidence_tier": tier,
            "published_at": row.get("published_at").isoformat()
                if row.get("published_at") else None,
        }
        # One publisher counts once per candidate group.
        publishers.setdefault(host, item)
    values = list(publishers.values())
    primary = sum(x["evidence_tier"] == "primary" for x in values)
    research = sum(x["evidence_tier"] == "research" for x in values)
    secondary = sum(x["evidence_tier"] == "secondary" for x in values)
    distinct = len(values)
    if distinct >= 2 and (primary >= 1 or research >= 1 or secondary >= 2):
        status = "corroborated"
    elif distinct >= 2:
        status = "multi-source-unverified"
    elif distinct == 1:
        status = "single-source"
    else:
        status = "unverified"
    headline = records[0].get("title_en") or "Untitled story"
    return {
        "headline": headline,
        "evidence_count": len(records),
        "distinct_sources": distinct,
        "primary_count": primary,
        "research_count": research,
        "secondary_count": secondary,
        "verification_status": status,
        "evidence": values,
    }


def run():
    grouped = defaultdict(list)
    with conn() as db, db.cursor() as cur:
        cur.execute("""
            SELECT title_en, original_url, source_name, source_type, tags, published_at
            FROM news_items
            WHERE tags IS NOT NULL
              AND EXISTS (
                SELECT 1 FROM unnest(tags) AS tag
                WHERE tag LIKE 'story-candidate:%'
              )
        """)
        columns = [d[0] for d in cur.description]
        for raw in cur.fetchall():
            row = dict(zip(columns, raw))
            key = next((tag for tag in (row.get("tags") or [])
                        if tag.startswith("story-candidate:")), None)
            if key:
                grouped[key].append(row)
        for key, records in grouped.items():
            summary = summarize_group(records)
            cur.execute("""
                INSERT INTO story_evidence_groups
                  (candidate_key, headline, evidence_count, distinct_sources,
                   primary_count, research_count, secondary_count,
                   verification_status, evidence, refreshed_at)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s::jsonb,now())
                ON CONFLICT (candidate_key) DO UPDATE SET
                  headline=EXCLUDED.headline,
                  evidence_count=EXCLUDED.evidence_count,
                  distinct_sources=EXCLUDED.distinct_sources,
                  primary_count=EXCLUDED.primary_count,
                  research_count=EXCLUDED.research_count,
                  secondary_count=EXCLUDED.secondary_count,
                  verification_status=EXCLUDED.verification_status,
                  evidence=EXCLUDED.evidence,
                  refreshed_at=now()
            """, (
                key, summary["headline"], summary["evidence_count"],
                summary["distinct_sources"], summary["primary_count"],
                summary["research_count"], summary["secondary_count"],
                summary["verification_status"],
                json.dumps(summary["evidence"], ensure_ascii=False),
            ))
    print("story verification: %s candidate groups refreshed" % len(grouped))


if __name__ == "__main__":
    run()
