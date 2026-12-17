"""Queue newly indexed cell-therapy stories for human editorial review.

This stage does not publish automatically and does not generate unsupported claims.
It creates a source-linked review record from the indexed source metadata.
"""
from common import conn, record_collector_metrics
from psycopg2.extras import execute_values


def evidence_tier(tags):
    for tag in tags or []:
        if isinstance(tag, str) and tag.startswith("evidence-tier:"):
            return tag.split(":", 1)[1]
    return "unknown"


def run():
    with conn() as db, db.cursor() as cur:
        cur.execute("""
            SELECT id, title_en, summary_en, original_url, source_name,
                   source_type, tags
            FROM news_items
            WHERE status='published'
              AND original_url IS NOT NULL
              AND title_en IS NOT NULL
            ORDER BY published_at DESC NULLS LAST, id DESC
            LIMIT 5000
        """)
        rows = cur.fetchall()
        payloads = [
            (news_id, title.strip(), summary, url, source_name, source_type, evidence_tier(tags))
            for news_id, title, summary, url, source_name, source_type, tags in rows
            if title and title.strip() and url
        ]
        outcomes = []
        if payloads:
            outcomes = execute_values(cur, """
                INSERT INTO editorial_queue
                  (news_item_id, editorial_title, source_summary, source_url,
                   source_name, source_type, evidence_tier)
                VALUES %s
                ON CONFLICT (news_item_id) DO UPDATE SET
                  editorial_title=EXCLUDED.editorial_title,
                  source_summary=EXCLUDED.source_summary,
                  source_url=EXCLUDED.source_url,
                  source_name=EXCLUDED.source_name,
                  source_type=EXCLUDED.source_type,
                  evidence_tier=EXCLUDED.evidence_tier,
                  updated_at=now()
                WHERE editorial_queue.status='pending_review'
                RETURNING (xmax = 0) AS inserted
            """, payloads, page_size=500, fetch=True)

    inserted = sum(1 for outcome in outcomes if outcome[0] is True)
    updated = len(outcomes) - inserted
    record_collector_metrics(
        records_seen=len(rows),
        records_inserted=inserted,
        records_updated=updated,
    )
    print("editorial queue: %s pending review records added/refreshed from %s indexed stories (%s new, %s refreshed)" %
          (len(outcomes), len(rows), inserted, updated))


if __name__ == "__main__":
    run()
