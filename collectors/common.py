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

def save(items):
    """items: list of dicts. Skips duplicates by original_url. Returns inserted count."""
    if not items:
        return 0
    cols = ["title_en","summary_en","original_url","source_name","source_type",
            "published_at","tags","trial_phase","patent_number","company","image_url"]
    sql = f"INSERT INTO news_items ({','.join(cols)}) VALUES %s ON CONFLICT (original_url) DO NOTHING"
    rows = [tuple(i.get(c) for c in cols) for i in items]
    with conn() as c, c.cursor() as cur:
        psycopg2.extras.execute_values(cur, sql, rows)
        return cur.rowcount
