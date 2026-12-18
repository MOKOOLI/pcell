"""Public research-award discovery through NIH RePORTER and Europe PMC GRIST."""
from datetime import date
import xml.etree.ElementTree as ET
import time
from urllib.parse import quote
import requests
from common import clean, relevant, save, source_host_tag
from provider_health import record_provider_run
from taxonomy import classify, therapy_class_tags

NIH_URL = "https://api.reporter.nih.gov/v2/projects/search"
GRIST_URL = "https://www.ebi.ac.uk/europepmc/GristAPI/rest/get"
HEADERS = {"User-Agent": "PCELL-Global-Intelligence/1.0 (research funding discovery)"}
TERMS = (
    '"cell therapy"', '"gene therapy"', '"CAR-T" OR "TCR-T"',
    '"stem cell" OR "regenerative medicine"',
    '"mesenchymal stromal cell" OR "natural killer cell"',
    'AAV OR "adeno-associated virus" OR "lentiviral vector"',
    'CRISPR OR "genome editing" OR "base editing" OR "prime editing"',
)


def _is_therapy_relevant(text):
    """Use the shared precision taxonomy as a second gate for emerging platforms."""
    return relevant(text) or classify(text)["relevant"]


def _therapy_tags(text):
    signal = classify(text)
    if not signal["relevant"]:
        return []
    return therapy_class_tags(signal["technologies"]) + [
        "tech:" + name.lower().replace(" ", "-").replace("/", "-")
        for name in signal["technologies"]
    ]


def _first(row, *keys):
    for key in keys:
        value = row.get(key) if isinstance(row, dict) else None
        if value not in (None, ""):
            return value
    return None


def _iso(value):
    try:
        return date.fromisoformat(str(value)[:10]).isoformat() if value else None
    except ValueError:
        return None


def _text(value):
    if isinstance(value, (str, int, float)):
        return clean(str(value))
    if isinstance(value, list):
        return "; ".join(filter(None, (_text(x) for x in value)))
    if isinstance(value, dict):
        return clean(str(value.get("name") or value.get("full_name") or value.get("value") or ""))
    return ""


def _nih_record(p):
    title = clean(str(_first(p, "ProjectTitle", "project_title", "title") or ""))
    abstract = clean(str(_first(p, "AbstractText", "abstract_text", "abstract") or ""))
    terms = _text(_first(p, "PrefTerms", "pref_terms", "terms"))
    if not title or not _is_therapy_relevant(" ".join((title, abstract, terms))):
        return None
    appl = _first(p, "ApplId", "appl_id", "application_id")
    project = _first(p, "ProjectNum", "project_num", "core_project_num")
    identifier = str(appl or project or "").strip()
    if not identifier:
        return None
    org = _first(p, "OrgName", "org_name", "Organization", "organization_name")
    if isinstance(org, dict):
        org = _first(org, "OrgName", "org_name", "name")
    org = clean(str(org or ""))
    country = _first(p, "OrgCountry", "org_country")
    fy = _first(p, "FiscalYear", "fiscal_year")
    amount = _first(p, "AwardAmount", "award_amount")
    start = _iso(_first(p, "ProjectStartDate", "project_start_date"))
    end = _iso(_first(p, "ProjectEndDate", "project_end_date"))
    award = _iso(_first(p, "AwardNoticeDate", "award_notice_date"))
    url = _first(p, "ProjectDetailUrl", "project_detail_url", "URL", "url")
    if not url and appl:
        url = "https://reporter.nih.gov/project-details/" + str(appl)
    if not url:
        url = "https://reporter.nih.gov/search/" + quote(title[:160])
    pis = _first(p, "PrincipalInvestigators", "principal_investigators") or []
    names = [_text(_first(x, "FullName", "full_name", "Name", "name"))
             for x in pis if isinstance(x, dict)] if isinstance(pis, list) else []
    details = [
        f"Funded organization: {org}" if org else None,
        f"Country: {country}" if country else None,
        f"Fiscal year: {fy}" if fy else None,
        f"Award amount (reported): {amount}" if amount not in (None, "") else None,
        f"Project period: {start or 'unknown'} to {end or 'unknown'}",
        "Principal investigators: " + ", ".join(x for x in names if x) if any(names) else None,
        f"Project number: {project}" if project else None,
        abstract[:900] if abstract else None,
        "Awarded research project; this is not an open funding call."
    ]
    searchable = " ".join((title, abstract, terms))
    tags = ["funding-radar", "awarded-research-funding", "source:nih-reporter",
            "evidence-tier:primary", source_host_tag(url)] + _therapy_tags(searchable)
    if country:
        tags.append("organization-country:" + clean(str(country))[:80])
    if fy:
        tags.append("fiscal-year:" + str(fy))
    return {"title_en": title[:500], "summary_en": " · ".join(x for x in details if x)[:1500],
            "original_url": url, "source_name": "NIH RePORTER", "source_type": "industry_news",
            "company": org or None, "published_at": award or start,
            "external_id": "NIH-REPORTER:" + identifier, "tags": tags,
            "source_confidence": "primary_registry_record"}


