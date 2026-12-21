"""Cited funding, investor and capital-event discovery for PCELL.

FundingData is an aggregation API, not a regulator or the original publisher.
Every stored item links to the API row's cited source; rows without a source URL
are skipped. The API key is optional at runtime and must be stored as a secret.
"""
from datetime import date, datetime, timedelta, timezone
import os
import time

import requests

from common import clean, save, source_evidence_tier, source_host_tag
from provider_health import record_provider_run
from taxonomy import classify, therapy_class_tags

API_ROOT = "https://fundingdata.com/v1"
USER_AGENT = "PCELL-Global-Intelligence/1.2 (cited funding discovery)"
SEARCH_TERMS = (
    "cell therapy", "gene therapy", "CAR-T", "stem cell",
    "biotechnology", "biotech", "regenerative medicine", "advanced therapy", "ATMP",
    "AAV", "CRISPR", "genome editing", "base editing", "prime editing",
    "lentiviral vector", "adeno-associated virus",
    "CAR-NK", "TCR-T", "NK cell therapy", "tumor-infiltrating lymphocyte",
    "mesenchymal stromal cell", "induced pluripotent stem cell therapy",
    "allogeneic cell therapy", "in vivo CAR-T", "engineered T cell",
    "hematopoietic stem cell therapy",
)
CAPITAL_EVENT_TYPES = ("acquisition", "fund_close", "fund_filing", "grant", "ipo")
CAPITAL_EVENT_TAGS = {
    "acquisition": ("merger_acquisition", "acquisition"),
    "fund_close": ("financing", "fund_close"),
    "fund_filing": ("financing", "fund_filing"),
    "grant": ("grant-award", "grant"),
    "ipo": ("financing", "ipo"),
}
# 26 modality-specific round searches + 5 event searches, capped at 5 rows each = 155 rows/run.
# Four to five weekly runs consume at most 620–775 rows/month, below the 1,000-record Free-plan cap.
# The 31 requests remain below the 100-request daily limit; no extra manual run is enabled.
MAX_RECORDS_PER_ENDPOINT = 5

# Company-level modality context is kept separate from investor names. This
# curated exception is supported by the company's launch announcement and
# independent CGT trade coverage; it must not imply CRISPR editing.
CURATED_COMPANY_CGT_CONTEXT = {
    "seawolf therapeutics": {
        "context": "LNP-based DNA delivery of therapeutic transgenes; gene supplementation; non-viral genetic medicines",
        "evidence_url": "https://www.fiercebiotech.com/biotech/dna-delivery-biotech-seawolf-surfaces-alongside-investors-novartis-lilly-and-partner-sanofi",
    },
}

# The official company announcement identifies participants omitted by the
# aggregator and describes $100M across seed + Series A without a disclosed
# round-by-round split. Keep this evidence separate from aggregator estimates.
CURATED_COMPANY_CAPITAL_CONTEXT = {
    "seawolf therapeutics": {
        "stage": "Seed + Series A (combined; split undisclosed)",
        "amount_note": "The company announcement reports $100M raised across seed and Series A; the amount attributable to each round is not disclosed.",
        "lead_investors": ["Versant Ventures"],
        "investors": [
            "Versant Ventures", "MPM BioImpact", "Novartis Venture Fund",
            "Eli Lilly and Company", "CRISPR Therapeutics AG",
            "Sixty Degree Capital", "Alexandria Venture Investments",
            "Pathway to Cures",
        ],
        "evidence_url": "https://www.businesswire.com/news/home/20261116723769/en/Seawolf-Therapeutics-Debuts-With-100-Million-to-Advance-DNA-Based-Therapeutics/",
    },
}


def _rows(payload):
    if isinstance(payload, list):
        return payload
    if not isinstance(payload, dict):
        return []
    for key in ("rows", "rounds", "events", "items", "results", "data"):
        value = payload.get(key)
        if isinstance(value, list):
            return value
        if isinstance(value, dict):
            nested = _rows(value)
            if nested:
                return nested
    return []


def _citation(row):
    citation = row.get("citation") or row.get("source") or {}
    if isinstance(citation, str):
        return citation, None
    if not isinstance(citation, dict):
        return None, None
    return citation.get("url") or citation.get("source_url"), citation.get("publisher") or citation.get("title")


