import os, re, json, psycopg2, psycopg2.extras

KEYWORDS = ["cell therapy", "car-t", "car t", "stem cell", "gene therapy",
            "mesenchymal", "tcr", "nk cell", "ipsc", "cell-based", "crispr"]

def conn():
    return psycopg2.connect(os.environ["DATABASE_URL"])

def clean(t):
    return re.sub(r"\\s+", " ", re.sub(r"<[^>]+>", " ", t or "")).strip()

def relevant(text):
    t = (text or "").lower()
    return any(k in t for k in KEYWORDS)

def save(items, update_existing=False):
    """Save source records by canonical URL; refresh mutable trial metadata on conflict."""
    if not items:
        return 0
    cols = [
        "title_en","summary_en","original_url","source_name","source_type",
        "published_at","tags","trial_phase","patent_number","company","image_url",
        "external_id","trial_status","study_type","enrollment_count","start_date",
        "completion_date","conditions","interventions","countries","results_available",
        "source_confidence"
    ]
    conflict = (
        "DO UPDATE SET title_en=EXCLUDED.title_en, summary_en=EXCLUDED.summary_en, "
        "source_name=EXCLUDED.source_name, published_at=EXCLUDED.published_at, "
        "tags=EXCLUDED.tags, trial_phase=EXCLUDED.trial_phase, company=EXCLUDED.company, "
        "external_id=EXCLUDED.external_id, trial_status=EXCLUDED.trial_status, "
        "study_type=EXCLUDED.study_type, enrollment_count=EXCLUDED.enrollment_count, "
        "start_date=EXCLUDED.start_date, completion_date=EXCLUDED.completion_date, "
        "conditions=EXCLUDED.conditions, interventions=EXCLUDED.interventions, "
        "countries=EXCLUDED.countries, results_available=EXCLUDED.results_available, "
        "source_confidence=EXCLUDED.source_confidence"
        if update_existing else "DO NOTHING"
    )
    sql = f"INSERT INTO news_items ({','.join(cols)}) VALUES %s ON CONFLICT (original_url) {conflict}"
    rows = [tuple((i.get(c) if i.get(c) is not None else []) if c in {"conditions", "interventions", "countries"} else i.get(c) for c in cols) for i in items]
    with conn() as c, c.cursor() as cur:
        # Keep field-level collector events separate from snapshot-based trial_change_events.
        cur.execute("""
            CREATE TABLE IF NOT EXISTS trial_field_change_events (
                id BIGSERIAL PRIMARY KEY,
                external_id TEXT NOT NULL,
                original_url TEXT NOT NULL,
                company TEXT,
                source_name TEXT,
                field_name TEXT NOT NULL,
                old_value JSONB,
                new_value JSONB,
                detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        """)
        trial_items = [item for item in items if item.get("source_type") == "clinical_trial" and item.get("original_url")]
        tracked_fields = (
            "title_en", "trial_phase", "trial_status", "company", "enrollment_count",
            "start_date", "completion_date", "conditions", "interventions", "countries",
            "results_available", "study_type"
        )
        for item in trial_items:
            cur.execute(
                "SELECT external_id, title_en, trial_phase, trial_status, company, enrollment_count, "
                "start_date, completion_date, conditions, interventions, countries, results_available, study_type "
                "FROM news_items WHERE original_url=%s LIMIT 1",
                (item["original_url"],)
            )
            previous = cur.fetchone()
            if previous:
                old_values = dict(zip(("external_id",) + tracked_fields, previous))
                for field in tracked_fields:
                    old_value = old_values.get(field)
                    new_value = item.get(field)
                    if old_value is not None and hasattr(old_value, "isoformat"):
                        old_value = old_value.isoformat()
                    if new_value is not None and hasattr(new_value, "isoformat"):
                        new_value = new_value.isoformat()
                    if old_value != new_value:
                        cur.execute(
                            "INSERT INTO trial_field_change_events "
                            "(external_id, original_url, company, source_name, field_name, old_value, new_value) "
                            "VALUES (%s,%s,%s,%s,%s,%s::jsonb,%s::jsonb)",
                            (
                                item.get("external_id") or old_values.get("external_id") or "unknown",
                                item["original_url"], item.get("company"), item.get("source_name"), field,
                                json.dumps(old_value, default=str), json.dumps(new_value, default=str)
                            )
                        )
        psycopg2.extras.execute_values(cur, sql, rows)
        return cur.rowcount
