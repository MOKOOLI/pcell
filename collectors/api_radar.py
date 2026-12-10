"""API-first literature and preprint discovery for the PCELL Global News Radar.

Providers are queried independently so one outage cannot stop the remaining feeds.
Records are discovery candidates only and are sent to the editorial review queue.
"""
from datetime import date, datetime, timedelta
import time
import requests

from common import clean, relevant, save, source_evidence_tier, source_host_tag, story_candidate_tag
from provider_health import record_provider_run

TIMEOUT = 25
HEADERS = {"User-Agent": "PCELL-Global-Intelligence/1.0 (research discovery; contact: editorial@pcell.app)"}
TERMS = [
    '"cell therapy"', '"CAR-T"', '"CAR T"', '"TCR-T"', '"tumor infiltrating lymphocyte"',
    '"natural killer cell therapy"', '"mesenchymal stromal cell"', '"iPSC-derived cell"',
    '"hematopoietic stem cell therapy"', '"regulatory T cell therapy"', '"gamma delta T cell"',
]


def _date(value):
    if not value:
        return None
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return None


def _record(title, abstract, url, source, published, external_id=None, source_type="research", evidence_url=None):
    title = clean(title)
    abstract = clean(abstract)
    if not title or not url or not relevant(title + " " + abstract):
        return None
    tags = ["api-radar", source_type, "cell-therapy"]
    candidate = story_candidate_tag(title)
    if candidate:
        tags.append(candidate)
    provenance_url = evidence_url or url
    tags.append("evidence-tier:" + source_evidence_tier(provenance_url, source_type, source))
    tags.append(source_host_tag(provenance_url))
    if external_id:
        tags.append("external-id:" + str(external_id))
    return {
        "title_en": title,
        "summary_en": abstract[:1500],
        "original_url": url,
        "source_name": source,
        "source_type": source_type,
        "published_at": _date(published),
        "external_id": str(external_id) if external_id else None,
        "tags": tags,
        "source_confidence": "discovery_lead",
    }


def fetch_europe_pmc(session=requests):
    since = (date.today() - timedelta(days=30)).isoformat()
    query = "(" + " OR ".join(TERMS) + f") AND FIRST_PDATE:[\"{since}\" TO \"3000-12-31\"]"
    url = "https://www.ebi.ac.uk/europepmc/webservices/rest/search"
    response = session.get(url, params={"query": query, "format": "json", "pageSize": 100, "sort": "FIRST_PDATE_D"}, headers=HEADERS, timeout=TIMEOUT)
    response.raise_for_status()
    payload = response.json()
    records = []
    for item in payload.get("resultList", {}).get("result", []):
        doi = item.get("doi")
        pmid = item.get("pmid")
        link = "https://doi.org/" + doi if doi else ("https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" if pmid else None)
        evidence_url = "https://europepmc.org/article/MED/" + pmid if pmid else link
        record = _record(item.get("title"), item.get("abstractText"), link, "Europe PMC", item.get("firstPublicationDate"), doi or pmid, evidence_url=evidence_url)
        if record:
            records.append(record)
    return records


def fetch_pubmed(session=requests):
    query = "(" + " OR ".join(TERMS) + ")"
    base = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"
    search = session.get(base + "esearch.fcgi", params={"db": "pubmed", "term": query, "retmax": 100, "sort": "date", "retmode": "json"}, headers=HEADERS, timeout=TIMEOUT)
    search.raise_for_status()
    ids = search.json().get("esearchresult", {}).get("idlist", [])
    if not ids:
        return []
    summary = session.get(base + "esummary.fcgi", params={"db": "pubmed", "id": ",".join(ids), "retmode": "json"}, headers=HEADERS, timeout=TIMEOUT)
    summary.raise_for_status()
    payload = summary.json().get("result", {})
    records = []
    for pmid in ids:
        item = payload.get(pmid, {})
        doi = next((x.get("value") for x in item.get("articleids", []) if x.get("idtype") == "doi"), None)
        link = "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/"
        record = _record(item.get("title"), "", link, "PubMed", item.get("pubdate"), pmid, "research")
        if record:
            records.append(record)
    return records


