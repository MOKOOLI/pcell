"""FDA openFDA drug-label metadata for selected cell/gene therapy products.

Label sections are copied as source-derived excerpts for discovery. They are
not a substitute for the current FDA-approved label or clinical interpretation.
"""
import requests
from common import clean, save, source_host_tag

BASE = "https://api.fda.gov/drug/label.json"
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


def _first(value):
    if isinstance(value, list):
        return clean(str(value[0])) if value else ""
    return clean(str(value or ""))


def run(session=requests):
    found = {}
    failed = []
    for brand in PRODUCT_NAMES:
        try:
            response = session.get(
                BASE,
                params={"search": f'openfda.brand_name:"{brand}"', "limit": 5},
                headers={"Accept": "application/json", "User-Agent": "PCELL-Regulatory-Intelligence/1.0"},
                timeout=TIMEOUT,
            )
            if response.status_code == 404:
                try:
                    payload = response.json()
                except ValueError:
                    response.raise_for_status()
                if payload.get("error", {}).get("code") == "NOT_FOUND":
                    continue
            response.raise_for_status()
            payload = response.json()
            for item in payload.get("results", []) if isinstance(payload, dict) else []:
                meta = item.get("openfda") or {}
                key = _first(meta.get("spl_set_id")) or _first(meta.get("spl_id"))
                if key:
                    found[key] = (brand, item)
        except (requests.RequestException, ValueError, TypeError) as exc:
            failed.append(f"{brand}:{type(exc).__name__}")

    items = []
    for key, (brand, row) in found.items():
        meta = row.get("openfda") or {}
        label_brand = _first(meta.get("brand_name")) or brand
        generic = _first(meta.get("generic_name"))
        manufacturer = _first(meta.get("manufacturer_name"))
        indications = _first(row.get("indications_and_usage"))
        warnings = _first(row.get("warnings") or row.get("boxed_warning"))
        revised = _first(row.get("effective_time"))
        detail = [
            f"Brand: {label_brand}",
            f"Generic name: {generic}" if generic else None,
            f"Manufacturer: {manufacturer}" if manufacturer else None,
            f"Label effective/revision date (source field): {revised}" if revised else None,
            f"Indications and usage: {indications[:900]}" if indications else None,
            f"Warnings: {warnings[:700]}" if warnings else None,
            "Source: US FDA Structured Product Labeling data via openFDA. Confirm the latest label in the FDA source.",
        ]
        url = f"https://api.fda.gov/drug/label.json?search=openfda.spl_set_id:%22{key}%22&limit=1"
        items.append({
            "title_en": f"FDA label — {label_brand}"[:500],
            "summary_en": " · ".join(part for part in detail if part)[:2200],
            "original_url": url,
            "source_name": "US FDA · openFDA Drug Label",
            "source_type": "company",
            "published_at": None,
            "company": manufacturer or None,
            "external_id": f"FDA-LABEL:{key}",
            "tags": ["regulatory", "product-label", "fda", "openfda", "cell-gene-therapy", "evidence-tier:primary", source_host_tag(url)],
            "source_confidence": "primary_registry",
        })

    inserted = save(items, update_existing=True)
    print(
        f"openFDA Drug Label: {len(found)} label records matched; "
        f"{inserted} inserted/refreshed; {len(failed)} product queries failed"
    )
    if failed:
        print("openFDA label query errors: " + ", ".join(failed[:12]))
    if not found and len(failed) == len(PRODUCT_NAMES):
        raise RuntimeError("All openFDA drug-label queries failed")
