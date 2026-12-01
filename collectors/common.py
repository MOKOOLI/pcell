import os, re, psycopg2, psycopg2.extras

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
        psycopg2.extras.execute_values(cur, sql, rows)
        return cur.rowcount
