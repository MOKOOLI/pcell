"""Best-effort Persian translation with a circuit breaker.

Google's unofficial translation endpoint may throttle automated collectors.
A rate-limit response stops this enrichment batch immediately so ingestion of
scientific and trial records is never held up by translation.
"""
import time
from deep_translator import GoogleTranslator
from common import conn


def tr(text):
    if not text:
        return None
    return GoogleTranslator(source="en", target="fa").translate(text[:4500])


def run(limit=5):
    with conn() as c, c.cursor() as cur:
        cur.execute(
            "SELECT id,title_en,summary_en FROM news_items "
            "WHERE NOT is_translated ORDER BY published_at DESC NULLS LAST LIMIT %s",
            (limit,),
        )
        rows = cur.fetchall()

    translated = 0
    deferred = 0
    for record_id, title, summary in rows:
        try:
            title_fa = tr(title)
            time.sleep(1.5)
            summary_fa = tr(summary)
            with conn() as c, c.cursor() as cur:
                cur.execute(
                    "UPDATE news_items SET title_fa=%s, summary_fa=%s, is_translated=TRUE WHERE id=%s",
                    (title_fa, summary_fa, record_id),
                )
            translated += 1
            time.sleep(1.5)
        except Exception as exc:
            deferred += 1
            message = str(exc).lower()
            print(f"translate: record {record_id} deferred: {exc}")
            if any(term in message for term in ("too many requests", "429", "rate limit", "quota", "blocked")):
                print("translate: rate limit detected; opening circuit breaker and skipping remaining translations this run")
                break

    print(f"translate: {translated} translated; {deferred} deferred; {len(rows)} selected (limit {limit})")
