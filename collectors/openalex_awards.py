"""OpenAlex award/funder intelligence for cell and gene therapy.

This collector indexes grant awards already made, not open calls or active job
vacancies. Every item links to its OpenAlex record and preserves the funder's
own landing page, award identifier, provenance and recipient where available.
OpenAlex is an aggregator; records are retained as cited signals, not verified
investment or funding recommendations.
"""
from datetime import datetime, timezone
import re
import time
from urllib.parse import urlparse

import requests

from common import clean, save, source_evidence_tier, source_host_tag
from provider_health import record_provider_run
from taxonomy import classify, therapy_class_tags

API_ROOT = "https://api.openalex.org"
USER_AGENT = "PCELL-Global-Cell-Gene-Therapy-Intelligence/1.0 (openalex awards collector)"
SEARCH_TERMS = (
    "CAR-T",
    "cell therapy",
    "gene therapy",
    "stem cell therapy",
    "AAV vector",
    "CRISPR gene editing",
    "T cell therapy",
    "mesenchymal stem cell",
)
PAGE_SIZE = 25
MAX_ATTEMPTS = 3
MAX_RETRY_AFTER_SECONDS = 12
AWARD_ID = re.compile(r"^https://openalex\.org/(G\d+)$", re.I)
FUNDING_TYPES = {"fellowship", "scholarship", "research", "project", "grant"}


def _safe_https(value):
    if not isinstance(value, str) or not value.strip():
        return None
    try:
        parsed = urlparse(value.strip())
    except ValueError:
        return None
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        return None
    return value.strip()


def _clean_list(values, limit=5):
    if not isinstance(values, list):
        return []
    output = []
    for value in values:
        if isinstance(value, dict):
            value = value.get("display_name") or value.get("name")
        if isinstance(value, str):
            item = clean(value).strip()
            if item and item not in output:
                output.append(item[:180])
        if len(output) >= limit:
            break
    return output


def _record(row):
    if not isinstance(row, dict):
        return None
    raw_id = str(row.get("id") or "").strip()
    match = AWARD_ID.fullmatch(raw_id)
    if not match:
        return None
    award_id = match.group(1).upper()
    funder = row.get("funder") if isinstance(row.get("funder"), dict) else {}
    funder_name = clean(str(funder.get("display_name") or "")).strip()
    title = clean(str(row.get("display_name") or "")).strip()
    description = clean(str(row.get("description") or "")).strip()
    context = " ".join((title, description, funder_name, str(row.get("funder_scheme") or "")))
    signal = classify(context)
    if not signal.get("relevant"):
        return None
    if not title:
        title = f"CGT-related research award {award_id}"
    funder_id = str(funder.get("id") or "").strip()
    funder_match = re.search(r"/(F\d+)$", funder_id, re.I)
    funder_id = funder_match.group(1).upper() if funder_match else ""
    official_url = _safe_https(row.get("landing_page_url"))
    doi_url = _safe_https(row.get("doi"))
    amount = row.get("amount")
    currency = str(row.get("currency") or "").strip().upper()
    amount_text = None
    if amount is not None:
        try:
            numeric_amount = float(amount)
            if numeric_amount >= 0:
                amount_text = f"{numeric_amount:,.0f} {currency}".strip()
        except (TypeError, ValueError):
            amount_text = None
    period = "–".join(
        value for value in (str(row.get("start_date") or ""), str(row.get("end_date") or "")) if value
    )
    institutions = _clean_list(row.get("institution_awarded"), limit=4)
    recipients = _clean_list(row.get("recipients"), limit=4)
    lead = row.get("lead_investigator")
    lead_name = clean(str(lead.get("display_name") or "")) if isinstance(lead, dict) else ""
    award_number = clean(str(row.get("funder_award_id") or "")).strip()
    funding_type = clean(str(row.get("funding_type") or "")).strip().lower()
    scheme = clean(str(row.get("funder_scheme") or "")).strip()
    provenance = clean(str(row.get("provenance") or "")).strip()
    updated = clean(str(row.get("updated_date") or "")).strip()
    details = [
        f"Funder: {funder_name}" if funder_name else None,
        f"Funder award ID: {award_number}" if award_number else None,
        f"Funding scheme: {scheme}" if scheme else None,
        f"Funding type: {funding_type}" if funding_type else None,
        f"Amount reported by source: {amount_text}" if amount_text else "Amount not reported by source",
        f"Award period: {period}" if period else None,
        "Awarded institutions: " + ", ".join(institutions) if institutions else None,
        "Recipients: " + ", ".join(recipients) if recipients else None,
        f"Lead investigator: {lead_name}" if lead_name else None,
        f"Funded outputs indexed by OpenAlex: {row.get('funded_outputs_count')}" if row.get("funded_outputs_count") is not None else None,
        f"OpenAlex provenance: {provenance}" if provenance else None,
        f"Funder landing page: {official_url}" if official_url else None,
        f"Award DOI: {doi_url}" if doi_url else None,
        f"OpenAlex record last updated: {updated}" if updated else None,
        "This is an awarded-grant record, not an open application call. OpenAlex is an aggregator; confirm award details with the funder.",
    ]
    tags = [
        "funding-award",
        "event-type:grant-award",
        "event-class:research-award",
        "discovery-source:openalex-awards",
        "evidence-tier:" + source_evidence_tier(raw_id, "industry_news", "OpenAlex"),
        source_host_tag(raw_id),
        "award-id:" + award_id,
    ]
    if funder_name:
        tags.append("funder-mention:" + funder_name[:120])
    if funder_id:
        tags.append("funder-id:" + funder_id)
    if award_number:
        tags.append("funder-award-id:" + award_number[:120])
    if funding_type and funding_type in FUNDING_TYPES:
        tags.append("funding-type:" + funding_type)
    if signal.get("relevant"):
        tags += therapy_class_tags(signal.get("technologies", []))
        tags += [
            "tech:" + name.lower().replace(" ", "-").replace("/", "-")
            for name in signal.get("technologies", [])
        ]
    return {
        "title_en": title[:500],
        "summary_en": " · ".join(item for item in details if item)[:1800],
        "original_url": raw_id,
        "source_name": "OpenAlex Awards" + (f" · {funder_name}" if funder_name else ""),
        "source_type": "industry_news",
        "published_at": None,
        "external_id": award_id,
        "tags": list(dict.fromkeys(tags)),
        "source_confidence": "aggregated_award_record_with_provenance",
    }


