"""Verified patent ingestion from USPTO ODP and EPO Open Patent Services.

USPTO requires USPTO_ODP_API_KEY. EPO OPS requires EPO_OPS_KEY and
EPO_OPS_SECRET. Missing credentials disable only that provider.
WIPO PATENTSCOPE is intentionally not scraped: its terms prohibit automated
queries and bulk acquisition. Use authorized WIPO data products/permissions.
"""
import base64
import os
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

import requests
from common import clean, save

USPTO_SEARCH = "https://api.uspto.gov/api/v1/patent/applications/search"
EPO_TOKEN = "https://ops.epo.org/3.2/auth/accesstoken"
EPO_SEARCH = "https://ops.epo.org/3.2/rest-services/published-data/search"


def _date(value):
    if not value:
        return None
    value = str(value).strip()
    for fmt in ("%Y-%m-%d", "%Y%m%d", "%Y-%m", "%Y"):
        try:
            return datetime.strptime(value[:len(datetime.now().strftime(fmt))], fmt).replace(tzinfo=timezone.utc)
        except (ValueError, TypeError):
            pass
    return None


def _walk(obj):
    if isinstance(obj, dict):
        yield obj
        for value in obj.values():
            yield from _walk(value)
    elif isinstance(obj, list):
        for value in obj:
            yield from _walk(value)


def collect_uspto():
    key = os.getenv("USPTO_ODP_API_KEY")
    if not key:
        print("USPTO ODP skipped: USPTO_ODP_API_KEY is not configured")
        return 0

    # The ODP application search endpoint is authenticated; search broadly
    # on title/abstract terms and deduplicate by canonical application URL.
    terms = ['"cell therapy"', '"CAR-T"', '"stem cell therapy"',
             '"mesenchymal stem cell"', '"cellular immunotherapy"']
    inserted = 0
    for term in terms:
        response = requests.get(
            USPTO_SEARCH,
            headers={"X-API-KEY": key, "Accept": "application/json"},
            params={"q": term, "limit": 100},
            timeout=60,
        )
        response.raise_for_status()
        payload = response.json()
        candidates = []
        for node in _walk(payload):
            meta = node.get("applicationMetaData") if isinstance(node, dict) else None
            if isinstance(meta, dict):
                candidates.append(meta)
        items = []
        for meta in candidates:
            title = clean(meta.get("inventionTitle") or meta.get("inventionTitleText"))
            app_no = clean(meta.get("applicationNumberText") or meta.get("applicationNumber"))
            patent_no = clean(meta.get("patentNumber") or meta.get("patentNumberText"))
            if not title or not app_no:
                continue
            date_value = (meta.get("filingDate") or meta.get("applicationFilingDate")
                          or meta.get("publicationDate") or meta.get("patentIssueDate"))
            status = clean(meta.get("applicationStatusDescriptionText"))
            applicant = clean(meta.get("firstApplicantName") or meta.get("applicantName"))
            summary = " | ".join(x for x in [
                f"US application: {app_no}",
                f"Patent number: {patent_no}" if patent_no else None,
                f"Status: {status}" if status else None,
                f"Applicant: {applicant}" if applicant else None,
                "Source: USPTO Open Data Portal",
            ] if x)
            items.append({
                "title_en": title, "summary_en": summary[:1500],
                "original_url": f"https://patentcenter.uspto.gov/applications/{app_no}",
                "source_name": "USPTO Open Data Portal", "source_type": "patent",
                "published_at": _date(date_value), "patent_number": patent_no or app_no,
                "company": applicant, "tags": ["patent", "united-states", "cell-therapy"],
            })
        inserted += save(items)
    print(f"USPTO ODP: {inserted} patent records inserted")
    return inserted


def _epo_token():
    key, secret = os.getenv("EPO_OPS_KEY"), os.getenv("EPO_OPS_SECRET")
    if not key or not secret:
        print("EPO OPS skipped: EPO_OPS_KEY / EPO_OPS_SECRET are not configured")
        return None
    response = requests.post(
        EPO_TOKEN, auth=(key, secret),
        data={"grant_type": "client_credentials"},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        timeout=30,
    )
    response.raise_for_status()
    return response.json()["access_token"]


def _xml_text(node, path):
    found = node.find(path)
    return clean(" ".join(found.itertext())) if found is not None else ""


def collect_epo():
    token = _epo_token()
    if not token:
        return 0
    queries = ['ta all "cell therapy"', 'ta all "CAR-T"', 'ta all "stem cell therapy"']
    inserted = 0
    headers = {"Authorization": f"Bearer {token}", "Accept": "application/xml"}
    ns = {"ex": "http://www.epo.org/exchange"}
    for query in queries:
        response = requests.get(
            EPO_SEARCH, headers=headers,
            params={"q": query, "Range": "1-100"},
            timeout=60,
        )
        response.raise_for_status()
        root = ET.fromstring(response.content)
        items = []
        for doc in root.findall(".//ex:exchange-document", ns):
            country = doc.attrib.get("country", "")
            doc_number = doc.attrib.get("doc-number", "")
            kind = doc.attrib.get("kind", "")
            title = _xml_text(doc, ".//ex:invention-title")
            if not title or not doc_number:
                continue
            publication = f"{country}{doc_number}{kind}"
            date_node = doc.find(".//ex:publication-reference/ex:document-id/ex:date", ns)
            date_value = date_node.text if date_node is not None else None
            applicants = [
                clean(" ".join(x.itertext()))
                for x in doc.findall(".//ex:parties/ex:applicants/ex:applicant/ex:applicant-name/ex:name", ns)
            ]
            abstract = _xml_text(doc, ".//ex:abstract")
            summary = " | ".join(x for x in [
                abstract[:1000] if abstract else None,
                f"Publication: {publication}",
                f"Applicants: {', '.join(applicants[:5])}" if applicants else None,
                "Source: European Patent Office Open Patent Services",
            ] if x)
            items.append({
                "title_en": title, "summary_en": summary[:1500],
                "original_url": (
                    "https://worldwide.espacenet.com/publicationDetails/biblio"
                    f"?CC={country}&NR={doc_number}&KC={kind}"
                ),
                "source_name": "European Patent Office (OPS)", "source_type": "patent",
                "published_at": _date(date_value), "patent_number": publication,
                "company": ", ".join(applicants[:3]) or None,
                "tags": ["patent", "europe", "cell-therapy"],
            })
        inserted += save(items)
    print(f"EPO OPS: {inserted} patent records inserted")
    return inserted


def run():
    for name, collector in (("USPTO", collect_uspto), ("EPO", collect_epo)):
        try:
            collector()
        except Exception as exc:
            print(f"{name} patent collector failed: {type(exc).__name__}: {exc}")
