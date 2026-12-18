"""EPO Open Patent Services collector.

Requires EPO_OPS_CONSUMER_KEY and EPO_OPS_CONSUMER_SECRET.
Uses the official OAuth2 + OPS REST API; never scrapes Espacenet or PATENTSCOPE.
Without credentials it skips safely.
"""
import os
import re
from datetime import datetime
import time
import xml.etree.ElementTree as ET

import requests

from common import clean, save
from provider_health import record_provider_run
from taxonomy import is_direct_therapeutic_cgt_evidence

TOKEN_URL = "https://ops.epo.org/3.2/auth/accesstoken"
SEARCH_URL = "https://ops.epo.org/3.2/rest-services/published-data/search/biblio"
# OPS CQL title-and-abstract index (ta) broadens recall beyond titles alone.
# Each query is bounded to the first 100 results and deduplicated by publication.
TERMS = (
    'ta="cell therapy"',
    'ta="CAR-T"',
    'ta="T cell receptor"',
    'ta="mesenchymal stem cell"',
    'ta="induced pluripotent stem cell"',
    'ta="natural killer cell"',
    'ta="tumor infiltrating lymphocyte"',
    'ta="dendritic cell vaccine"',
    'ta="extracellular vesicle"',
    'ta="cord blood"',
    'ta="tissue engineered"',
)


def _epo_date(value):
    """Convert an EPO YYYYMMDD value to ISO only when it is a real date."""
    if not value or not re.fullmatch(r"\d{8}", str(value)):
        return None
    try:
        return datetime.strptime(str(value), "%Y%m%d").date().isoformat()
    except ValueError:
        return None


def _local_name(tag):
    return tag.rsplit("}", 1)[-1].split(":")[-1]


def _first_text(node, name):
    for child in node.iter():
        if _local_name(child.tag) == name and child.text and child.text.strip():
            return clean(child.text)
    return None


def _document_ids(reference):
    result = {}
    if reference is None:
        return result
    for node in reference.iter():
        if _local_name(node.tag) != "document-id":
            continue
        values = {}
        for child in node:
            key = _local_name(child.tag)
            if child.text and child.text.strip():
                values[key] = child.text.strip()
        if values:
            result = values
            if values.get("doc-number"):
                break
    return result


def _applicant_name(biblio):
    """Extract the applicant's name only; do not accidentally use an inventor name."""
    applicants = next(
        (node for node in biblio.iter() if _local_name(node.tag) == "applicants"),
        None,
    )
    if applicants is None:
        return None
    for applicant in applicants.iter():
        if _local_name(applicant.tag) != "applicant":
            continue
        applicant_name = next(
            (node for node in applicant.iter() if _local_name(node.tag) == "applicant-name"),
            None,
        )
        if applicant_name is None:
            continue
        for node in applicant_name.iter():
            if _local_name(node.tag) == "name" and node.text and node.text.strip():
                return clean(node.text)
        if applicant_name.text and applicant_name.text.strip():
            return clean(applicant_name.text)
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


def parse_records(xml_text):
    """Parse OPS bibliographic XML into PCELL patent candidates."""
    root = ET.fromstring(xml_text)
    items, seen = [], set()
    for exchange_doc in (n for n in root.iter() if _local_name(n.tag) == "exchange-document"):
        title = _first_text(exchange_doc, "invention-title")
        abstract = _first_text(exchange_doc, "abstract")
        if not is_direct_therapeutic_cgt_evidence(" ".join((title or "", abstract or ""))):
            continue
        biblio = next((n for n in exchange_doc.iter() if _local_name(n.tag) == "bibliographic-data"), exchange_doc)
        app_ref = next((n for n in biblio.iter() if _local_name(n.tag) == "application-reference"), None)
        pub_ref = next((n for n in biblio.iter() if _local_name(n.tag) == "publication-reference"), None)
        app_id, pub_id = _document_ids(app_ref), _document_ids(pub_ref)
        app_number = app_id.get("doc-number")
        pub_number = pub_id.get("doc-number")
        pub_date = pub_id.get("date")
        country = pub_id.get("country") or exchange_doc.attrib.get("country")
        kind = pub_id.get("kind") or exchange_doc.attrib.get("kind")
        # Publication jurisdiction must come from the publication reference or
        # the exchange-document identity, never from the separate application.
        if not title or not pub_number or not country or not kind:
            continue
        unique = (country, pub_number, kind)
        if unique in seen:
            continue
        seen.add(unique)
        applicant = _applicant_name(biblio)
        # OPS exposes the DOCDB simple-family identifier as an exchange-document
        # attribute (not a child element). The documented identifier is 9 digits.
        raw_family_id = exchange_doc.attrib.get("family-id")
        family_id = raw_family_id if raw_family_id and re.fullmatch(r"\d{9}", raw_family_id) else None
        filing_date = None
        if app_ref is not None:
            filing_date = _first_text(app_ref, "date")
        filing_date = _epo_date(filing_date)
        pub_date = _epo_date(pub_date)
        publication_url = (
            "https://worldwide.espacenet.com/publicationDetails/biblio"
            f"?CC={country}&NR={pub_number}&KC={kind}"
        )
        labels = [f"Publication: {country}{pub_number}{kind}"]
        if abstract:
            labels.append("Abstract: " + abstract[:1200])
        if app_number:
            labels.append(f"Application: {app_id.get('country', country)}{app_number}")
        if applicant:
            labels.append(f"Applicant: {applicant}")
        items.append({
            "title_en": title,
            "summary_en": "EPO OPS bibliographic patent record. " + ". ".join(labels) + ".",
            "original_url": publication_url,
            "source_name": "European Patent Office — Open Patent Services",
            "source_type": "patent",
            "published_at": pub_date,
            "patent_number": None,
            "patent_application_number": app_number,
            "application_country": app_id.get("country"),
            "patent_publication_number": pub_number,
            "publication_country": country,
            "patent_publication_date": pub_date,
            "patent_filing_date": filing_date,
            "patent_applicant": applicant,
            "patent_family_id": family_id,
            "patent_family_source": "EPO OPS" if family_id else None,
            "company": applicant,
            "external_id": f"EPO-{country}-{pub_number}-{kind}",
            "tags": ["epo-ops", "patent", "cell-gene-therapy", "evidence-tier:primary", "index-host:ops.epo.org", *_modality_tags(" ".join((title, abstract or "")))],
            "source_confidence": "primary_registry_record",
        })
    return items