def _relevant(value):
    """Require a modality-level CGT signal; generic biotech is not sufficient."""
    return bool(classify(value or "").get("relevant"))


def _announcement_timestamp(value):
    """Accept only explicit ISO dates/timestamps and reject implausible future dates.

    FundingData's first-seen timestamp is a discovery timestamp, not an
    announcement date, so callers must not substitute it for a missing date.
    """
    if not value:
        return None
    raw = str(value).strip()
    try:
        parsed = datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    parsed = parsed.astimezone(timezone.utc)
    if parsed > datetime.now(timezone.utc) + timedelta(days=1):
        return None
    return parsed


def _amount(row):
    amount = row.get("amountUSD", row.get("amount_usd"))
    currency = row.get("currency") or "USD"
    native = row.get("amountNative", row.get("amount_native"))
    if amount is not None:
        try:
            return f"USD {float(amount):,.0f}"
        except (TypeError, ValueError):
            return f"USD {amount}"
    if native is not None:
        return f"{native} {currency} (USD amount not disclosed)"
    return "amount not disclosed"


def _round_record(row):
    company = clean(str(row.get("company") or ""))
    url, publisher = _citation(row)
    if not company or not url or not url.startswith(("https://", "http://")):
        return None
    investors = row.get("investors") or []
    lead_investors = row.get("leadInvestors") or row.get("lead_investors") or []
    if isinstance(investors, str):
        investors = [investors]
    if isinstance(lead_investors, str):
        lead_investors = [lead_investors]
    capital_context = CURATED_COMPANY_CAPITAL_CONTEXT.get(company.casefold(), {})
    lead_investors = list(dict.fromkeys(
        lead_investors + list(capital_context.get("lead_investors") or [])
    ))
    investor_names = list(dict.fromkeys(
        clean(str(name)) for name in (
            lead_investors + investors + list(capital_context.get("investors") or [])
        ) if clean(str(name))
    ))
    curated_context = CURATED_COMPANY_CGT_CONTEXT.get(company.casefold(), {})
    context = " ".join([
        company, str(row.get("sector") or ""),
        str(row.get("description") or ""), str(curated_context.get("context") or ""),
    ])
    if not _relevant(context):
        return None
    stage = capital_context.get("stage") or row.get("stage") or row.get("stageRaw") or row.get("stage_raw") or "Funding round"
    announced = _announcement_timestamp(row.get("date"))
    amount = _amount(row)
    title = f"{company} — {stage} financing ({amount})"
    description = clean(str(row.get("description") or ""))
    website = clean(str(row.get("website") or ""))
    geography = row.get("country") or row.get("geo") or row.get("region")
    stage_estimate = row.get("stageEstimate") or row.get("stage_estimate")
    confidence = row.get("confidence")
    source_count = row.get("sourceCount") or row.get("source_count")
    details = [
        f"Announcement date: {announced}" if announced else None,
        f"Stage reported by source: {stage}" if stage else None,
        f"Estimated stage from disclosed amount (not source-stated): {stage_estimate}" if stage_estimate and row.get("stageEstimated", row.get("stage_estimated")) else None,
        f"Amount: {amount}",
        f"Instrument: {row.get('instrument')}" if row.get("instrument") else None,
        f"Sector: {row.get('sector')}" if row.get("sector") else None,
        f"Company location: {geography}" if geography else None,
        f"Company description (cited): {description}" if description else None,
        f"Company website (cited): {website}" if website else None,
        f"PCELL curated modality context: {curated_context['context']}" if curated_context else None,
        f"Curated modality evidence: {curated_context['evidence_url']}" if curated_context else None,
        f"Funding amount scope (curated company announcement): {capital_context['amount_note']}" if capital_context else None,
        f"Curated investor evidence: {capital_context['evidence_url']}" if capital_context else None,
        "Lead investors: " + ", ".join(map(str, lead_investors)) if lead_investors else None,
        "Investors named by the cited source: " + ", ".join(map(str, investors)) if investors else None,
        f"Other recorded corroborating publishers: {max(0, int(source_count) - 1)}" if source_count is not None else None,
        f"Extractor confidence (not independent verification): {confidence}" if confidence is not None else None,
        f"Original publisher: {publisher}" if publisher else None,
        "FundingData is an aggregator; verify deal terms, amounts and investor roles in the cited source.",
    ]
    signal = classify(context)
    tags = [
        "industry-radar", "investment-lead", "event-type:financing",
        "event-class:funding_round", "discovery-source:fundingdata",
        "evidence-tier:" + source_evidence_tier(url, "industry_news", publisher),
        source_host_tag(url),
    ]
    if curated_context:
        tags.append("curated-cgt-company-context")
    if signal["relevant"]:
        tags += therapy_class_tags(signal["technologies"])
        tags += ["tech:" + name.lower().replace(" ", "-").replace("/", "-") for name in signal["technologies"]]
    for key, prefix in (
        (stage, "financing-stage:"),
        (row.get("instrument"), "financing-instrument:"),
        (row.get("sector"), "financing-sector:"),
        (row.get("geo"), "company-geo:"),
        (row.get("companyId") or row.get("company_id"), "fundingdata-company-id:"),
        (row.get("id"), "fundingdata-round-id:"),
    ):
        if key is not None and str(key).strip():
            tags.append(prefix + clean(str(key))[:100])
    tags.extend("investor-mention:" + name[:120] for name in investor_names[:20])
    # Preserve the explicit lead-investor role separately from a generic mention.
    # The investment UI uses this tag to distinguish source-reported lead investors.
    tags.extend("lead-investor:" + name[:120] for name in lead_investors[:20])
    tags.append("company-mention:" + company[:120])
    return {
        "title_en": title[:500],
        "summary_en": " · ".join(item for item in details if item)[:1500],
        "original_url": url,
        "source_name": "FundingData" + (f" · {publisher}" if publisher else ""),
        "source_type": "industry_news",
        "company": company,
        "published_at": announced,
        "tags": tags,
        "source_confidence": "aggregated_record_with_citation",
    }


