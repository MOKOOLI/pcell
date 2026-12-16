"""Europe PMC collector with per-page provider health telemetry."""
from datetime import date, timedelta
import time
import requests
from common import save, clean
from provider_health import record_provider_run
from taxonomy import classify, therapy_class_tags

API = "https://www.ebi.ac.uk/europepmc/webservices/rest/search"
TERMS = (
    '"cell therapy" OR "CAR-T" OR "CAR T" OR "stem cell therapy" OR '
    '"mesenchymal stem cell" OR "induced pluripotent stem cell" OR '
    '"natural killer cell" OR "T cell receptor" OR "gene therapy" OR '
    '"AAV vector" OR "adeno-associated virus" OR "lentiviral vector" OR '
    '"retroviral vector" OR "adenoviral vector" OR "non-viral gene delivery" OR '
    'CRISPR OR "base editing" OR "prime editing" OR "genome editing" OR '
    '"gene replacement" OR "gene silencing"'
)


def _record_health(provider, status, duration_seconds, records_seen=0,
                   records_inserted=0, error=None):
    """Telemetry errors are warnings and must not mask provider outcomes."""
    try:
        record_provider_run(
            provider, status, duration_seconds, records_seen,
            records_inserted, error,
        )
    except Exception as exc:
        print(f"Europe PMC telemetry warning ({provider}): {exc}")


def article_url(rec):
    # Prefer DOI identity across indexes; PubMed and Europe PMC may assign different record URLs.
    if rec.get("doi"):
        return f"https://doi.org/{str(rec['doi']).strip()}"
    if rec.get("pmid"):
        return f"https://pubmed.ncbi.nlm.nih.gov/{rec['pmid']}/"
    if rec.get("source") and rec.get("id"):
        return f"https://europepmc.org/article/{rec['source']}/{rec['id']}"
    return None


def _request_page(query, cursor):
    last = None
    for attempt in range(4):
        try:
            response = requests.get(
                API,
                params={
                    "query": query, "format": "json", "resultType": "core",
                    "pageSize": 100, "cursorMark": cursor,
                    "sort": "P_PDATE_D desc",
                },
                headers={"User-Agent": "PCELL-Research-Index/1.0"},
                timeout=60,
            )
            if response.status_code in (429, 500, 502, 503, 504):
                response.raise_for_status()
            response.raise_for_status()
            return response.json()
        except requests.RequestException as exc:
            last = exc
            if attempt == 3:
                break
            time.sleep(2 ** attempt)
    raise last



def _publication_date(rec):
    """Return a precise first-publication date; never invent January 1 from a year."""
    value = rec.get("firstPublicationDate")
    if not isinstance(value, str) or len(value) != 10:
        return None
    try:
        date.fromisoformat(value)
    except ValueError:
        return None

    journal_info = rec.get("journalInfo") or {}
    month = journal_info.get("monthOfPublication")
    try:
        month_number = int(month or 0)
    except (TypeError, ValueError):
        month_number = 0
    year = str(rec.get("pubYear") or "")
    # Europe PMC can normalize a year-only date to YYYY-01-01. A zero/missing
    # publication month confirms that January 1 is only a precision placeholder.
    if value == f"{year}-01-01" and month_number == 0:
        return None
    return value


def _build_items(records):
    items = []
    for rec in records:
        title, url = clean(rec.get("title")), article_url(rec)
        if not title or not url:
            continue
        journal_info = rec.get("journalInfo") or {}
        journal = clean(
            (journal_info.get("journal") or {}).get("title")
            or rec.get("journalTitle")
        )
        authors = clean(rec.get("authorString"))
        details = [
            f"Authors: {authors}" if authors else None,
            f"Journal: {journal}" if journal else None,
            f"DOI: {rec['doi']}" if rec.get("doi") else None,
            f"PMID: {rec['pmid']}" if rec.get("pmid") else None,
            f"PMCID: {rec['pmcid']}" if rec.get("pmcid") else None,
        ]
        abstract = clean(rec.get("abstractText"))
        summary = " ".join(
            x for x in [abstract, " | ".join(x for x in details if x)] if x
        )
        pub_types = (rec.get("pubTypeList") or {}).get("pubType") or []
        if isinstance(pub_types, str):
            pub_types = [pub_types]
        is_preprint = any("preprint" in str(pub_type).lower() for pub_type in pub_types)
        signal = classify(title + " " + summary)
        tags = ["europe-pmc", "research", "evidence-tier:research", "index-host:europepmc.org"]
        if signal["relevant"]:
            tags += therapy_class_tags(signal["technologies"])
            tags += ["tech:" + name.lower().replace(" ", "-").replace("/", "-") for name in signal["technologies"]]
        items.append({
            "title_en": title, "summary_en": summary[:1500],
            "original_url": url, "source_name": journal or "Europe PMC",
            "source_type": "preprint" if is_preprint else "journal",
            "published_at": _publication_date(rec), "tags": tags,
        })
    return items


def run():
    started = time.monotonic()
    since = (date.today() - timedelta(days=45)).isoformat()
    query = f"({TERMS}) AND FIRST_PDATE:[{since} TO *]"
    all_records, seen = [], set()
    cursor = "*"
    page_count = 0
    failed_pages = []

    for page_number in range(1, 4):
        page_started = time.monotonic()
        provider = f"Europe PMC search page {page_number}"
        try:
            payload = _request_page(query, cursor)
            data = payload.get("resultList", {}).get("result", [])
            for rec in data:
                key = rec.get("pmid") or rec.get("doi") or rec.get("id")
                if key and key not in seen:
                    seen.add(key)
                    all_records.append(rec)
            page_count += 1
            _record_health(
                provider, "success", time.monotonic() - page_started,
                len(data),
            )
            next_cursor = payload.get("nextCursorMark")
            if not data or not next_cursor or next_cursor == cursor or len(data) < 100:
                break
            cursor = next_cursor
        except Exception as exc:
            failed_pages.append((provider, str(exc)))
            _record_health(
                provider, "failed", time.monotonic() - page_started,
                error=str(exc),
            )
            break

    inserted = 0
    save_error = None
    try:
        items = _build_items(all_records)
        inserted = save(items) if items else 0
    except Exception as exc:
        save_error = exc

    errors = [f"{name}: {error}" for name, error in failed_pages]
    if save_error:
        errors.append(f"Europe PMC ingestion save: {save_error}")
    status = "failed" if errors else "success"
    _record_health(
        "Europe PMC merged ingestion", status,
        time.monotonic() - started, len(all_records), inserted,
        "; ".join(errors) if errors else None,
    )
    if errors:
        raise RuntimeError("; ".join(errors))
    print(
        f"europepmc: {inserted} inserted from {len(all_records)} unique "
        f"results across {page_count} pages"
    )
