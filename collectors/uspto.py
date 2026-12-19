"""USPTO Open Data Portal patent application discovery.

Requires USPTO_ODP_API_KEY. Missing credentials skip safely. Patent application
numbers and publication/grant numbers are kept distinct; application numbers
are never fabricated into publication-number URLs.
"""
import os
import re
import time
from datetime import date

import requests

from common import save, clean
from provider_health import record_provider_run

API = "https://api.uspto.gov/api/v1/patent/applications/search"
TERMS = (
    '"cell therapy"',
    '"CAR-T"',
    '"T cell therapy"',
    '"stem cell"',
    '"mesenchymal stem cell"',
    '"induced pluripotent stem cell"',
    '"natural killer cell"',
    '"tissue engineered"',
)


def _first(mapping, *keys):
    for key in keys:
        value = mapping.get(key) if isinstance(mapping, dict) else None
        if value not in (None, ""):
            return value
    return None


def _iso_date(value):
    """Return a valid ISO calendar date, otherwise None."""
    if not value:
        return None
    normalized = str(value).strip()
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", normalized):
        return None
    try:
        return date.fromisoformat(normalized).isoformat()
    except (TypeError, ValueError):
        return None


def _record_url(application_number, publication_number, patent_number):
    """Prefer official application detail; use a publication URL only for a publication ID."""
    if application_number:
        return "https://patentcenter.uspto.gov/applications/" + str(application_number).replace("/", "")
    identifier = patent_number or publication_number
    if identifier:
        return "https://patents.google.com/patent/US" + str(identifier)
    return None


def _modality_tags(title):
    text = (title or "").casefold()
    rules = (
        ("CAR-T", ("car-t", "chimeric antigen receptor")),
        ("TCR-T", ("tcr-t", "t cell receptor")),
        ("NK", ("natural killer", "nk cell")),
        ("MSC", ("mesenchymal stem cell",)),
        ("iPSC", ("induced pluripotent", "ipsc")),
        ("HSC", ("hematopoietic stem cell", "haematopoietic stem cell", "cord blood")),
        ("TIL", ("tumor infiltrating lymphocyte", "tumour infiltrating lymphocyte", "til therapy")),
        ("exosome", ("exosome", "extracellular vesicle")),
        ("cell-manufacturing", ("cell processing", "cell manufacturing", "bioreactor")),
    )
    return ["tech:" + label for label, terms in rules if any(term in text for term in terms)]


def parse_records(payload):
    """Convert USPTO response records into PCELL patent candidates."""
    records = (
        payload.get("patentFileWrapperDataBag")
        or payload.get("results")
        or payload.get("data")
        or []
    )
    items = []
    seen = set()
    for record in records:
        metadata = record.get("applicationMetaData") or record.get("patentApplicationMetaData") or {}
        title = clean(_first(metadata, "inventionTitle") or _first(record, "inventionTitle"))
        application_number = _first(record, "applicationNumberText", "applicationNumber") or _first(
            metadata, "applicationNumberText", "applicationNumber"
        )
        publication_number = _first(
            metadata, "publicationNumber", "publicationNumberText",
            "applicationPublicationNumber", "publicationNumberFormattedText",
        )
        patent_number = _first(metadata, "patentNumber", "patentNumberText")
        filing_date = _iso_date(_first(metadata, "filingDate", "applicationFilingDate"))
        grant_date = _iso_date(_first(metadata, "grantDate"))
        publication_dates = metadata.get("publicationDateBag") or []
        publication_date = _iso_date(_first(metadata, "earliestPublicationDate"))
        if not publication_date and isinstance(publication_dates, list):
            publication_date = next((_iso_date(value) for value in publication_dates if _iso_date(value)), None)
        applicant = _first(metadata, "firstApplicantName", "applicantName", "applicantNameText")
        if not title or not application_number:
            continue

        application_number = str(application_number).strip()
        publication_number = str(publication_number).strip() if publication_number else None
        patent_number = str(patent_number).strip() if patent_number else None
        if application_number in seen:
            continue
        seen.add(application_number)

        url = _record_url(application_number, publication_number, patent_number)
        if not url:
            continue
        identifiers = [f"Application: {application_number}"]
        if publication_number:
            identifiers.append(f"Publication: {publication_number}")
        if patent_number:
            identifiers.append(f"Grant: {patent_number}")
        if applicant:
            identifiers.append(f"Applicant: {clean(str(applicant))}")
        if filing_date:
            identifiers.append(f"Filing date: {filing_date}")
        if grant_date:
            identifiers.append(f"Grant date: {grant_date}")
        if publication_date:
            identifiers.append(f"Publication date: {publication_date}")

        tags = ["uspto", "patent", "cell-gene-therapy", "evidence-tier:primary", "index-host:api.uspto.gov", *_modality_tags(title)]
        items.append({
            "title_en": title,
            "summary_en": "USPTO Open Data Portal application record. " + ". ".join(identifiers) + ".",
            "original_url": url,
            "source_name": "USPTO Open Data Portal",
            "source_type": "patent",
            # Only the USPTO publication date populates published_at.
            "published_at": publication_date,
            "patent_number": patent_number,
            "patent_country": "US" if patent_number else None,
            "patent_application_number": application_number,
            "application_country": "US",
            "patent_publication_number": publication_number,
            "publication_country": "US" if publication_number else None,
            "patent_filing_date": filing_date,
            "patent_grant_date": grant_date,
            "patent_publication_date": publication_date,
            "patent_applicant": clean(str(applicant)) if applicant else None,
            "company": clean(str(applicant)) if applicant else None,
            "external_id": "USPTO-APP-" + application_number,
            "tags": tags,
            "source_confidence": "primary_registry_record",
        })
    return items