def _access_token(session=requests, key=None, secret=None):
    response = session.post(
        TOKEN_URL,
        data={"grant_type": "client_credentials"},
        auth=(key, secret),
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        timeout=30,
    )
    response.raise_for_status()
    token = response.json().get("access_token")
    if not token:
        raise ValueError("EPO OPS token response did not include access_token")
    return token


def _record_health(provider, status, duration_seconds, records_seen=0,
                   records_inserted=0, error=None):
    """Telemetry must never hide the provider's actual collection outcome."""
    try:
        record_provider_run(
            provider, status, duration_seconds, records_seen,
            records_inserted, error,
        )
    except Exception as exc:
        print(f"EPO OPS telemetry warning ({provider}): {type(exc).__name__}: {str(exc)[:200]}")


def _search_response(session, term, token, sleep=time.sleep):
    """Retry only transient OPS throttling/gateway errors; never mask permanent failures."""
    headers = {
        "Authorization": "Bearer " + token,
        "Accept": "application/exchange+xml",
        "X-OPS-Range": "1-100",
    }
    for attempt in range(3):
        response = session.get(SEARCH_URL, params={"q": term}, headers=headers, timeout=45)
        status = getattr(response, "status_code", None)
        if status not in (429, 500, 502, 503, 504):
            response.raise_for_status()
            return response
        if attempt == 2:
            response.raise_for_status()
        retry_after = getattr(response, "headers", {}).get("Retry-After")
        try:
            delay = min(30.0, max(0.0, float(retry_after))) if retry_after else 2 ** (attempt + 1)
        except (TypeError, ValueError):
            delay = 2 ** (attempt + 1)
        sleep(delay)
    raise RuntimeError("EPO OPS search exhausted transient retries")


def run(session=requests):
    key = os.getenv("EPO_OPS_CONSUMER_KEY")
    secret = os.getenv("EPO_OPS_CONSUMER_SECRET")
    if not key or not secret:
        print("EPO OPS: skipped (EPO_OPS_CONSUMER_KEY/SECRET not configured)")
        return 0

    run_started = time.monotonic()
    try:
        token = _access_token(session, key, secret)
        _record_health(
            "EPO OPS OAuth token", "success", time.monotonic() - run_started,
        )
    except Exception as exc:
        _record_health(
            "EPO OPS OAuth token", "failed", time.monotonic() - run_started,
            error=f"{type(exc).__name__}: {str(exc)[:800]}",
        )
        raise

    items_by_id, failures, records_seen = {}, 0, 0
    last_search_at = None
    for index, term in enumerate(TERMS, start=1):
        if last_search_at is not None:
            wait_seconds = 6.2 - (time.monotonic() - last_search_at)
            if wait_seconds > 0:
                time.sleep(wait_seconds)
        query_started = time.monotonic()
        query_seen = 0
        try:
            last_search_at = time.monotonic()
            response = _search_response(session, term, token)
            parsed = parse_records(response.text)
            query_seen = len(parsed)
            records_seen += query_seen
            for item in parsed:
                items_by_id[item["external_id"]] = item
            _record_health(
                f"EPO OPS {term}"[:120], "success",
                time.monotonic() - query_started, records_seen=query_seen,
            )
        except Exception as exc:
            failures += 1
            _record_health(
                f"EPO OPS {term}"[:120], "failed",
                time.monotonic() - query_started, records_seen=query_seen,
                error=f"{type(exc).__name__}: {str(exc)[:800]}",
            )
            print(f"EPO OPS query failed ({term}): {type(exc).__name__}: {str(exc)[:250]}")

    try:
        inserted = save(list(items_by_id.values()))
    except Exception as exc:
        _record_health(
            "EPO OPS merged ingestion", "failed", time.monotonic() - run_started,
            records_seen=records_seen,
            error=f"{type(exc).__name__}: {str(exc)[:800]}",
        )
        raise

    aggregate_status = "failed" if failures else "success"
    _record_health(
        "EPO OPS merged ingestion", aggregate_status,
        time.monotonic() - run_started, records_seen=records_seen,
        records_inserted=inserted,
        error=f"{failures}/{len(TERMS)} EPO OPS queries failed" if failures else None,
    )
    print(f"EPO OPS: {inserted} records inserted from {len(items_by_id)} unique publications; {failures}/{len(TERMS)} queries failed")
    if failures == len(TERMS):
        raise RuntimeError("all EPO OPS patent searches failed")
    if failures:
        raise RuntimeError(f"{failures}/{len(TERMS)} EPO OPS patent searches failed")
    return inserted

if __name__ == "__main__":
    run()
