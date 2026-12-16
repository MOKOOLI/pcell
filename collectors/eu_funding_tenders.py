"""Bounded discovery of CGT-relevant calls from the European Commission portal.

Uses the Commission's public Funding & Tenders Search API. Imported calls are
stored as pending_review opportunities; this collector never auto-publishes.
"""
from datetime import datetime, timezone
import json
import re
import time
from urllib.parse import urlparse

import requests

from common import conn
from provider_health import record_provider_run
from taxonomy import classify

API_URL = "https://api.tech.ec.europa.eu/search-api/prod/rest/search"
API_KEY = "SEDIA"  # Public portal key documented by the European Commission.
USER_AGENT = "PCELL-Global-Cell-Gene-Therapy-Intelligence/1.0 (EU funding discovery)"
SEARCH_TERMS = (
    "cell therapy",
    "gene therapy",
    "CAR-T",
    "AAV vector",
    "lentiviral vector",
    "CRISPR genome editing",
)
PAGE_SIZE = 30
REQUEST_TIMEOUT = 35
ALLOWED_HOSTS = {"ec.europa.eu", "api.tech.ec.europa.eu", "webgate.ec.europa.eu"}
CGT_EVIDENCE = re.compile(
    r"cell[- ]based therap|cell therap|cellular therap|adoptive cell|"
    r"\bcar[ -]?t\b|\btcr[ -]?t\b|tumou?r infiltrating lymphocyte|"
    r"natural killer cell therap|\bnkt cells?\b|mesenchymal (stem|stromal) cell|"
    r"hematopoietic stem cell transplant|haematopoietic stem cell transplant|\bhsct\b|"
    r"induced pluripotent stem cell[- ]derived therap|regulatory t cell therap|"
    r"dendritic cell vaccin|exosome therap|extracellular vesicle therap|"
    r"gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|"
    r"gene silencing|genome editing|gene editing|crispr|\baav\b|"
    r"adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|"
    r"non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|"
    r"zinc finger nucleases?|\btalens?\b",
    re.I,
)


def _first(value):
    if isinstance(value, list):
        return value[0] if value else None
    return value


def _metadata(result):
    value = result.get("metadata") if isinstance(result, dict) else None
    return value if isinstance(value, dict) else {}


def _field(result, *names):
    meta = _metadata(result)
    for name in names:
        value = _first(meta.get(name))
        if value not in (None, ""):
            return value
        value = _first(result.get(name)) if isinstance(result, dict) else None
        if value not in (None, ""):
            return value
    return None


def _parse_datetime(value):
    if not value:
        return None
    raw = str(value).strip()
    try:
        parsed = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed.astimezone(timezone.utc)
    except ValueError:
        pass
    for fmt in ("%Y-%m-%d", "%d/%m/%Y"):
        try:
            return datetime.strptime(raw[:10], fmt).replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    return None


def _official_url(result, identifier):
    raw = result.get("url") if isinstance(result, dict) else None
    if not raw:
        raw = _field(result, "url", "topicUrl", "projectUrl")
    if isinstance(raw, str) and raw.strip():
        try:
            parsed = urlparse(raw.strip())
            if parsed.scheme == "https" and parsed.hostname in ALLOWED_HOSTS and not parsed.username and not parsed.password:
                return parsed.geturl()
        except ValueError:
            pass
    if identifier:
        safe = re.sub(r"[^A-Za-z0-9._-]", "", str(identifier))
        if safe:
            return "https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/opportunities/topic-details/" + safe
    return None