def _record_health(provider, status, duration_seconds, records_seen=0,
                   records_inserted=0, error=None):
    """Persist USPTO telemetry without allowing diagnostics to mask collection."""
    try:
        record_provider_run(
            provider, status, duration_seconds, records_seen,
            records_inserted, error,
        )
    except Exception as exc:
        print(f"USPTO telemetry warning ({provider}): {type(exc).__name__}: {str(exc)[:200]}")


def run(session=requests):
    key = os.getenv("USPTO_ODP_API_KEY")
    if not key:
        print("USPTO ODP: skipped (USPTO_ODP_API_KEY not configured)")
        return 0

    started = time.monotonic()
    items_by_application = {}
    failures = 0
    successful_queries = 0
    records_seen = 0
    for term in TERMS:
        query_started = time.monotonic()
        query_records = 0
        try:
            response = session.post(
                API,
                headers={"X-API-KEY": key, "Accept": "application/json"},
                json={
                    "q": f'applicationMetaData.inventionTitle:{term}',
                    "pagination": {"offset": 0, "limit": 50},
                },
                timeout=60,
            )
            response.raise_for_status()
            parsed = parse_records(response.json())
            query_records = len(parsed)
            records_seen += query_records
            successful_queries += 1
            for item in parsed:
                items_by_application[item["patent_application_number"]] = item
            _record_health(
                f"USPTO ODP {term}"[:120], "success",
                time.monotonic() - query_started, records_seen=query_records,
            )
        except Exception as exc:
            failures += 1
            _record_health(
                f"USPTO ODP {term}"[:120], "failed",
                time.monotonic() - query_started, records_seen=query_records,
                error=f"{type(exc).__name__}: USPTO query failed",
            )
            print(f"USPTO query failed ({term}): {type(exc).__name__}: {str(exc)[:250]}")

    try:
        inserted = save(list(items_by_application.values()))
    except Exception as exc:
        _record_health(
            "USPTO ODP merged ingestion", "failed",
            time.monotonic() - started, records_seen=records_seen,
            error=f"{type(exc).__name__}: USPTO record persistence failed",
        )
        raise

    aggregate_status = "success" if successful_queries else "failed"
    _record_health(
        "USPTO ODP merged ingestion", aggregate_status,
        time.monotonic() - started, records_seen=records_seen,
        records_inserted=inserted,
        error=f"{failures}/{len(TERMS)} queries failed" if failures else None,
    )
    print(
        f"USPTO ODP: {inserted} records inserted from "
        f"{len(items_by_application)} unique applications; "
        f"{failures}/{len(TERMS)} queries failed"
    )
    if failures == len(TERMS):
        raise RuntimeError("all USPTO ODP patent searches failed")
    return inserted


if __name__ == "__main__":
    run()
