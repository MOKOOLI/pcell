"""Verified US patent application ingestion via USPTO Open Data Portal.

Requires USPTO_ODP_API_KEY. The collector only publishes bibliographic metadata
and a link to the official Patent Center record. It does not infer grant status.
"""
import os
from datetime import datetime, timezone

import requests
from common import clean, save

API = "https://api.uspto.gov/api/v1/patent/applications/search"
TERMS = (
    'applicationMetaData.inventionTitle:"cell therapy"',
    'applicationMetaData.inventionTitle:"CAR-T"',
    'applicationMetaData.inventionTitle:"stem cell therapy"',
    'applicationMetaData.inventionTitle:"mesenchymal stem cell"',
    'applicationMetaData.inventionTitle:"cellular immunotherapy"',
)


def parse_date(value):
    if not value:
        return None
    value = str(value).strip()
    for fmt in ("%Y-%m-%d", "%Y%m%d", "%Y-%m", "%Y"):
        try:
            return datetime.strptime(value, fmt).replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    return None


def run():
    key = os.getenv("USPTO_ODP_API_KEY")
    if not key:
        print("USPTO ODP skipped: USPTO_ODP_API_KEY is not configured")
        return

    inserted = 0
    for query in TERMS:
        try:
            response = requests.post(
                API,
                headers={"X-API-KEY": key, "Accept": "application/json"},
                json={"q": query, "pagination": {"offset": 0, "limit": 100}},
                timeout=60,
            )
            # USPTO may return 404 when a query has no matching records.
            if response.status_code == 404:
                print(f"USPTO: no results for {query}")
                continue
            response.raise_for_status()
            payload = response.json()
            records = payload.get("patentFileWrapperDataBag", [])
            if not records:
                records = payload.get("patentApplications", [])
            items = []
            for record in records:
                meta = record.get("applicationMetaData") or {}
                title = clean(meta.get("inventionTitle") or record.get("inventionTitle"))
                app_no = clean(
                    record.get("applicationNumberText")
                    or meta.get("applicationNumberText")
                    or meta.get("applicationNumber")
                )
                if not title or not app_no:
                    continue
                patent_no = clean(meta.get("patentNumber") or record.get("patentNumber"))
                applicant = clean(
                    meta.get("firstApplicantName")
                    or (meta.get("applicantBag") or [{}])[0].get("applicantNameText")
                )
                status = clean(meta.get("applicationStatusDescriptionText"))
                filing_date = meta.get("filingDate")
                publication_date = meta.get("publicationDate")
                grant_date = meta.get("grantDate")
                date_value = grant_date or publication_date or filing_date
                summary = " | ".join(x for x in [
                    f"US application number: {app_no}",
                    f"Patent number: {patent_no}" if patent_no else None,
                    f"Application status: {status}" if status else None,
                    f"First applicant: {applicant}" if applicant else None,
                    f"Filing date: {filing_date}" if filing_date else None,
                    f"Publication date: {publication_date}" if publication_date else None,
                    f"Grant date: {grant_date}" if grant_date else None,
                    "Source: USPTO Open Data Portal",
                ] if x)
                items.append({
                    "title_en": title,
                    "summary_en": summary[:1500],
                    "original_url": f"https://patentcenter.uspto.gov/applications/{app_no}",
                    "source_name": "USPTO Open Data Portal",
                    "source_type": "patent",
                    "published_at": parse_date(date_value),
                    "patent_number": patent_no or app_no,
                    "company": applicant,
                    "tags": ["patent", "united-states", "cell-therapy"],
                })
            inserted += save(items)
        except Exception as exc:
            print(f"USPTO query failed ({query}): {type(exc).__name__}: {exc}")
    print(f"USPTO ODP: {inserted} patent records inserted")
