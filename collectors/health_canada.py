"""Health Canada Drug Product Database collector for selected cell/gene therapies.

Uses the official public DPD JSON API; no API key is required.
The DPD is a general drug-product register, not a complete biologics/ATMP
register. Only matching product records are indexed.
"""
import requests
from common import clean, save, source_host_tag

BASE = "https://health-products.canada.ca/api/drug/drugproduct/"
PRODUCT_NAMES = (
    "ABECMA", "ADSTILADRIN", "AMTAGVI", "AUCATZYL", "BEQVEZ",
    "BREYANZI", "CARVYKTI", "CASGEVY", "ELEVIDYS", "ENCELTO",
    "HEMACORD", "HEMGENIX", "ITVISMA", "KYMRIAH", "LANTIDRA",
    "LENMELDY", "LUXTURNA", "LYFGENIA", "MACI", "OMISIRGE",
    "PROVENGE", "RETHYMIC", "ROCTAVIL", "RYONCIL", "SKYSONA",
    "TECARTUS", "TECELRA", "VYJUVEK", "WASKYRA", "YESCARTA",
    "ZOLGENSMA", "ZYNTEGLO",
)
TIMEOUT = (8, 25)


def run(session=requests):
    records = {}
    failures = []
    consecutive_connection_failures = 0
    for brand in PRODUCT_NAMES:
        try:
            response = session.get(
                BASE,
                params={"lang": "en", "type": "json", "brandname": brand},
                headers={"Accept": "application/json", "User-Agent": "PCELL-Regulatory-Intelligence/1.0"},
                timeout=TIMEOUT,
            )
            response.raise_for_status()
            payload = response.json()
            rows = payload if isinstance(payload, list) else payload.get("data", []) if isinstance(payload, dict) else []
            for row in rows if isinstance(rows, list) else []:
                if not isinstance(row, dict):
                    continue
                drug_code = str(row.get("drug_code") or "").strip()
                if drug_code:
                    records[drug_code] = row
            consecutive_connection_failures = 0
        except (requests.ConnectionError, requests.Timeout) as exc:
            failures.append(f"{brand}:{type(exc).__name__}")
            consecutive_connection_failures += 1
            if consecutive_connection_failures >= 3:
                print("Health Canada DPD endpoint unavailable; stopping after 3 consecutive connection failures")
                break
        except (requests.RequestException, ValueError, TypeError) as exc:
            failures.append(f"{brand}:{type(exc).__name__}")
            consecutive_connection_failures = 0

    items = []
    for drug_code, row in records.items():
        brand = clean(str(row.get("brand_name") or ""))
        din = clean(str(row.get("drug_identification_number") or ""))
        company = clean(str(row.get("company_name") or ""))
        status = clean(str(row.get("status") or row.get("status_name") or ""))
        title = brand or f"Health Canada drug product {drug_code}"
        detail = [
            f"Drug code: {drug_code}",
            f"Drug Identification Number: {din}" if din else None,
            f"Company: {company}" if company else None,
            f"Class: {row.get('class_name')}" if row.get("class_name") else None,
            f"Status: {status}" if status else None,
            f"Last update: {row.get('last_update_date')}" if row.get("last_update_date") else None,
            "Source: Health Canada Drug Product Database. Confirm product-specific authorization and current status in the official record.",
        ]
        url = f"https://health-products.canada.ca/dpd-bdpp/info?lang=eng&code={drug_code}"
        items.append({
            "title_en": f"Health Canada DPD — {title}"[:500],
            "summary_en": " · ".join(part for part in detail if part)[:1500],
            "original_url": url,
            "source_name": "Health Canada — Drug Product Database",
            "source_type": "company",
            "company": company or None,
            "external_id": f"HC-DPD:{drug_code}",
            "tags": ["regulatory", "health-canada", "drug-product-database", "cell-gene-therapy", "evidence-tier:primary", source_host_tag(url)],
            "source_confidence": "primary_registry",
        })

    inserted = save(items, update_existing=True)
    print(
        f"Health Canada DPD: {len(records)} product records matched; "
        f"{inserted} inserted/refreshed; {len(failures)} product queries failed"
    )
    if failures:
        print("Health Canada DPD query errors: " + ", ".join(failures[:12]))
    if not records and consecutive_connection_failures >= 3:
        raise RuntimeError("Health Canada DPD endpoint unavailable after 3 consecutive connection failures")
    if not records and len(failures) == len(PRODUCT_NAMES):
        raise RuntimeError("All Health Canada DPD product queries failed")
