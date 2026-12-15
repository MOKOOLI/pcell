"""Official openFDA drug enforcement (recall) monitor for cell/gene therapy products.

Recall/enforcement records are regulatory safety signals. They are not a
substitute for current FDA notices, clinical judgment, or causal assessment.
"""
import requests
from common import clean, save, source_host_tag

BASE = "https://api.fda.gov/drug/enforcement.json"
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


def run(session=requests):
    found = {}
    failed = []
    for brand in PRODUCT_NAMES:
        try:
            response = session.get(
                BASE,
                params={"search": f'product_description:"{brand}"', "limit": 20, "sort": "report_date:desc"},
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
                key = clean(str(item.get("recall_number") or item.get("event_id") or ""))
                if key:
                    found[key] = item
        except (requests.RequestException, ValueError, TypeError) as exc:
            failed.append(f"{brand}:{type(exc).__name__}")

    items = []
    for key, row in found.items():
        product = clean(str(row.get("product_description") or ""))
        firm = clean(str(row.get("recalling_firm") or ""))
        reason = clean(str(row.get("reason_for_recall") or ""))
        status = clean(str(row.get("status") or ""))
        classification = clean(str(row.get("classification") or ""))
        date = clean(str(row.get("report_date") or ""))
        detail = [
            f"Recall number: {key}",
            f"Product: {product}" if product else None,
            f"Recalling firm: {firm}" if firm else None,
            f"Reason: {reason}" if reason else None,
            f"Classification: {classification}" if classification else None,
            f"Status: {status}" if status else None,
            f"Report date: {date}" if date else None,
            "Source: US FDA openFDA drug enforcement records. Verify current status and scope in the official FDA record.",
        ]
        url = f"https://api.fda.gov/drug/enforcement.json?search=recall_number:%22{key}%22&limit=1"
        items.append({
            "title_en": f"FDA recall/enforcement — {product or key}"[:500],
            "summary_en": " · ".join(part for part in detail if part)[:1800],
            "original_url": url,
            "source_name": "US FDA · openFDA Drug Enforcement",
            "source_type": "company",
            "published_at": date or None,
            "company": firm or None,
            "external_id": f"FDA-RECALL:{key}",
            "tags": ["regulatory", "safety-signal", "recall", "fda", "openfda", "cell-gene-therapy", "evidence-tier:primary", source_host_tag(url)],
            "source_confidence": "primary_registry",
        })

    inserted = save(items, update_existing=True)
    print(
        f"openFDA drug enforcement: {len(found)} recall records matched; "
        f"{inserted} inserted/refreshed; {len(failed)} product queries failed"
    )
    if failed:
        print("openFDA recall query errors: " + ", ".join(failed[:12]))
    if not found and len(failed) == len(PRODUCT_NAMES):
        raise RuntimeError("All openFDA drug enforcement queries failed")