def _event_record(row, event_type):
    company = clean(str(row.get("company") or row.get("fund") or row.get("name") or ""))
    url, publisher = _citation(row)
    if not url or not url.startswith(("https://", "http://")):
        return None
    context = " ".join(str(row.get(key) or "") for key in (
        "company", "fund", "name", "sector", "description", "summary", "event"
    ))
    if not _relevant(context):
        return None
    title = clean(str(row.get("title") or row.get("name") or ""))
    if not title:
        title = f"{company or 'Biotechnology sector'} — {event_type.replace('_', ' ')}"
    investors = row.get("investors") or []
    if isinstance(investors, str):
        investors = [investors]
    event_key, event_class = CAPITAL_EVENT_TAGS.get(
        event_type, ("financing", event_type)
    )
    signal = classify(context)
    tags = [
        "industry-radar", "investment-lead", "event-type:" + event_key,
        "event-class:" + event_class, "discovery-source:fundingdata",
        "evidence-tier:" + source_evidence_tier(url, "industry_news", publisher),
        source_host_tag(url),
    ]
    if signal["relevant"]:
        tags += therapy_class_tags(signal["technologies"])
        tags += ["tech:" + name.lower().replace(" ", "-").replace("/", "-") for name in signal["technologies"]]
    if event_type == "grant":
        tags.append("funding-award")
    tags.extend(
        "investor-mention:" + clean(str(name))[:120]
        for name in investors[:20] if clean(str(name))
    )
    return {
        "title_en": title[:500],
        "summary_en": (
            f"Capital event type: {event_type}. "
            + (f"Entity: {company}. " if company else "")
            + (f"Original publisher: {publisher}. " if publisher else "")
            + "Aggregated discovery record; verify the filing or announcement at the cited source."
        )[:1500],
        "original_url": url,
        "source_name": "FundingData" + (f" · {publisher}" if publisher else ""),
        "source_type": "industry_news",
        "company": company or None,
        "published_at": _announcement_timestamp(row.get("date") or row.get("filedDate") or row.get("filed_date")),
        "tags": tags,
        "source_confidence": "aggregated_record_with_citation",
    }


def _get(path, params, session=requests):
    key = os.getenv("FUNDINGDATA_API_KEY", "").strip()
    if not key:
        return None
    response = session.get(
        API_ROOT + path, params=params, timeout=25,
        headers={"X-Api-Key": key, "User-Agent": USER_AGENT, "Accept": "application/json"},
    )
    response.raise_for_status()
    return response.json()


