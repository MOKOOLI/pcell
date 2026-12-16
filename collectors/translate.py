"""Optional Persian enrichment with ordered, failover-capable translation providers.

Provider order: Google Cloud Translation, DeepL, then LibreTranslate.
Configure GOOGLE_CLOUD_TRANSLATE_API_KEY, DEEPL_AUTH_KEY, or
LIBRETRANSLATE_URL (and optionally LIBRETRANSLATE_API_KEY) in GitHub Actions.
"""
import html
import os
import time

import requests

from common import conn


def _google_translate(text, api_key):
    response = requests.post(
        "https://translation.googleapis.com/language/translate/v2",
        params={"key": api_key},
        json={"q": text[:4500], "source": "en", "target": "fa", "format": "text"},
        timeout=40,
    )
    response.raise_for_status()
    translated = response.json()["data"]["translations"][0]["translatedText"]
    return html.unescape(translated)


def _deepl_translate(text, auth_key):
    url = (
        "https://api-free.deepl.com/v2/translate"
        if auth_key.endswith(":fx")
        else "https://api.deepl.com/v2/translate"
    )
    response = requests.post(
        url,
        data={"text": text[:4500], "source_lang": "EN", "target_lang": "FA"},
        headers={"Authorization": f"DeepL-Auth-Key {auth_key}"},
        timeout=40,
    )
    response.raise_for_status()
    return response.json()["translations"][0]["text"]


def _libre_translate(text, endpoint, api_key=None):
    data = {"q": text[:4500], "source": "en", "target": "fa", "format": "text"}
    if api_key:
        data["api_key"] = api_key
    response = requests.post(
        endpoint.rstrip("/") + "/translate", json=data, timeout=40
    )
    response.raise_for_status()
    return response.json()["translatedText"]


def translate(text):
    if not text:
        return None

    providers = []
    google_key = os.getenv("GOOGLE_CLOUD_TRANSLATE_API_KEY")
    deepl_key = os.getenv("DEEPL_AUTH_KEY")
    libre_url = os.getenv("LIBRETRANSLATE_URL")
    libre_key = os.getenv("LIBRETRANSLATE_API_KEY")

    if google_key:
        providers.append(("Google Cloud Translation", lambda: _google_translate(text, google_key)))
    if deepl_key:
        providers.append(("DeepL", lambda: _deepl_translate(text, deepl_key)))
    if libre_url:
        providers.append(("LibreTranslate", lambda: _libre_translate(text, libre_url, libre_key)))

    if not providers:
        raise RuntimeError(
            "No translation provider configured; set GOOGLE_CLOUD_TRANSLATE_API_KEY, "
            "DEEPL_AUTH_KEY, or LIBRETRANSLATE_URL"
        )

    errors = []
    for provider_name, operation in providers:
        try:
            translated = operation()
            if translated:
                return translated
            raise RuntimeError("provider returned an empty translation")
        except Exception as exc:
            # Never include exception text: HTTP errors can contain credential-bearing URLs.
            errors.append(f"{provider_name}: {type(exc).__name__}")
            print(f"translate: {provider_name} failed; trying next configured provider ({type(exc).__name__})")

    raise RuntimeError("All configured translation providers failed: " + " | ".join(errors))


def run(limit=5):
    configured = any(
        os.getenv(name)
        for name in (
            "GOOGLE_CLOUD_TRANSLATE_API_KEY",
            "DEEPL_AUTH_KEY",
            "LIBRETRANSLATE_URL",
        )
    )
    if not configured:
        print("translate: skipped; no supported translation provider configured")
        return

    with conn() as c, c.cursor() as cur:
        cur.execute(
            "SELECT id,title_en,summary_en FROM news_items "
            "WHERE NOT is_translated ORDER BY published_at DESC NULLS LAST LIMIT %s",
            (limit,),
        )
        rows = cur.fetchall()

    translated = 0
    for record_id, title, summary in rows:
        try:
            title_fa = translate(title)
            summary_fa = translate(summary) if summary else None
            with conn() as c, c.cursor() as cur:
                cur.execute(
                    "UPDATE news_items SET title_fa=%s, summary_fa=%s, "
                    "is_translated=TRUE WHERE id=%s",
                    (title_fa, summary_fa, record_id),
                )
            translated += 1
            time.sleep(0.5)
        except Exception as exc:
            print(f"translate: record {record_id} deferred: {type(exc).__name__}")
            if any(x in str(exc).lower() for x in ("429", "rate", "quota", "blocked")):
                print("translate: provider throttled; stopping this batch")
                break

    print(
        f"translate: {translated} translated; {len(rows)-translated} pending; "
        f"selected {len(rows)}"
    )
