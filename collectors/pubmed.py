"""PubMed E-utilities collector with bounded retries and provider telemetry."""
import time
import requests
import xml.etree.ElementTree as ET
from common import save, clean
from provider_health import record_provider_run

B = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"
HEADERS = {"User-Agent": "PCELL-Research-Index/1.0 (contact: admin@pcell.app)"}


def _record_health(provider, status, duration_seconds, records_seen=0,
                   records_inserted=0, error=None):
    """Telemetry must never hide the collector's actual provider outcome."""
    try:
        record_provider_run(
            provider, status, duration_seconds, records_seen,
            records_inserted, error,
        )
    except Exception as exc:
        print(f"pubmed telemetry warning ({provider}): {exc}")


def get(url, params):
    last = None
    for attempt in range(4):
        try:
            response = requests.get(url, params=params, headers=HEADERS, timeout=45)
            if response.status_code in (429, 500, 502, 503, 504):
                response.raise_for_status()
            response.raise_for_status()
            return response
        except requests.RequestException as exc:
            last = exc
            if attempt == 3:
                break
            time.sleep(2 ** attempt)
    raise last


def text(node):
    return clean("".join(node.itertext())) if node is not None else ""


def article_url(article, pmid):
    """Prefer DOI identity so PubMed and Europe PMC converge on one record URL."""
    doi = next((text(node) for node in article.findall(".//PubmedData/ArticleIdList/ArticleId")
                if (node.get("IdType") or "").lower() == "doi" and text(node)), None)
    return f"https://doi.org/{doi}" if doi else f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/"


def article_source_type(article):
    """Classify indexed PubMed preprints from explicit publication-type metadata."""
    publication_types = [
        text(node).lower()
        for node in article.findall(".//PublicationTypeList/PublicationType")
    ]
    return "preprint" if any("preprint" in value for value in publication_types) else "journal"


def pubmed_publication_date(pubdate):
    """Return an exact calendar date; do not invent month/day for partial dates."""
    if pubdate is None:
        return None
    year = text(pubdate.find("Year"))
    month = text(pubdate.find("Month"))
    day = text(pubdate.find("Day"))
    if not (year.isdigit() and len(year) == 4 and month and day.isdigit()):
        return None
    from datetime import datetime
    try:
        try:
            month_number = datetime.strptime(month, "%b").month
        except ValueError:
            month_number = int(month)
        return datetime(int(year), month_number, int(day)).date().isoformat()
    except (ValueError, TypeError):
        return None

def run():
    started = time.monotonic()
    query = '("cell therapy"[Title/Abstract] OR "CAR-T"[Title/Abstract] OR "CAR T"[Title/Abstract] OR "stem cell therapy"[Title/Abstract] OR "mesenchymal stem cell"[Title/Abstract] OR "natural killer cell"[Title/Abstract])'
    ids = []
    try:
        step_started = time.monotonic()
        try:
            payload = get(B + "esearch.fcgi", {
                "db": "pubmed", "retmode": "json", "retmax": 100,
                "sort": "pub date", "reldate": 30, "datetype": "pdat", "term": query,
            }).json()
            ids = payload.get("esearchresult", {}).get("idlist", [])
            _record_health(
                "PubMed ESearch", "success", time.monotonic() - step_started,
                len(ids),
            )
        except Exception as exc:
            _record_health(
                "PubMed ESearch", "failed", time.monotonic() - step_started,
                error=str(exc),
            )
            raise

        if not ids:
            _record_health(
                "PubMed merged ingestion", "success",
                time.monotonic() - started, 0, 0,
            )
            print("pubmed: 0 results in the last 30 days")
            return

        step_started = time.monotonic()
        try:
            xml = get(B + "efetch.fcgi", {
                "db": "pubmed", "id": ",".join(ids), "retmode": "xml",
            }).text
            root = ET.fromstring(xml)
            articles = root.findall(".//PubmedArticle")
            _record_health(
                "PubMed EFetch", "success", time.monotonic() - step_started,
                len(articles),
            )
        except Exception as exc:
            _record_health(
                "PubMed EFetch", "failed", time.monotonic() - step_started,
                error=str(exc),
            )
            raise

        items = []
        for article in articles:
            pmid = text(article.find(".//PMID"))
            title = text(article.find(".//ArticleTitle"))
            abstract = " ".join(text(n) for n in article.findall(".//Abstract/AbstractText") if text(n))
            if not pmid or not title:
                continue
            pubdate = article.find(".//PubDate")
            year = text(pubdate.find("Year")) if pubdate is not None else ""
            date_value = pubmed_publication_date(pubdate)
            date_context = f"Publication year: {year}" if year.isdigit() and not date_value else ""
            summary = " | ".join(value for value in (abstract, date_context) if value)
            journal = text(article.find(".//Journal/Title")) or "PubMed"
            items.append({
                "title_en": title, "summary_en": summary[:1500],
                "original_url": article_url(article, pmid),
                "source_name": journal, "source_type": article_source_type(article),
                "published_at": date_value, "tags": ["pubmed", "research", "evidence-tier:research", "index-host:pubmed.ncbi.nlm.nih.gov"],
            })

        inserted = save(items)
        _record_health(
            "PubMed merged ingestion", "success",
            time.monotonic() - started, len(articles), inserted,
        )
        print(f"pubmed: {inserted} inserted from {len(items)} parsed articles ({len(ids)} IDs)")
    except Exception as exc:
        _record_health(
            "PubMed merged ingestion", "failed",
            time.monotonic() - started, len(ids), error=str(exc),
        )
        raise
