"""Europe PMC collector for recent biomedical literature and preprints."""
from datetime import date, timedelta
import time
import requests
from common import save, clean

API = "https://www.ebi.ac.uk/europepmc/webservices/rest/search"
TERMS = (
    '"cell therapy" OR "CAR-T" OR "CAR T" OR "stem cell therapy" OR '
    '"mesenchymal stem cell" OR "induced pluripotent stem cell" OR '
    '"natural killer cell" OR "T cell receptor"'
)

def article_url(rec):
    if rec.get("pmid"):
        return f"https://pubmed.ncbi.nlm.nih.gov/{rec['pmid']}/"
    if rec.get("doi"):
        return f"https://doi.org/{rec['doi']}"
    if rec.get("source") and rec.get("id"):
        return f"https://europepmc.org/article/{rec['source']}/{rec['id']}"
    return None

def run():
    since = (date.today() - timedelta(days=45)).isoformat()
    query = f"({TERMS}) AND FIRST_PDATE:[{since} TO *]"
    all_records, seen = [], set()
    for page in range(0, 300, 100):
        response = None
        for attempt in range(4):
            try:
                response = requests.get(API, params={
                    "query": query, "format": "json", "resultType": "core",
                    "pageSize": 100, "cursorMark": "*" if page == 0 else cursor,
                    "sort": "P_PDATE_D desc",
                }, headers={"User-Agent": "PCELL-Research-Index/1.0"}, timeout=60)
                if response.status_code in (429, 500, 502, 503, 504):
                    response.raise_for_status()
                response.raise_for_status()
                break
            except requests.RequestException:
                if attempt == 3: raise
                time.sleep(2 ** attempt)
        payload = response.json()
        data = payload.get("resultList", {}).get("result", [])
        for rec in data:
            key = rec.get("pmid") or rec.get("doi") or rec.get("id")
            if key and key not in seen:
                seen.add(key); all_records.append(rec)
        next_cursor = payload.get("nextCursorMark")
        if not data or not next_cursor or next_cursor == (cursor if page else "*"):
            break
        cursor = next_cursor
        if len(data) < 100:
            break
    items = []
    for rec in all_records:
        title, url = clean(rec.get("title")), article_url(rec)
        if not title or not url: continue
        journal_info = rec.get("journalInfo") or {}
        journal = clean((journal_info.get("journal") or {}).get("title") or rec.get("journalTitle"))
        authors = clean(rec.get("authorString"))
        details = [f"Authors: {authors}" if authors else None,
                   f"Journal: {journal}" if journal else None,
                   f"DOI: {rec['doi']}" if rec.get("doi") else None,
                   f"PMID: {rec['pmid']}" if rec.get("pmid") else None,
                   f"PMCID: {rec['pmcid']}" if rec.get("pmcid") else None]
        abstract = clean(rec.get("abstractText"))
        summary = " ".join(x for x in [abstract, " | ".join(x for x in details if x)] if x)
        items.append({
            "title_en": title, "summary_en": summary[:1500], "original_url": url,
            "source_name": journal or "Europe PMC", "source_type": "journal",
            "published_at": rec.get("firstPublicationDate") or (f"{rec.get('pubYear')}-01-01" if rec.get("pubYear") else None),
            "tags": ["europe-pmc", "research"],
        })
    print(f"europepmc: {save(items)} inserted from {len(items)} unique results")
