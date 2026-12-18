"""Grants.gov public opportunity discovery for PCELL Funding Intelligence.

Uses the unauthenticated Applicant REST endpoints:
- POST /v1/api/search2
- POST /v1/api/fetchOpportunity

Only cell/gene-therapy-relevant opportunities are stored. Grants.gov remains the
primary source of record; this collector does not submit applications.
"""
from datetime import datetime
import re
import time

import requests

from common import clean, conn, save, source_evidence_tier, source_host_tag
from provider_health import record_provider_run
from taxonomy import classify, is_cgt_direct_evidence, therapy_class_tags

API_ROOT = "https://api.grants.gov/v1/api"
SEARCH_TERMS = (
    "cell therapy",
    "gene therapy",
    "CAR-T",
    "stem cell therapy",
    "regenerative medicine",
    "hematopoietic stem cell",
    "AAV", "CRISPR", "genome editing", "base editing", "prime editing",
    "lentiviral vector", "adeno-associated virus",
)
USER_AGENT = "PCELL-Global-Cell-Therapy-Intelligence/1.0 (public grant discovery)"
MAX_DETAILS_PER_RUN = 100
PAGE_SIZE = 100
MAX_SEARCH_PAGES = 10


def _search_start_record(completed_runs):
    """Rotate through search result pages instead of re-fetching page zero forever."""
    try:
        run_count = max(0, int(completed_runs or 0))
    except (TypeError, ValueError, OverflowError):
        run_count = 0
    # Earlier runs always queried page zero and did not persist an offset.
    # Start the first post-fix run at page one when historical runs exist.
    page_index = max(0, run_count - 1) % MAX_SEARCH_PAGES
    return page_index * PAGE_SIZE


def _next_search_start_record():
    """Use provider-run history as a lightweight cursor; no schema migration needed."""
    with conn() as db, db.cursor() as cur:
        cur.execute(
            "SELECT COUNT(*) FROM provider_runs WHERE provider = %s",
            ("Grants.gov",),
        )
        row = cur.fetchone()
    return _search_start_record(row[0] if row else 0)


def _post(session, endpoint, payload):
    response = session.post(
        API_ROOT + endpoint,
        json=payload,
        timeout=30,
        headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
    )
    response.raise_for_status()
    body = response.json()
    if not isinstance(body, dict) or body.get("errorcode", 0) not in (0, "0", None):
        message = body.get("msg", "Unknown Grants.gov API error") if isinstance(body, dict) else "Invalid response"
        raise RuntimeError(f"Grants.gov {endpoint}: {message}")
    return body.get("data") or {}


def _search(session, keyword, start_record=0):
    payload = {
        "rows": PAGE_SIZE,
        "keyword": keyword,
        "oppNum": "",
        "eligibilities": "",
        "agencies": "",
        "oppStatuses": "forecasted|posted",
        "aln": "",
        "fundingCategories": "",
        "startRecordNum": max(0, int(start_record or 0)),
    }
    data = _post(session, "/search2", payload)
    hits = data.get("oppHits") or []
    return hits if isinstance(hits, list) else []


def _fetch(session, opportunity_id):
    return _post(session, "/fetchOpportunity", {"opportunityId": int(opportunity_id)})


def _parse_date(value):
    if not value:
        return None
    raw = str(value).strip()
    for fmt in (
        "%Y-%m-%d-%H-%M-%S",
        "%m/%d/%Y",
        "%b %d, %Y %I:%M:%S %p %Z",
        "%b %d, %Y %I:%M %p %Z",
        "%Y-%m-%d",
    ):
        try:
            return datetime.strptime(raw, fmt).date().isoformat()
        except ValueError:
            continue
    return None


def _as_text(value):
    if value is None:
        return ""
    if isinstance(value, (str, int, float)):
        return clean(str(value))
    if isinstance(value, list):
        return "; ".join(filter(None, (_as_text(item) for item in value)))
    if isinstance(value, dict):
        return clean(str(value.get("description") or value.get("name") or value.get("label") or ""))
    return ""