def fetch_nih(session=requests, sleep=time.sleep):
    records = {}
    for i, term in enumerate(TERMS):
        if i:
            sleep(1.05)  # NIH recommends no more than one request per second.
        body = {"criteria": {"advanced_text_search": {"operator": "or", "search_field": "all",
                "search_text": term}, "fiscal_years": [], "include_active_projects": True,
                "use_relevance": True}, "offset": 0, "limit": 100,
                "sort_field": "project_start_date", "sort_order": "desc"}
        response = session.post(NIH_URL, json=body, headers=HEADERS, timeout=35)
        response.raise_for_status()
        for p in response.json().get("results", []):
            item = _nih_record(p)
            if item:
                records[item["external_id"]] = item
    return list(records.values())


def _grist_rows(data):
    if isinstance(data, list):
        return data
    if isinstance(data, dict):
        if _first(data, "Title", "title", "GrantTitle") and _first(data, "Id", "id", "GrantId", "grant_id"):
            return [data]
        for value in data.values():
            if isinstance(value, (dict, list)):
                rows = _grist_rows(value)
                if rows:
                    return rows
    return []


def _grist_record(g, query):
    title = _text(_first(g, "Title", "title", "GrantTitle"))
    abstract = _text(_first(g, "Abstract", "abstract", "Description", "description"))
    if not title or not _is_therapy_relevant(title + " " + abstract):
        return None
    gid = _text(_first(g, "Id", "id", "GrantId", "grant_id"))
    funder = _text(_first(g, "Funder", "funder", "GrantAgency", "grant_agency"))
    institution = _text(_first(g, "Institution", "institution", "Organisation", "organization"))
    start = _iso(_first(g, "StartDate", "startDate", "start_date"))
    end = _iso(_first(g, "EndDate", "endDate", "end_date"))
    amount = _first(g, "Amount", "amount")
    currency = _first(g, "Currency", "currency")
    link = GRIST_URL + "/query=" + quote("gid:" + gid) + "?format=json" if gid else (
        GRIST_URL + "/query=" + quote(query) + "?format=json")
    details = [f"Grant ID: {gid}" if gid else None, f"Funder: {funder}" if funder else None,
        f"Institution: {institution}" if institution else None,
        f"Grant period: {start or 'unknown'} to {end or 'unknown'}",
        f"Reported amount: {amount} {currency or ''}" if amount not in (None, "") else None,
        abstract[:900] if abstract else None,
        "Europe PMC GRIST awarded grant; not an open funding call."]
    return {"title_en": title[:500], "summary_en": " · ".join(x for x in details if x)[:1500],
        "original_url": link, "source_name": "Europe PMC GRIST", "source_type": "industry_news",
        "company": institution or None, "published_at": start,
        "external_id": "EUROPEPMC-GRIST:" + gid if gid else None,
        "tags": ["funding-radar", "awarded-research-funding", "source:europe-pmc-grist",
                 "evidence-tier:primary", source_host_tag(link)] + _therapy_tags(title + " " + abstract),
        "source_confidence": "primary_registry_record"}


