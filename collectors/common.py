import os, re, psycopg2, psycopg2.extras

KEYWORDS = ["cell therapy", "car-t", "car t", "stem cell", "gene therapy",
            "mesenchymal", "tcr", "nk cell", "ipsc", "cell-based", "crispr"]

def conn():
    return psycopg2.connect(os.environ["DATABASE_URL"])

def clean(t):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", t or "")).strip()

def relevant(text):
    t = (text or "").lower()
    return any(k in t for k in KEYWORDS)

def save(items, update_existing=False):
    """Save source records by URL. Optionally refresh mutable trial fields on conflict."""
    if not items:
        return 0
    cols = ["title_en","summary_en","original_url","source_name","source_type",
            "published_at","tags","trial_phase","patent_number","company","image_url"]
    conflict = ("DO UPDATE SET title_en=EXCLUDED.title_en, summary_en=EXCLUDED.summary_en, "
                "source_name=EXCLUDED.source_name, published_at=EXCLUDED.published_at, "
                "tags=EXCLUDED.tags, trial_phase=EXCLUDED.trial_phase, company=EXCLUDED.company"
                if update_existing else "DO NOTHING")
    sql = f"INSERT INTO news_items ({','.join(cols)}) VALUES %s ON CONFLICT (original_url) {conflict}"
    rows = [tuple(i.get(c) for c in cols) for i in items]
    with conn() as c, c.cursor() as cur:
        psycopg2.extras.execute_values(cur, sql, rows)
        return cur.rowcount