def _relevant(text):
    normalized = (text or "").casefold().replace("car t", "car-t")
    terms = (
        "cell therap", "gene therap", "car-t", "tcr-t", "nk cell",
        "stem cell", "hematopoietic", "haematopoietic", "mesenchymal",
        "induced pluripotent", "ipsc", "regenerative medicine",
        "advanced therapy medicinal", "atmp", "cellular therapy",
        "aav", "crispr", "genome editing", "gene editing", "base editing",
        "prime editing", "lentiviral vector", "adeno-associated virus",
    )
    return any(term in normalized for term in terms)


def _opportunity_record(hit, detail):
    synopsis = detail.get("synopsis") or {}
    if not isinstance(synopsis, dict):
        synopsis = {}
    opportunity_id = str(detail.get("id") or hit.get("id") or "").strip()
    number = clean(str(detail.get("opportunityNumber") or hit.get("number") or ""))
    title = clean(str(detail.get("opportunityTitle") or hit.get("title") or ""))
    agency = clean(str(
        synopsis.get("agencyName")
        or (detail.get("agencyDetails") or {}).get("agencyName")
        or hit.get("agencyName")
        or ""
    ))
    description = clean(str(synopsis.get("synopsisDesc") or ""))
    category = detail.get("opportunityCategory") or {}
    category_text = _as_text(category)
    instruments = _as_text(synopsis.get("fundingInstruments"))
    applicant_types = _as_text(synopsis.get("applicantTypes"))
    funding_categories = _as_text(synopsis.get("fundingActivityCategories"))
    alns = detail.get("alns") or []
    cfda = "; ".join(
        clean(str(item.get("alnNumber") or "")) for item in alns
        if isinstance(item, dict) and item.get("alnNumber")
    )
    searchable = " ".join((title, description, agency, category_text, instruments, funding_categories, cfda))
    if not opportunity_id or not title or not _relevant(searchable):
        return None

    award_floor = synopsis.get("awardFloorFormatted") or synopsis.get("awardFloor")
    award_ceiling = synopsis.get("awardCeilingFormatted") or synopsis.get("awardCeiling")
    cost_sharing = synopsis.get("costSharing")
    open_date = _parse_date(hit.get("openDate") or synopsis.get("postingDateStr"))
    close_date = _parse_date(hit.get("closeDate") or synopsis.get("responseDateDesc"))
    posting_date = _parse_date(synopsis.get("postingDateStr") or synopsis.get("postingDate"))
    status = clean(str(hit.get("oppStatus") or "unknown")).lower()
    doc_type = clean(str(hit.get("docType") or "opportunity"))
    contact_name = clean(str(synopsis.get("agencyContactName") or ""))
    contact_email = clean(str(synopsis.get("agencyContactEmail") or ""))

    detail_url = f"https://www.grants.gov/search-results-detail/{opportunity_id}"
    summary_parts = [
        f"Opportunity number: {number}" if number else None,
        f"Agency: {agency}" if agency else None,
        f"Status: {status}",
        f"Open date: {open_date}" if open_date else None,
        f"Application deadline: {close_date}" if close_date else None,
        f"Award floor: {award_floor}" if award_floor not in (None, "") else None,
        f"Award ceiling: {award_ceiling}" if award_ceiling not in (None, "") else None,
        f"Funding instrument: {instruments}" if instruments else None,
        f"Eligible applicants: {applicant_types}" if applicant_types else None,
        f"Funding category: {funding_categories}" if funding_categories else None,
        f"CFDA/ALN: {cfda}" if cfda else None,
        f"Cost sharing required: {cost_sharing}" if cost_sharing is not None else None,
        f"Agency contact: {contact_name}" if contact_name else None,
        f"Contact email: {contact_email}" if contact_email else None,
        description or None,
        "Source: official Grants.gov Applicant API. Review the original notice for authoritative eligibility, dates and award terms.",
    ]
    signal = classify(searchable)
    tags = [
        "funding-radar", "grant-opportunity", "cell-gene-therapy",
        "source:grants-gov", "opportunity-status:" + status,
        "evidence-tier:primary", "document-type:" + doc_type,
        source_host_tag(detail_url),
    ]
    if signal["relevant"]:
        tags += therapy_class_tags(signal["technologies"])
        tags += ["tech:" + name.lower().replace(" ", "-").replace("/", "-") for name in signal["technologies"]]
    if cfda:
        tags.extend("aln:" + value.strip() for value in cfda.split(";") if value.strip())
    return {
        "title_en": title[:500],
        "summary_en": " · ".join(part for part in summary_parts if part)[:1500],
        "original_url": detail_url,
        "source_name": "Grants.gov",
        "source_type": "industry_news",
        "published_at": posting_date,
        "company": None,
        "external_id": "GRANTSGOV:" + opportunity_id,
        "tags": tags,
        "source_confidence": "primary_registry",
        # Extra fields are ignored by news_items.save and reused by the opportunity bridge.
        "deadline": close_date,
        "funding_amount": _parse_money(award_ceiling),
        "funding_currency": "USD" if _parse_money(award_ceiling) is not None else None,
        "organization": agency or None,
        "modalities": signal["technologies"],
    }