def _xml_element_to_value(element):
    """Convert GRIST XML into the nested dict/list shape consumed by _grist_rows."""
    children = list(element)
    if not children:
        return (element.text or "").strip()
    result = {}
    for child in children:
        key = child.tag.rsplit("}", 1)[-1]
        value = _xml_element_to_value(child)
        if key in result:
            if not isinstance(result[key], list):
                result[key] = [result[key]]
            result[key].append(value)
        else:
            result[key] = value
    return result


def _parse_grist_payload(response):
    content_type = response.headers.get("Content-Type", "").lower()
    body = response.content or b""
    response_text = response.text.lstrip()
    if "html" in content_type or response_text.lower().startswith(("<!doctype html", "<html")):
        raise ValueError("Europe PMC GRIST returned an HTML gateway page")
    if "json" in content_type or response_text.startswith(("{", "[")):
        payload = response.json()
        if not isinstance(payload, (dict, list)):
            raise ValueError("Europe PMC GRIST returned an unsupported JSON payload")
        return payload
    if "xml" in content_type or response_text.startswith("<"):
        try:
            root = ET.fromstring(body or response.text)
        except ET.ParseError as exc:
            raise ValueError("Europe PMC GRIST returned malformed XML") from exc
        return {root.tag.rsplit("}", 1)[-1]: _xml_element_to_value(root)}
    raise ValueError(
        "Europe PMC GRIST returned unsupported content "
        f"(HTTP {response.status_code}, Content-Type={content_type or 'unknown'})"
    )


def _grist_get_json(url, params, session=requests, sleep=time.sleep):
    """Retry transient HTTP and non-JSON gateway responses without exposing response bodies."""
    last_error = None
    for attempt in range(3):
        try:
            response = session.get(
                url, params=params, headers=HEADERS, timeout=35
            )
            if response.status_code in (429, 500, 502, 503, 504):
                response.raise_for_status()
            response.raise_for_status()
            return _parse_grist_payload(response)
        except (requests.RequestException, ValueError) as exc:
            last_error = exc
            if attempt == 2:
                break
            sleep(2 ** attempt)
    raise last_error


def fetch_grist(session=requests):
    queries = (
        'kw:"cell therapy"', 'kw:"gene therapy"', 'kw:"CAR-T"',
        'kw:"stem cell" regenerative medicine', 'kw:"mesenchymal stromal cell"',
        'kw:AAV', 'kw:CRISPR "genome editing"',
    )
    records = {}
    successes = 0
    failures = []
    for index, query in enumerate(queries, start=1):
        try:
            payload = _grist_get_json(
                GRIST_URL + "/query=" + quote(query),
                {"resultType": "core", "format": "json", "page": 1},
                session=session,
            )
            successes += 1
            for grant in _grist_rows(payload):
                item = _grist_record(grant, query)
                if item:
                    records[item.get("external_id") or item["original_url"]] = item
        except Exception as exc:
            failures.append(f"query {index}: {type(exc).__name__}: {str(exc)[:240]}")
        time.sleep(0.25)
    if successes == 0:
        raise RuntimeError(
            "All Europe PMC GRIST queries failed: " + "; ".join(failures)
        )
    if failures:
        print(
            f"Europe PMC GRIST partial response: {successes}/{len(queries)} "
            "queries succeeded; " + "; ".join(failures)
        )
    return list(records.values())


def run():
    total = 0
    for name, fetcher in (("NIH RePORTER", fetch_nih), ("Europe PMC GRIST", fetch_grist)):
        started = time.monotonic()
        try:
            records = fetcher()
            inserted = save(records)
            total += inserted
            record_provider_run(name, "success", time.monotonic() - started, len(records), inserted)
            print(f"research_funding/{name}: {inserted} inserted from {len(records)} awards")
        except Exception as exc:
            message = f"{type(exc).__name__}: {str(exc)[:350]}"
            print(f"research_funding/{name} failed: {message}")
            record_provider_run(name, "failed", time.monotonic() - started, 0, 0, message)
    print(f"research funding radar complete: {total} inserted")


if __name__ == "__main__":
    run()
