"""Health Canada Notice of Compliance (NOC) API collector.

Uses the regulator's public JSON endpoints. NOC records are regulatory
history; active/suspended status is preserved as supplied by Health Canada.
"""
import requests
from common import clean, save, source_host_tag

BASE = "https://health-products.canada.ca/api/notice-of-compliance"
PRODUCTS_URL = f"{BASE}/drugproduct/"
NOC_URL = f"{BASE}/noticeofcompliancemain/"
PRODUCT_NAMES = (
    "ABECMA", "BREYANZI", "CARVYKTI", "CASGEVY", "ELEVIDYS",
    "HEMACORD", "HEMGENIX", "KYMRIAH", "LANTIDRA", "LENMELDY",
    "LUXTURNA", "LYFGENIA", "MACI", "OMISIRGE", "PROVENGE",
    "RETHYMIC", "ROCTAVIAN", "RYONCIL", "SKYSONA", "TECARTUS",
    "TECELRA", "VYJUVEK", "YESCARTA", "ZOLGENSMA", "ZYNTEGLO",
)
TIMEOUT = (10, 40)


def _get_json(session, url):
    response = session.get(
        url, params={"lang": "en", "type": "json"},
        headers={"Accept": "application/json", "User-Agent": "PCELL-Regulatory-Intelligence/1.0"},
        timeout=TIMEOUT,
    )
    response.raise_for_status()
    payload = response.json()
    if isinstance(payload, dict):
        for key in ("result", "results", "data"):
            if isinstance(payload.get(key), list):
                return payload[key]
        return [payload]
    return payload if isinstance(payload, list) else []


def run(session=requests):
    products = _get_json(session, PRODUCTS_URL)
    notices = _get_json(session, NOC_URL)
    notice_by_id = {str(row.get("noc_number")): row for row in notices if row.get("noc_number") is not None}
    matched = {}
    names = tuple(name.casefold() for name in PRODUCT_NAMES)
    for product in products:
        brand = clean(str(product.get("noc_br_brandname") or ""))
        if not brand or not any(name in brand.casefold() for name in names):
            continue
        noc_id = str(product.get("noc_number") or "")
        if not noc_id:
            continue
        notice = notice_by_id.get(noc_id, {})
        matched.setdefault(noc_id, {"product": product, "notice": notice, "brands": set()})
        matched[noc_id]["brands"].add(brand)

    items = []
    for noc_id, data in matched.items():
        product, notice = data["product"], data["notice"]
        brand_names = ", ".join(sorted(data["brands"]))
        manufacturer = clean(str(notice.get("noc_manufacturer_name") or ""))
        date = clean(str(notice.get("noc_date") or ""))
        active = clean(str(notice.get("noc_active_status") or ""))
        conditional = clean(str(notice.get("noc_status_with_conditions") or ""))
        submission = clean(str(notice.get("noc_on_submission_type") or ""))
        product_type = clean(str(notice.get("noc_product_type") or ""))
        reason = clean(str(notice.get("noc_reason_submission") or notice.get("noc_reason_supplement") or ""))
        din = clean(str(product.get("noc_br_din") or ""))
        detail = [
            f"NOC number: {noc_id}",
            f"Product: {brand_names}",
            f"Manufacturer: {manufacturer}" if manufacturer else None,
            f"Notice date: {date}" if date else None,
            f"Active status (Health Canada code): {active}" if active else None,
            f"Conditional approval flag: {conditional}" if conditional else None,
            f"Submission type: {submission}" if submission else None,
            f"Product type: {product_type}" if product_type else None,
            f"Submission reason: {reason}" if reason else None,
            f"DIN: {din}" if din else None,
            "Source: Health Canada Notice of Compliance public API.",
        ]
        url = f"{NOC_URL}?lang=en&type=json&id={noc_id}"
        items.append({
            "title_en": f"Health Canada NOC — {brand_names}"[:500],
            "summary_en": " · ".join(part for part in detail if part)[:1800],
            "original_url": url,
            "source_name": "Health Canada · Notice of Compliance",
            "source_type": "company",
            "published_at": date or None,
            "company": manufacturer or None,
            "external_id": f"HC-NOC:{noc_id}",
            "tags": ["regulatory", "health-canada", "notice-of-compliance", "cell-gene-therapy", "evidence-tier:primary", source_host_tag(url)],
            "source_confidence": "primary_registry",
        })

    inserted = save(items, update_existing=True)
    print(
        f"Health Canada NOC: {len(products)} product rows and {len(notices)} notices scanned; "
        f"{len(matched)} matched notices; {inserted} inserted/refreshed"
    )
