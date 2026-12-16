"""FDA Purple Book product catalogue collector.

Uses the FDA's official monthly CSV downloads. The Purple Book covers licensed
biological products; this collector retains only records that can be identified
as cell/gene therapy products from explicit product text or a curated name list.
"""
import csv
import calendar
from datetime import datetime
from html.parser import HTMLParser
import io
import re
import time
from urllib.parse import urljoin

import requests

from common import clean, save
from provider_health import record_provider_run

DOWNLOADS_URL = "https://purplebooksearch.fda.gov/downloads"
BASE_URL = "https://purplebooksearch.fda.gov/"
HEADERS = {"User-Agent": "PCELL-Global-Intelligence/1.0 (regulatory product discovery)"}
TIMEOUT = 45

# Names are discovery aliases, not an exhaustive regulatory classification.
KNOWN_CGT_PRODUCTS = {
    "abecma", "amt agvi", "amtagvi", "aucel", "breyanzi", "carvykti",
    "casgevy", "elevidys", "hemgenix", "kymeriah", "kymriah", "lyfgenia",
    "luxturna", "omisirge", "roctavian", "ryoncil", "skysona", "tec elra",
    "tecelra", "yescarta", "zolgensma", "beqvez", "libmeldy",
}
CGT_TERMS = (
    "cell therapy", "cellular therapy", "gene therapy", "gene-modified",
    "genetically modified cell", "car-t", "car t", "tcr-t", "til therapy",
    "stem cell therapy", "hematopoietic stem cell", "haematopoietic stem cell",
    "cord blood stem cell", "engineered t cell", "engineered nk cell",
    "ex vivo gene", "in vivo gene",
)


class DownloadLinkParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() != "a":
            return
        href = dict(attrs).get("href", "")
        if re.search(r"purplebook-search-[A-Za-z]+-data-download\.csv$", href, re.I):
            self.links.append(href)


def _latest_csv_url(html, page_url=DOWNLOADS_URL):
    parser = DownloadLinkParser()
    parser.feed(html or "")
    if not parser.links:
        raise ValueError("FDA Purple Book downloads page did not expose a monthly CSV link")
    def archive_key(href):
        match = re.search(r"/(20\d{2})/purplebook-search-([A-Za-z]+)-data-download\.csv$", href, re.I)
        if not match:
            return (0, 0)
        try:
            month = list(calendar.month_name).index(match.group(2).title())
        except ValueError:
            month = 0
        return (int(match.group(1)), month)
    return urljoin(page_url, max(parser.links, key=archive_key))


def _norm_key(value):
    return re.sub(r"[^a-z0-9]+", "", str(value or "").casefold())


def _get(row, *names):
    normalized = {_norm_key(k): v for k, v in row.items()}
    for name in names:
        value = normalized.get(_norm_key(name))
        if value is not None and str(value).strip():
            return clean(str(value))
    return ""


def _is_cgt(row):
    fields = [
        _get(row, "Proprietary Name", "ProprietaryName", "Trade Name"),
        _get(row, "Proper Name", "ProperName", "Nonproprietary Name"),
        _get(row, "Product Name", "Name"),
        _get(row, "Route of Administration", "Route"),
    ]
    text = " ".join(fields).casefold()
    compact = re.sub(r"[^a-z0-9]+", "", text)
    if any(term in text for term in CGT_TERMS):
        return True
    return any(re.sub(r"[^a-z0-9]+", "", brand) in compact for brand in KNOWN_CGT_PRODUCTS)


def _date(value):
    raw = str(value or "").strip()
    if not raw:
        return None
    for fmt in ("%m/%d/%Y", "%Y-%m-%d", "%m/%Y", "%Y"):
        try:
            return datetime.strptime(raw, fmt).date().isoformat()
        except ValueError:
            pass
    return None


def parse_purple_book_csv(csv_text, csv_url):
    reader = csv.DictReader(io.StringIO(csv_text.lstrip("\ufeff")))
    if not reader.fieldnames:
        raise ValueError("FDA Purple Book CSV has no header row")
    items = []
    for row in reader:
        if not _is_cgt(row):
            continue
        brand = _get(row, "Proprietary Name", "ProprietaryName", "Trade Name", "Product Name", "Name")
        proper = _get(row, "Proper Name", "ProperName", "Nonproprietary Name")
        applicant = _get(row, "Applicant", "Applicant Name", "License Holder", "Sponsor")
        bla = _get(row, "BLA Number", "BLANumber", "License Number", "Application Number")
        product_number = _get(row, "Product Number", "ProductNumber")
        approval = _date(_get(row, "Approval Date", "Date of First Licensure", "First Licensure Date"))
        center = _get(row, "Center", "Regulatory Center")
        license_type = _get(row, "License Type", "Submission Type")
        route = _get(row, "Route of Administration", "Route")
        status = _get(row, "Marketing Status", "Status")
        identity = "|".join(x.casefold() for x in (bla, product_number, brand, proper) if x)
        if not identity:
            continue
        title = brand or proper
        if not title:
            continue
        summary_parts = [
            "FDA Purple Book licensed biological-product record identified as a cell/gene therapy discovery candidate.",
            f"Proper name: {proper}" if proper else None,
            f"Applicant/license holder: {applicant}" if applicant else None,
            f"BLA/license number: {bla}" if bla else None,
            f"Product number: {product_number}" if product_number else None,
            f"FDA center: {center}" if center else None,
            f"License type: {license_type}" if license_type else None,
            f"Route: {route}" if route else None,
            f"Marketing status: {status}" if status else None,
            f"First licensure/approval date: {approval}" if approval else None,
            "The FDA Purple Book is the primary source; product-class matching is automated and should be reviewed before clinical or commercial conclusions.",
            f"Monthly source dataset: {csv_url}",
        ]
        anchor = re.sub(r"[^a-z0-9]+", "-", identity).strip("-")[:140]
        items.append({
            "title_en": title[:500],
            "summary_en": " · ".join(x for x in summary_parts if x)[:1800],
            "original_url": BASE_URL + "#" + anchor,
            "source_name": "US FDA — Purple Book",
            "source_type": "company",
            "company": applicant or None,
            "published_at": approval,
            "external_id": "FDA-PURPLE-BOOK:" + identity[:220],
            "source_confidence": "primary_registry_record",
            "tags": [
                "regulatory", "fda", "purple-book", "licensed-biological-product",
                "cell-gene-therapy-candidate", "evidence-tier:primary",
                "product-class:automated-match", "index-host:accessdata.fda.gov",
            ],
        })
    return items


def run(session=requests):
    started = time.monotonic()
    try:
        page = session.get(DOWNLOADS_URL, headers=HEADERS, timeout=TIMEOUT)
        page.raise_for_status()
        csv_url = _latest_csv_url(page.text, page.url)
        response = session.get(csv_url, headers=HEADERS, timeout=TIMEOUT)
        response.raise_for_status()
        records = parse_purple_book_csv(response.text, csv_url)
        inserted = save(records, update_existing=True)
        record_provider_run("FDA Purple Book", "success", time.monotonic() - started, len(records), inserted)
        print(f"fda_purple_book: {inserted} inserted from {len(records)} matched product records; source={csv_url}")
    except Exception as exc:
        message = f"{type(exc).__name__}: {str(exc)[:500]}"
        record_provider_run("FDA Purple Book", "failed", time.monotonic() - started, 0, 0, message)
        raise


if __name__ == "__main__":
    run()
