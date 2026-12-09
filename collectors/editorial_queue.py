"""Queue newly indexed cell-therapy stories for human editorial review.

This stage does not publish automatically and does not generate unsupported claims.
It creates a source-linked review record from the indexed source metadata.
"""
from common import conn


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
        queued = 0
        for row in rows:
            news_id, title, summary, url, source_name, source_type, tags = row
            cur.execute("""
                INSERT INTO editorial_queue
                  (news_item_id, editorial_title, source_summary, source_url,
                   source_name, source_type, evidence_tier)
                VALUES (%s,%s,%s,%s,%s,%s,%s)
                ON CONFLICT (news_item_id) DO UPDATE SET
                  editorial_title=EXCLUDED.editorial_title,
                  source_summary=EXCLUDED.source_summary,
                  source_url=EXCLUDED.source_url,
                  source_name=EXCLUDED.source_name,
                  source_type=EXCLUDED.source_type,
                  evidence_tier=EXCLUDED.evidence_tier,
                  updated_at=now()
                WHERE editorial_queue.status='pending_review'
            """, (news_id, title.strip(), summary, url, source_name,
                  source_type, evidence_tier(tags)))
            queued += max(cur.rowcount, 0)
    print("editorial queue: %s pending review records added/refreshed from %s indexed stories" %
          (queued, len(rows)))


if __name__ == "__main__":
    run()