def _search(session, term, api_key=None):
    params = {
        "search": term,
        "per-page": PAGE_SIZE,
        "sort": "updated_date:desc",
        "select": (
            "id,display_name,description,funder,funder_award_id,funder_scheme,"
            "funding_type,amount,currency,start_date,end_date,landing_page_url,doi,"
            "institution_awarded,recipients,lead_investigator,funded_outputs_count,"
            "provenance,updated_date"
        ),
    }
    if api_key:
        params["api_key"] = api_key
    last_error = None
    for attempt in range(MAX_ATTEMPTS):
        try:
            response = session.get(
                API_ROOT + "/awards",
                params=params,
                timeout=25,
                headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
            )
            if response.status_code in (401, 403):
                raise PermissionError(
                    "OpenAlex rejected the request (401/403); verify OPENALEX_API_KEY and its activation/permissions"
                )
            if response.status_code == 429 or response.status_code >= 500:
                retry_after = response.headers.get("Retry-After", "")
                try:
                    wait = min(MAX_RETRY_AFTER_SECONDS, max(1, int(retry_after)))
                except (TypeError, ValueError):
                    wait = min(MAX_RETRY_AFTER_SECONDS, 2 ** attempt)
                if attempt + 1 < MAX_ATTEMPTS:
                    time.sleep(wait)
                    continue
            response.raise_for_status()
            payload = response.json()
            return payload.get("results", []) if isinstance(payload, dict) else []
        except (requests.RequestException, ValueError) as exc:
            last_error = exc
            if attempt + 1 < MAX_ATTEMPTS:
                time.sleep(min(MAX_RETRY_AFTER_SECONDS, 2 ** attempt))
    if last_error:
        raise last_error
    raise RuntimeError("OpenAlex Awards request failed after bounded retries")


def run():
    api_key = __import__("os").getenv("OPENALEX_API_KEY", "").strip()
    if not api_key:
        record_provider_run(
            "OpenAlex Awards", "skipped", 0, 0, 0,
            error="OPENALEX_API_KEY not configured; OpenAlex API requires a free verified API key",
        )
        print("openalex_awards: skipped; configure a free verified OPENALEX_API_KEY to enable this source")
        return
    session = requests.Session()
    total_seen = total_candidates = total_inserted = failures = 0
    for term in SEARCH_TERMS:
        started = time.monotonic()
        try:
            rows = _search(session, term, api_key=api_key)
            records = [_record(row) for row in rows]
            records = [record for record in records if record]
            inserted = save(records)
            total_seen += len(rows)
            total_candidates += len(records)
            total_inserted += inserted
            record_provider_run(
                "OpenAlex Awards", "success", time.monotonic() - started,
                len(rows), inserted,
            )
            print(
                f"openalex_awards/{term}: seen={len(rows)}, "
                f"CGT_awards={len(records)}, inserted={inserted}"
            )
        except Exception as exc:
            failures += 1
            record_provider_run(
                "OpenAlex Awards", "failed", time.monotonic() - started,
                error=f"{type(exc).__name__}: {str(exc)[:700]}",
            )
            print(f"openalex_awards/{term} failed: {type(exc).__name__}: {str(exc)[:250]}")
    print(
        f"OpenAlex award radar complete: {total_inserted} inserted / "
        f"{total_candidates} CGT candidates from {total_seen} API rows; "
        f"failed searches {failures}/{len(SEARCH_TERMS)}"
    )
    if failures == len(SEARCH_TERMS):
        print("OpenAlex Awards remains unavailable; provider runs are marked failed and other collectors may continue")


if __name__ == "__main__":
    run()
