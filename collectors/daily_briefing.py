"""Build a freshness-gated, CGT-relevant and auditable daily intelligence digest."""
import json

try:
    from .common import conn, source_evidence_tier
    from .taxonomy import classify, classify_events
except ImportError:
    from common import conn, source_evidence_tier
    from taxonomy import classify, classify_events


EVENT_WEIGHTS = {
    "clinical-hold": 5,
    "safety-signal": 5,
    "regulatory-decision": 4,
    "clinical-readout": 4,
    "financing-or-ma": 3,
    "manufacturing": 2,
}


def rank_briefing_record(record):
    """Return a ranked, provenance-rich item, or None when it is not briefing-ready.

    Undated records and records without a canonical source URL are intentionally
    excluded from the main daily briefing. Taxonomy/event matches are discovery
    signals, not verification of the underlying claim.
    """
    title = (record.get("title_en") or "").strip()
    summary = (record.get("summary_en") or "").strip()
    url = (record.get("original_url") or "").strip()
    published = record.get("published_at")
    if not title or not url or published is None:
        return None

    tags = record.get("tags") or []
    text = " ".join((title, summary, " ".join(tags)))
    topic = classify(text)
    if not topic["relevant"]:
        return None

    events = classify_events(text)
    evidence = source_evidence_tier(url, record.get("source_type"), record.get("source_name"))
    score = int(topic["score"])
    score += sum(EVENT_WEIGHTS.get(event, 0) for event in events["event_types"])
    if evidence == "primary":
        score += 2
    elif evidence == "research":
        score += 1
    if record.get("published_at") and hasattr(record["published_at"], "timestamp"):
        # Recency is applied in SQL and kept separate from evidence strength.
        score += 1

    return {
        "id": record.get("id"),
        "title": title,
        "summary": summary,
        "url": url,
        "source": record.get("source_name") or "Unknown source",
        "category": record.get("source_type"),
        "published_at": published.isoformat() if hasattr(published, "isoformat") else str(published),
        "phase": record.get("trial_phase"),
        "company": record.get("company"),
        "tags": tags,
        "technologies": topic["technologies"],
        "event_types": events["event_types"],
        "evidence_tier": evidence,
        "evidence_note": "Source class is provenance metadata, not independent claim verification.",
        "importance": "high" if score >= 9 else "medium" if score >= 5 else "standard",
        "score": score,
    }


def run():
    with conn() as db, db.cursor() as cur:
        cur.execute("""
        CREATE TABLE IF NOT EXISTS daily_briefings (
          briefing_date DATE PRIMARY KEY,
          generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          item_count INTEGER NOT NULL DEFAULT 0,
          items JSONB NOT NULL DEFAULT '[]'::jsonb,
          methodology TEXT NOT NULL DEFAULT 'CGT taxonomy + event weighting + source provenance + publication freshness'
        )
        """)
        cur.execute("""
          SELECT id, title_en, summary_en, original_url, source_name, source_type,
                 published_at, trial_phase, company, COALESCE(tags, ARRAY[]::text[]) AS tags
          FROM news_items
          WHERE status='published'
            AND published_at IS NOT NULL
            AND published_at <= now() + interval '1 day'
            AND published_at >= now() - interval '72 hours'
            AND original_url IS NOT NULL
            AND BTRIM(original_url) <> ''
          ORDER BY published_at DESC
          LIMIT 250
        """)
        columns = [column[0] for column in cur.description]
        candidates = [dict(zip(columns, row)) for row in cur.fetchall()]
        ranked = [item for record in candidates if (item := rank_briefing_record(record))]
        ranked.sort(key=lambda item: (item["score"], item["published_at"]), reverse=True)
        items = ranked[:15]
        cur.execute("""
          INSERT INTO daily_briefings(briefing_date,item_count,items,methodology)
          VALUES (CURRENT_DATE,%s,%s::jsonb,
            'Published within 72h; CGT taxonomy gate; event-weighted ranking; source provenance tier')
          ON CONFLICT (briefing_date) DO UPDATE
          SET generated_at=now(),item_count=EXCLUDED.item_count,items=EXCLUDED.items,
              methodology=EXCLUDED.methodology
        """, (len(items), json.dumps(items, ensure_ascii=False)))
    print(f"daily briefing: ranked {len(candidates)} recent candidates; published {len(items)} CGT-relevant records")


if __name__ == "__main__":
    run()
