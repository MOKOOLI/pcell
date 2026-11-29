"""Rate-limited Persian translation for newly collected records.

Google Translate is a best-effort enrichment source: transient throttling must
not fail collection or mark a record translated when translation did not finish.
"""
import random
import time
from deep_translator import GoogleTranslator
from common import conn


def tr(text, attempts=3):
    if not text:
        return None
    last_error = None
    for attempt in range(attempts):
        try:
            # Keep requests comfortably below the provider's practical limits.
            return GoogleTranslator(source="en", target="fa").translate(text[:4500])
        except Exception as exc:
            last_error = exc
            if attempt + 1 < attempts:
                time.sleep((2 ** attempt) * 2 + random.uniform(0.2, 1.0))
    raise last_error


def run(limit=20):
    with conn() as c, c.cursor() as cur:
        cur.execute(
            "SELECT id,title_en,summary_en FROM news_items "
            "WHERE NOT is_translated ORDER BY published_at DESC NULLS LAST LIMIT %s",
            (limit,),
        )
        rows = cur.fetchall()

    translated = 0
    failed = 0
    for record_id, title, summary in rows:
        try:
            title_fa = tr(title)
            time.sleep(1.2)
            summary_fa = tr(summary)
            with conn() as c, c.cursor() as cur:
                cur.execute(
                    "UPDATE news_items SET title_fa=%s, summary_fa=%s, is_translated=TRUE WHERE id=%s",
                    (title_fa, summary_fa, record_id),
                )
            translated += 1
            time.sleep(1.2)
        except Exception as exc:
            failed += 1
            print(f"translate: record {record_id} deferred after retries: {exc}")

    print(f"translate: {translated} translated; {failed} deferred; {len(rows)} processed (limit {limit})")