def _parse_money(value):
    if value in (None, ""):
        return None
    raw = re.sub(r"[^0-9.]", "", str(value).replace(",", ""))
    try:
        amount = float(raw)
        return amount if amount >= 0 and amount < float("inf") else None
    except (TypeError, ValueError, OverflowError):
        return None


def _opportunity_payload(record, now=None):
    """Convert only explicit, active CGT grant notices to reviewed opportunity rows."""
    if not isinstance(record, dict):
        return None
    tags = record.get("tags") or []
    if "grant-opportunity" not in tags:
        return None
    status_tags = [tag.split(":", 1)[1] for tag in tags if isinstance(tag, str) and tag.startswith("opportunity-status:")]
    if status_tags and status_tags[0] not in ("posted", "forecasted"):
        return None
    title = str(record.get("title_en") or "").strip()
    summary = str(record.get("summary_en") or "").strip()
    modalities = [name for name in (record.get("modalities") or classify(title + " " + summary).get("technologies", [])) if name != "Organoid"]
    evidence = " ".join((title, summary, " ".join(map(str, modalities))))
    if not is_cgt_direct_evidence(evidence):
        return None
    deadline = record.get("deadline")
    if deadline:
        try:
            from datetime import date, datetime, time, timezone
            parsed_date = date.fromisoformat(str(deadline)[:10])
            if parsed_date < (now or datetime.now(timezone.utc)).date():
                return None
            deadline = datetime.combine(parsed_date, time.max, tzinfo=timezone.utc)
        except (TypeError, ValueError):
            deadline = None
    source_url = str(record.get("original_url") or "").strip()
    external_id = str(record.get("external_id") or "").strip()
    if not source_url.startswith("https://www.grants.gov/") or not external_id:
        return None
    return {
        "opportunity_type": "grant",
        "title": title[:240],
        "summary": summary[:5000] if len(summary) >= 30 else (summary + " Official Grants.gov record; verify the full notice at source.")[:5000],
        "modalities": list(modalities)[:12],
        "organization": str(record.get("organization") or "Grants.gov")[:200],
        "country": None,
        "remote": False,
        "funding_amount": record.get("funding_amount"),
        "funding_currency": record.get("funding_currency"),
        "deadline": deadline,
        "source_url": source_url,
        "application_url": source_url,
        "source_key": "grants_gov",
        "external_id": external_id,
        "source_attribution": "Source: Grants.gov official Applicant API. Filtered by PCELL for cell- and gene-therapy relevance; verify eligibility and current status on the original notice.",
    }


