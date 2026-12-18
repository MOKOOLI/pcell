"""Targeted FDA Drugs@FDA API collector for approved cell and gene therapies.

Uses the official openFDA API without requiring an API key for the low-volume
curated query set. Records are regulatory discovery metadata, not clinical
recommendations or evidence of comparative efficacy.
"""
from datetime import datetime
import requests
from common import clean, save

BASE = "https://api.fda.gov/drug/drugsfda.json"
PRODUCT_NAMES = (
    "ABECMA", "ADSTILADRIN", "AMTAGVI", "AUCATZYL", "BEQVEZ",
    "BREYANZI", "CARVYKTI", "CASGEVY", "ELEVIDYS", "ENCELTO",
    "HEMACORD", "HEMGENIX", "ITVISMA", "KYMRIAH", "LANTIDRA",
    "LENMELDY", "LUXTURNA", "LYFGENIA", "MACI", "OMISIRGE",
    "PROVENGE", "RETHYMIC", "ROCTAVIAN", "RYONCIL", "SKYSONA",
    "TECARTUS", "TECELRA", "VYJUVEK", "WASKYRA", "YESCARTA",
    "ZOLGENSMA", "ZYNTEGLO",
)
TIMEOUT = (8, 25)


def _date(value):
    raw = str(value or "").strip()
    if len(raw) == 8 and raw.isdigit():
        try:
            return datetime.strptime(raw, "%Y%m%d").date().isoformat()
        except ValueError:
            return None
    return None


def _records_for_name(session, name):
    # The live Drugs@FDA payload exposes brand_name on products; the
    # harmonized openfda.brand_name field is also supported when populated.
    for field in ("products.brand_name", "openfda.brand_name"):
        response = session.get(
            BASE,
            params={"search": f'{field}:"{name}"', "limit": 10},
            timeout=TIMEOUT,
            headers={"Accept": "application/json", "User-Agent": "PCELL-Regulatory-Intelligence/1.0"},
        )
        if response.status_code == 404:
            # openFDA returns 404/NOT_FOUND when a valid search has no matches.
            try:
                payload = response.json()
            except ValueError:
                response.raise_for_status()
            if payload.get("error", {}).get("code") == "NOT_FOUND":
                continue
        response.raise_for_status()
        payload = response.json()
        records = payload.get("results", []) if isinstance(payload, dict) else []
        if records:
            return records
    return []


def run(session=requests):
    found = {}
    failed = []
    for name in PRODUCT_NAMES:
        try:
            for item in _records_for_name(session, name):
                app = clean(str(item.get("application_number") or ""))
                if app:
                    found[app] = item
        except requests.RequestException as exc:
            failed.append(f"{name}:{type(exc).__name__}")
        except (ValueError, TypeError) as exc:
            failed.append(f"{name}:{type(exc).__name__}")

    items = []
    for app, record in found.items():
        products = record.get("products") or []
        openfda = record.get("openfda") or {}
        names = []
        ingredients = []
        for product in products:
            brand = clean(str(product.get("brand_name") or ""))
            if brand and brand not in names:
                names.append(brand)
            for ingredient in product.get("active_ingredients") or []:
                value = clean(str(ingredient.get("name") or ""))
                if value and value not in ingredients:
                    ingredients.append(value)
        for brand_value in openfda.get("brand_name") or []:
            brand = clean(str(brand_value or ""))
            if brand and brand not in names:
                names.append(brand)
        sponsor_values = openfda.get("manufacturer_name") or []
        sponsor = clean(str(record.get("sponsor_name") or (sponsor_values[0] if sponsor_values else "Not specified")))
        submissions = record.get("submissions") or []
        latest = max(
            (s for s in submissions if s.get("submission_status_date")),
            key=lambda s: str(s.get("submission_status_date")),
            default={},
        )
        date = _date(latest.get("submission_status_date"))
        title = ", ".join(names) if names else f"FDA application {app}"
        detail = [
            f"FDA application number: {app}",
            f"Applicant/sponsor: {sponsor}",
            f"Product names: {', '.join(names)}" if names else None,
            f"Active ingredients: {', '.join(ingredients)}" if ingredients else None,
            f"Latest submission type: {latest.get('submission_type')}" if latest.get("submission_type") else None,
            f"Latest submission status: {latest.get('submission_status')}" if latest.get("submission_status") else None,
            f"Latest submission status date: {date}" if date else None,
            "Source: US FDA Drugs@FDA data via openFDA.",
            "Regulatory record only; verify current authorization and product labeling in the linked FDA source.",
        ]
        items.append({
            "title_en": f"FDA record — {title}"[:500],
            "summary_en": " · ".join(part for part in detail if part)[:1500],
            "original_url": f"https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo={app}",
            "source_name": "US FDA · openFDA Drugs@FDA",
            "source_type": "company",
            "published_at": date,
            "company": sponsor,
            "external_id": f"FDA-APPLICATION:{app}",
            "tags": ["regulatory", "fda", "openfda", "cell-gene-therapy", "approved-product-discovery", "evidence-tier:primary", "index-host:fda.gov"],
            "source_confidence": "primary_registry",
        })

    inserted = save(items, update_existing=True)
    print(
        f"openFDA Drugs@FDA: {len(found)} application records matched; "
        f"{inserted} inserted/refreshed; {len(failed)} product queries failed"
    )
    if failed:
        print("openFDA query errors: " + ", ".join(failed[:12]))