def fetch_biorxiv(server="biorxiv", session=requests):
    url = "https://api.biorxiv.org/details/" + server + "/7d/0"
    response = session.get(url, headers=HEADERS, timeout=TIMEOUT)
    response.raise_for_status()
    payload = response.json()
    records = []
    for item in payload.get("collection", []):
        doi = item.get("doi")
        platform = "biorxiv" if server == "biorxiv" else "medrxiv"
        link = "https://www." + platform + ".org/content/" + doi if doi else None
        record = _record(item.get("title"), item.get("abstract"), link, "bioRxiv" if server == "biorxiv" else "medRxiv", item.get("date"), doi, "preprint")
        if record:
            records.append(record)
    return records


def fetch_crossref(session=requests):
    """Discover recent scholarly works through Crossref's public REST API."""
    since = (date.today() - timedelta(days=30)).isoformat()
    response = session.get(
        "https://api.crossref.org/works",
        params={
            "query": "cell therapy CAR-T TCR-T NK MSC iPSC stem cell",
            "filter": f"from-pub-date:{since}",
            "rows": 100,
            "select": "DOI,title,published,created,type,URL",
        },
        headers=HEADERS,
        timeout=TIMEOUT,
    )
    response.raise_for_status()
    items = response.json().get("message", {}).get("items", [])
    records = []
    for item in items:
        titles = item.get("title") or []
        title = titles[0] if titles else ""
        doi = item.get("DOI")
        link = "https://doi.org/" + doi if doi else item.get("URL")
        parts = (item.get("published") or item.get("created") or {}).get("date-parts") or []
        published = "-".join(str(part) for part in parts[0]) if parts else None
        record = _record(title, "", link, "Crossref", published, doi, "research")
        if record:
            records.append(record)
    return records


def _openalex_abstract(inverted_index):
    if not isinstance(inverted_index, dict):
        return ""
    words = []
    for token, positions in inverted_index.items():
        for position in positions:
            if isinstance(position, int) and 0 <= position < 5000:
                words.append((position, token))
    return " ".join(token for _, token in sorted(words))


def fetch_openalex(session=requests):
    """Discover recent scholarly works through OpenAlex without requiring a key."""
    since = (date.today() - timedelta(days=30)).isoformat()
    response = session.get(
        "https://api.openalex.org/works",
        params={
            "search": "cell therapy CAR-T TCR-T natural killer mesenchymal stromal iPSC",
            "filter": f"from_publication_date:{since}",
            "per-page": 100,
            "sort": "publication_date:desc",
        },
        headers=HEADERS,
        timeout=TIMEOUT,
    )
    response.raise_for_status()
    records = []
    for item in response.json().get("results", []):
        doi = item.get("doi")
        landing = (item.get("primary_location") or {}).get("landing_page_url")
        link = doi or landing or item.get("id")
        if doi and doi.startswith("https://doi.org/"):
            link = doi
        abstract = _openalex_abstract(item.get("abstract_inverted_index"))
        record = _record(
            item.get("title"), abstract, link, "OpenAlex",
            item.get("publication_date"), item.get("id"), "research",
        )
        if record:
            records.append(record)
    return records


def run():
    providers = [
        ("Europe PMC", fetch_europe_pmc),
        ("PubMed", fetch_pubmed),
        ("bioRxiv", lambda: fetch_biorxiv("biorxiv")),
        ("medRxiv", lambda: fetch_biorxiv("medrxiv")),
        ("Crossref", fetch_crossref),
        ("OpenAlex", fetch_openalex),
    ]
    total = 0
    failures = []
    for name, fetcher in providers:
        started = time.monotonic()
        seen = inserted = 0
        try:
            items = fetcher()
            seen = len(items)
            inserted = save(items)
            total += inserted
            record_provider_run(name, "success", time.monotonic() - started, seen, inserted)
            print(f"api_radar/{name}: {inserted} inserted from {seen} candidates")
        except Exception as exc:
            failures.append(name)
            message = f"{type(exc).__name__}: {str(exc)[:250]}"
            print(f"api_radar/{name} failed: {message}")
            try:
                record_provider_run(name, "failed", time.monotonic() - started, seen, inserted, message)
            except Exception as telemetry_error:
                print(f"api_radar/{name} health telemetry failed: {type(telemetry_error).__name__}")
    print(f"API radar complete: {total} inserted; failed providers: {len(failures)}/{len(providers)}")
    if failures:
        print("Provider failures: " + ", ".join(failures))
        raise RuntimeError(
            f"API radar partially failed: {len(failures)}/{len(providers)} providers failed: "
            + ", ".join(failures)
        )


if __name__ == "__main__":
    run()
