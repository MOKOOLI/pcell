"""Optional Persian enrichment via configured DeepL or LibreTranslate API.

No unofficial public translation endpoint is called. Configure DEEPL_AUTH_KEY
or LIBRETRANSLATE_URL (and optionally LIBRETRANSLATE_API_KEY) in Actions secrets.
"""
import os
import time
import requests
from common import conn

def translate(text):
    if not text:
        return None
    deepl_key = os.getenv("DEEPL_AUTH_KEY")
    if deepl_key:
        url = "https://api-free.deepl.com/v2/translate" if deepl_key.endswith(":fx") else "https://api.deepl.com/v2/translate"
        response = requests.post(url, data={"text": text[:4500], "source_lang": "EN", "target_lang": "FA"},
                                 headers={"Authorization": f"DeepL-Auth-Key {deepl_key}"}, timeout=40)
        response.raise_for_status()
        return response.json()["translations"][0]["text"]
    endpoint = os.getenv("LIBRETRANSLATE_URL")
    if endpoint:
        data = {"q": text[:4500], "source": "en", "target": "fa", "format": "text"}
        key = os.getenv("LIBRETRANSLATE_API_KEY")
        if key: data["api_key"] = key
        response = requests.post(endpoint.rstrip("/") + "/translate", json=data, timeout=40)
        response.raise_for_status()
        return response.json()["translatedText"]
    raise RuntimeError("No translation provider configured; set DEEPL_AUTH_KEY or LIBRETRANSLATE_URL")

def run(limit=5):
    if not (os.getenv("DEEPL_AUTH_KEY") or os.getenv("LIBRETRANSLATE_URL")):
        print("translate: skipped; no supported translation provider configured")
        return
    with conn() as c, c.cursor() as cur:
        cur.execute("SELECT id,title_en,summary_en FROM news_items WHERE NOT is_translated ORDER BY published_at DESC NULLS LAST LIMIT %s", (limit,))
        rows = cur.fetchall()
    translated = 0
    for record_id, title, summary in rows:
        try:
            title_fa = translate(title)
            summary_fa = translate(summary) if summary else None
            with conn() as c, c.cursor() as cur:
                cur.execute("UPDATE news_items SET title_fa=%s, summary_fa=%s, is_translated=TRUE WHERE id=%s",
                            (title_fa, summary_fa, record_id))
            translated += 1
            time.sleep(0.5)
        except Exception as exc:
            print(f"translate: record {record_id} deferred: {type(exc).__name__}: {exc}")
            if any(x in str(exc).lower() for x in ("429", "rate", "quota", "blocked")):
                print("translate: provider throttled; stopping this batch")
                break
    print(f"translate: {translated} translated; {len(rows)-translated} pending; selected {len(rows)}")