def _record(result, now=None):
    if not isinstance(result, dict):
        return None
    title = str(_field(result, "title", "topicTitle", "callTitle") or "").strip()
    description = str(_field(result, "description", "summary", "abstract") or "").strip()
    keywords = _field(result, "keywords", "subject", "programme") or []
    if not isinstance(keywords, (list, tuple)):
        keywords = [keywords]
    searchable = " ".join((title, description, " ".join(map(str, keywords))))
    signal = classify(searchable)
    if not signal.get("relevant") or not CGT_EVIDENCE.search(searchable):
        return None
    if len(title) < 8:
        return None

    identifier = _field(result, "callIdentifier", "topicAbbreviation", "identifier", "reference")
    reference = result.get("reference") or identifier
    if not reference:
        return None
    source_url = _official_url(result, identifier)
    if not source_url:
        return None

    deadline = _parse_datetime(_field(result, "deadlineDate", "deadline", "cutOffDate"))
    current = now or datetime.now(timezone.utc)
    if deadline and deadline < current:
        return None
    status = str(_field(result, "status") or "").casefold()
    if status and any(word in status for word in ("closed", "cancelled", "archived", "terminated")):
        return None

    if not description:
        description = (
            "Official European Commission funding call record. Review the original portal "
            "for full scope, eligibility, funding conditions and application instructions."
        )
    summary = description[:5000]
    amount_raw = _field(result, "euContributionAmount", "budget", "totalCost", "maxContribution")
    try:
        amount = float(str(amount_raw).replace(",", "")) if amount_raw not in (None, "") else None
        if amount is not None and (amount < 0 or amount != amount or amount == float("inf")):
            amount = None
    except (TypeError, ValueError, OverflowError):
        amount = None

    organization = _field(result, "caName", "fundingBody", "agencyName", "programmeName")
    modalities = list(signal.get("technologies") or [])
    external_id = str(reference)[:240]
    return {
        "opportunity_type": "grant",
        "title": title[:240],
        "summary": summary,
        "modalities": modalities[:12],
        "organization": str(organization)[:200] if organization else "European Commission",
        "country": "European Union",
        "remote": False,
        "funding_amount": amount,
        "funding_currency": "EUR" if amount is not None else None,
        "deadline": deadline,
        "source_url": source_url,
        "application_url": source_url,
        "source_key": "eu_funding_tenders",
        "external_id": external_id,
        "source_attribution": (
            "Source: European Commission Funding & Tenders Portal public Search API. "
            "Filtered by PCELL for cell- and gene-therapy relevance; verify eligibility and "
            "current call status on the official source."
        ),
    }


def _search(session, term):
    query = {
        "bool": {
            "must": [
                {"terms": {"type": ["1", "2", "8"]}},
                {"terms": {"status": ["31094501", "31094503"]}},
            ]
        }
    }
    files = {
        "query": ("query.json", json.dumps(query), "application/json"),
        "languages": ("languages.json", json.dumps(["en"]), "application/json"),
        "displayLanguage": (None, "en"),
    }
    response = session.post(
        API_URL,
        params={
            "apiKey": API_KEY,
            "text": term,
            "pageSize": str(PAGE_SIZE),
            "pageNumber": "1",
            "sortBy": "es_SortDate",
            "orderBy": "DESC",
        },
        files=files,
        headers={
            "User-Agent": USER_AGENT,
            "Referer": "https://ec.europa.eu/info/funding-tenders/opportunities/portal/",
            "Origin": "https://ec.europa.eu",
            "Accept": "application/json, text/plain, */*",
        },
        timeout=REQUEST_TIMEOUT,
    )
    response.raise_for_status()
    payload = response.json()
    if not isinstance(payload, dict):
        raise RuntimeError("EU Funding & Tenders returned an invalid response")
    results = payload.get("results") or []
    return results if isinstance(results, list) else []


def _upsert(records):
    if not records:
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
        organization=EXCLUDED.organization, country=EXCLUDED.country,
        funding_amount=EXCLUDED.funding_amount, funding_currency=EXCLUDED.funding_currency,
        deadline=EXCLUDED.deadline, source_url=EXCLUDED.source_url,
        application_url=EXCLUDED.application_url, source_attribution=EXCLUDED.source_attribution,
        updated_at=now()
    """
    inserted = 0
    with conn() as db, db.cursor() as cur:
        for record in records:
            cur.execute(statement + " RETURNING (xmax = 0)", record)
            outcome = cur.fetchone()
            if outcome and outcome[0]:
                inserted += 1
    return inserted


def run(session=requests, sleep=time.sleep):
    started = time.monotonic()
    discovered = {}
    failures = 0
    errors = []
    for index, term in enumerate(SEARCH_TERMS):
        try:
            for result in _search(session, term):
                record = _record(result)
                if record:
                    discovered[record["external_id"]] = record
        except Exception as exc:
            failures += 1
            errors.append(f"{term}: {type(exc).__name__}: {str(exc)[:180]}")
        if index < len(SEARCH_TERMS) - 1:
            sleep(1.0)

    try:
        if failures == len(SEARCH_TERMS):
            raise RuntimeError("All EU Funding & Tenders API searches failed; " + "; ".join(errors[:3]))
        records = list(discovered.values())[:150]
        inserted = _upsert(records)
        record_provider_run(
            "EU Funding & Tenders", "success", time.monotonic() - started,
            records_seen=len(discovered), records_inserted=inserted,
            error="; ".join(errors) if errors else None,
        )
        print(
            f"eu_funding_tenders complete: {len(discovered)} CGT calls, "
            f"{inserted} new records and {len(records)} total upserts, "
            f"{failures}/{len(SEARCH_TERMS)} search failures"
        )
        return {"seen": len(discovered), "inserted": inserted, "upserted": len(records), "failures": failures}
    except Exception as exc:
        record_provider_run(
            "EU Funding & Tenders", "failed", time.monotonic() - started,
            records_seen=len(discovered), records_inserted=0, error=exc,
        )
        raise


if __name__ == "__main__":
    run()
