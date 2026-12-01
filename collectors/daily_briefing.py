"""Build an auditable daily intelligence digest from indexed source records."""
import json
from common import conn

def run():
    with conn() as db, db.cursor() as cur:
        cur.execute("""
        CREATE TABLE IF NOT EXISTS daily_briefings (
          briefing_date DATE PRIMARY KEY,
          generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          item_count INTEGER NOT NULL DEFAULT 0,
          items JSONB NOT NULL DEFAULT '[]'::jsonb,
          methodology TEXT NOT NULL DEFAULT 'source-date + technology relevance + regulatory/clinical signal'
        )
        """)
        cur.execute("""
        WITH candidates AS (
          SELECT id, title_en, summary_en, original_url, source_name, source_type,
                 published_at, trial_phase, company, COALESCE(tags, ARRAY[]::text[]) AS tags,
                 (CASE WHEN source_type='clinical_trial' THEN 3
                       WHEN source_type='regulatory' THEN 4
                       WHEN source_type='company' THEN 2 ELSE 1 END
                  + CASE WHEN COALESCE(tags, ARRAY[]::text[]) && ARRAY['high'] THEN 3
                         WHEN COALESCE(tags, ARRAY[]::text[]) && ARRAY['medium'] THEN 1 ELSE 0 END
                  + CASE WHEN COALESCE(tags, ARRAY[]::text[]) && ARRAY['regulatory'] THEN 3 ELSE 0 END
                  + CASE WHEN published_at >= now() - interval '24 hours' THEN 2 ELSE 0 END) AS importance_score
          FROM news_items
          WHERE status='published'
            AND (published_at IS NULL OR published_at <= now() + interval '1 day')
            AND (published_at IS NULL OR published_at >= now() - interval '72 hours')
        )
        SELECT id,title_en,summary_en,original_url,source_name,source_type,published_at,
               trial_phase,company,tags,importance_score
        FROM candidates
        ORDER BY importance_score DESC, published_at DESC NULLS LAST
        LIMIT 15
        """)
        rows = cur.fetchall()
        items = []
        for row in rows:
            (rid,title,summary,url,source,kind,published,phase,company,tags,score)=row
            items.append({
                "id": rid, "title": title, "summary": summary or "",
                "url": url, "source": source or "Unknown source",
                "category": kind, "published_at": published.isoformat() if published else None,
                "phase": phase, "company": company, "tags": tags or [],
                "importance": "high" if score >= 7 else "medium" if score >= 4 else "standard",
                "score": int(score),
            })
        cur.execute("""
          INSERT INTO daily_briefings(briefing_date,item_count,items)
          VALUES (CURRENT_DATE,%s,%s::jsonb)
          ON CONFLICT (briefing_date) DO UPDATE
          SET generated_at=now(),item_count=EXCLUDED.item_count,items=EXCLUDED.items
        """, (len(items), json.dumps(items, ensure_ascii=False)))
    print(f"daily briefing: generated {len(items)} ranked records")

if __name__ == "__main__":
    run()