def _upsert_opportunities(records):
    payloads = [payload for payload in (_opportunity_payload(record) for record in records) if payload]
    if not payloads:
        return 0
    statement = """
      INSERT INTO pcell_opportunities (
        opportunity_type,title,summary,modalities,organization,country,remote,
        funding_amount,funding_currency,deadline,source_url,application_url,
        source_key,external_id,source_attribution,status
      ) VALUES (
        %(opportunity_type)s,%(title)s,%(summary)s,%(modalities)s,%(organization)s,%(country)s,%(remote)s,
        %(funding_amount)s,%(funding_currency)s,%(deadline)s,%(source_url)s,%(application_url)s,
        %(source_key)s,%(external_id)s,%(source_attribution)s,'pending_review'
      )
      ON CONFLICT (source_key,external_id)
      WHERE source_key IS NOT NULL AND external_id IS NOT NULL
      DO UPDATE SET
        title=EXCLUDED.title, summary=EXCLUDED.summary, modalities=EXCLUDED.modalities,
        organization=EXCLUDED.organization, funding_amount=EXCLUDED.funding_amount,
        funding_currency=EXCLUDED.funding_currency, deadline=EXCLUDED.deadline,
        source_url=EXCLUDED.source_url, application_url=EXCLUDED.application_url,
        source_attribution=EXCLUDED.source_attribution, updated_at=now()
    """
    inserted = 0
    with conn() as db, db.cursor() as cur:
        for payload in payloads:
            cur.execute(statement + " RETURNING (xmax = 0)", payload)
            outcome = cur.fetchone()
            if outcome and outcome[0]:
                inserted += 1
    return inserted


def run(session=requests):
    started = time.monotonic()
    discovered = {}
    failures = 0
    start_record = _next_search_start_record()
    for term in SEARCH_TERMS:
        try:
            hits = _search(session, term, start_record=start_record)
            for hit in hits:
                if isinstance(hit, dict) and hit.get("id"):
                    discovered[str(hit["id"])] = hit
        except Exception as exc:
            failures += 1
            print(f"grants_gov search '{term}' failed: {type(exc).__name__}: {str(exc)[:220]}")
        time.sleep(0.15)

    selected = list(discovered.items())[:MAX_DETAILS_PER_RUN]
    records = []
    detail_failures = 0
    for opportunity_id, hit in selected:
        try:
            detail = _fetch(session, opportunity_id)
            record = _opportunity_record(hit, detail)
            if record:
                records.append(record)
        except Exception as exc:
            detail_failures += 1
            print(f"grants_gov detail {opportunity_id} failed: {type(exc).__name__}: {str(exc)[:220]}")
        time.sleep(0.15)

    inserted = save(records)
    opportunity_inserted = _upsert_opportunities(records)
    all_searches_failed = failures == len(SEARCH_TERMS)
    all_details_failed = bool(selected) and detail_failures == len(selected) and not records
    failed = all_searches_failed or all_details_failed
    error = (
        f"search failures={failures}/{len(SEARCH_TERMS)}; "
        f"detail failures={detail_failures}/{len(selected)}"
        if failed else None
    )
    record_provider_run(
        "Grants.gov",
        "failed" if failed else "success",
        time.monotonic() - started,
        records_seen=len(discovered),
        records_inserted=opportunity_inserted,
        error=error,
    )
    print(
        f"grants_gov complete: {len(discovered)} unique search hits "
        f"(search startRecordNum={start_record}), "
        f"{len(selected)} details checked, {len(records)} relevant records, "
        f"{inserted} news records inserted, {opportunity_inserted} new CGT opportunities, "
        f"{failures} search failures, {detail_failures} detail failures"
    )
    if failed:
        raise RuntimeError("Grants.gov collection failed: " + (error or "all requests failed"))


if __name__ == "__main__":
    run()