def _should_run_today(today=None, manual=False):
    """Allow the explicit, confirmed one-off workflow without changing weekly defaults."""
    current = today or date.today()
    return bool(manual) or current.weekday() == 0


def run():
    # The free API plan is metered by returned records. Normal collection is
    # weekly; only the separately confirmed Production Funding Sync may opt in
    # to one bounded manual run (max 168 API rows, still below the monthly cap).
    manual_run = os.getenv("PCELL_FUNDINGDATA_MANUAL_RUN", "").strip() == "1"
    if not _should_run_today(manual=manual_run):
        print("funding_radar: skipped; bounded weekly sync runs on Mondays (UTC runner)")
        return
    if manual_run:
        print("funding_radar: confirmed one-off manual sync; bounded request/record caps remain active")
    if not os.getenv("FUNDINGDATA_API_KEY", "").strip():
        record_provider_run(
            "FundingData", "failed", 0,
            error="FUNDINGDATA_API_KEY is not configured",
        )
        print("funding_radar: skipped; FUNDINGDATA_API_KEY is not configured")
        return
    date_from = (date.today() - timedelta(days=120)).isoformat()
    inserted = seen = failures = raw_rows = 0
    for term in SEARCH_TERMS:
        started = time.monotonic()
        try:
            payload = _get("/rounds", {
                "q": term, "dateFrom": date_from, "limit": MAX_RECORDS_PER_ENDPOINT,
                "fields": "companyId,date,datePrecision,stage,stageRaw,stageEstimated,stageEstimate,amountUSD,amountNative,currency,valuationUSD,instrument,scope,sector,geo,country,region,investors,leadInvestors,founders,founderOrigins,confidence,provenance,sourceCount,citation,evidence",
                "profiles": "true",
            })
            api_rows = _rows(payload)
            records = [_round_record(row) for row in api_rows]
            records = [row for row in records if row]
            raw_rows += len(api_rows)
            seen += len(records)
            count = save(records)
            inserted += count
            record_provider_run("FundingData", "success", time.monotonic() - started, len(api_rows), count)
            warnings = payload.get("warnings", []) if isinstance(payload, dict) else []
            print(
                f"funding_radar/rounds/{term}: api_rows={len(api_rows)}, "
                f"cited_candidates={len(records)}, inserted={count}"
                + (f", api_warnings={warnings}" if warnings else "")
            )
        except Exception as exc:
            failures += 1
            record_provider_run("FundingData", "failed", time.monotonic() - started, error=f"{type(exc).__name__}: {str(exc)[:900]}")
            print(f"funding_radar/rounds/{term} failed: {type(exc).__name__}: {str(exc)[:250]}")
    for event_type in CAPITAL_EVENT_TYPES:
        started = time.monotonic()
        try:
            payload = _get("/events", {"type": event_type, "limit": MAX_RECORDS_PER_ENDPOINT})
            api_rows = _rows(payload)
            records = [_event_record(row, event_type) for row in api_rows]
            records = [row for row in records if row]
            raw_rows += len(api_rows)
            seen += len(records)
            count = save(records)
            inserted += count
            record_provider_run("FundingData", "success", time.monotonic() - started, len(api_rows), count)
            warnings = payload.get("warnings", []) if isinstance(payload, dict) else []
            print(
                f"funding_radar/events/{event_type}: api_rows={len(api_rows)}, "
                f"cited_candidates={len(records)}, inserted={count}"
                + (f", api_warnings={warnings}" if warnings else "")
            )
        except Exception as exc:
            failures += 1
            record_provider_run("FundingData", "failed", time.monotonic() - started, error=f"{type(exc).__name__}: {str(exc)[:900]}")
            print(f"funding_radar/events/{event_type} failed: {type(exc).__name__}: {str(exc)[:250]}")
    print(
        f"funding radar complete: {inserted} inserted / {seen} cited candidates "
        f"from {raw_rows} API rows (weekly cap {MAX_RECORDS_PER_ENDPOINT * (len(SEARCH_TERMS) + len(CAPITAL_EVENT_TYPES))}); "
        f"failed requests {failures}/{len(SEARCH_TERMS) + len(CAPITAL_EVENT_TYPES)}"
    )
    if failures == len(SEARCH_TERMS) + len(CAPITAL_EVENT_TYPES):
        raise RuntimeError("all FundingData API requests failed")


if __name__ == "__main__":
    run()
