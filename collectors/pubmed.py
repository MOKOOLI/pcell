"""PubMed E-utilities collector with bounded retries and provider telemetry."""
import time
import requests
import xml.etree.ElementTree as ET
from common import save, clean
from provider_health import record_provider_run
from taxonomy import classify, therapy_class_tags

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



def _iso_publication_date(year, month, day):
    """Build an ISO date only when year, month, and day are all supplied."""
    if not (year and str(year).isdigit() and month and day and str(day).isdigit()):
        return None
    month_text = str(month).strip().lower()
    month_numbers = {
        "jan": 1, "january": 1, "feb": 2, "february": 2,
        "mar": 3, "march": 3, "apr": 4, "april": 4,
        "may": 5, "jun": 6, "june": 6, "jul": 7, "july": 7,
        "aug": 8, "august": 8, "sep": 9, "sept": 9, "september": 9,
        "oct": 10, "october": 10, "nov": 11, "november": 11,
        "dec": 12, "december": 12,
    }
    month_number = int(month_text) if month_text.isdigit() else month_numbers.get(month_text)
    if not month_number:
        return None
    try:
        from datetime import date
        return date(int(year), month_number, int(day)).isoformat()
    except (TypeError, ValueError):
        return None


def _publication_date(article):
    """Prefer a full electronic date, then a full journal issue date."""
    for node in article.findall(".//Article/ArticleDate"):
        value = _iso_publication_date(
            text(node.find("Year")), text(node.find("Month")), text(node.find("Day"))
        )
        if value:
            return value
    pubdate = article.find(".//PubDate")
    if pubdate is None:
        return None
    return _iso_publication_date(
        text(pubdate.find("Year")), text(pubdate.find("Month")), text(pubdate.find("Day"))
    )


def run():
    started = time.monotonic()
    query = '("cell therapy"[Title/Abstract] OR "CAR-T"[Title/Abstract] OR "CAR T"[Title/Abstract] OR "stem cell therapy"[Title/Abstract] OR "mesenchymal stem cell"[Title/Abstract] OR "natural killer cell"[Title/Abstract] OR "gene therapy"[Title/Abstract] OR "AAV vector"[Title/Abstract] OR "adeno-associated virus"[Title/Abstract] OR "lentiviral vector"[Title/Abstract] OR "retroviral vector"[Title/Abstract] OR "adenoviral vector"[Title/Abstract] OR "non-viral gene delivery"[Title/Abstract] OR CRISPR[Title/Abstract] OR "base editing"[Title/Abstract] OR "prime editing"[Title/Abstract] OR "genome editing"[Title/Abstract] OR "gene replacement"[Title/Abstract] OR "gene silencing"[Title/Abstract])'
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
            date_value = _publication_date(article)
            journal = text(article.find(".//Journal/Title")) or "PubMed"
            signal = classify(title + " " + abstract)
            tags = ["pubmed", "research", "evidence-tier:research", "index-host:pubmed.ncbi.nlm.nih.gov"]
            if signal["relevant"]:
                tags += therapy_class_tags(signal["technologies"])
                tags += ["tech:" + name.lower().replace(" ", "-").replace("/", "-") for name in signal["technologies"]]
            items.append({
                "title_en": title, "summary_en": abstract[:1500],
                "original_url": article_url(article, pmid),
                "source_name": journal, "source_type": article_source_type(article),
                "published_at": date_value, "tags": tags,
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
