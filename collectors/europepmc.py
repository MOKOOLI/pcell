"""Europe PMC collector for recent biomedical literature and preprints."""
from datetime import date, timedelta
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
    response = requests.get(API, params={
        "query": f"({TERMS}) AND FIRST_PDATE:[{since} TO *]",
        "format": "json", "resultType": "core", "pageSize": 100,
        "sort": "P_PDATE_D desc",
    }, headers={"User-Agent": "PCELL-Research-Index/1.0"}, timeout=60)
    response.raise_for_status()
    records = response.json().get("resultList", {}).get("result", [])
    items = []
    for rec in records:
        title, url = clean(rec.get("title")), article_url(rec)
        if not title or not url:
            continue
        journal_info = rec.get("journalInfo") or {}
        journal = clean((journal_info.get("journal") or {}).get("title") or rec.get("journalTitle"))
        authors = clean(rec.get("authorString"))
        details = []
        if authors: details.append(f"Authors: {authors}")
        if journal: details.append(f"Journal: {journal}")
        if rec.get("doi"): details.append(f"DOI: {rec['doi']}")
        if rec.get("pmid"): details.append(f"PMID: {rec['pmid']}")
        if rec.get("pmcid"): details.append(f"PMCID: {rec['pmcid']}")
        if rec.get("isOpenAccess") == "Y": details.append("Open access: yes")
        abstract = clean(rec.get("abstractText"))
        summary = " ".join(x for x in [abstract, " | ".join(details)] if x)
        pub_date = rec.get("firstPublicationDate") or (
            f"{rec.get('pubYear')}-01-01" if rec.get("pubYear") else None
        )
        items.append({
            "title_en": title, "summary_en": summary[:1500],
            "original_url": url, "source_name": "Europe PMC",
            "source_type": "journal", "published_at": pub_date,
            "tags": ["europe-pmc", "research"],
        })
    print(f"europepmc: {save(items)} inserted from {len(records)} results")
