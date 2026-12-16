"""EMA Article 57 public dataset: discover cell/gene-therapy-related medicines.

Each indexed item links to the official workbook. The sheet and row locator are
included as provenance metadata; they are not represented as a dedicated EMA
record URL because the workbook does not expose stable row-level web links.
"""
from hashlib import sha256
from io import BytesIO
import re
import requests
from openpyxl import load_workbook
from common import clean, save

SOURCE_PAGE = "https://www.ema.europa.eu/en/human-regulatory-overview/post-authorisation/data-medicines-iso-idmp-standards-post-authorisation/public-data-article-57-database"
DATA_URL = "https://www.ema.europa.eu/en/documents/other/article-57-product-data_en.xlsx"
TERMS = ("cell therapy", "cellular therapy", "gene therapy", "car-t", "car t",
         "chimeric antigen receptor", "stem cell", "haematopoietic stem",
         "hematopoietic stem", "mesenchymal stem", "t-cell receptor", "tcr-t",
         "tumour infiltrating lymphocyte", "tumor infiltrating lymphocyte",
         "engineered t cell", "engineered cell")
HEADERS = {
    "product": ("product name", "product short name", "name of medicinal product"),
    "substance": ("active substance", "active ingredient", "substance"),
    "route": ("route of administration", "route"),
    "country": ("country of authorisation", "country of authorization", "country"),
    "holder": ("name of the marketing authorisation holder", "marketing authorisation holder",
               "marketing authorization holder", "mah name", "company"),
}

def norm(value):
    return re.sub(r"[^a-z0-9]+", " ", str(value or "").lower()).strip()

def find_column(headers, candidates):
    normalized = [norm(value) for value in headers]
    for candidate in candidates:
        target = norm(candidate)
        for index, value in enumerate(normalized):
            if value == target or target in value:
                return index
    return None

def parse_workbook(content):
    """Parse an EMA workbook into candidate records without network or database side effects."""
    if not content.startswith(b"PK"):
        raise ValueError("Response is not an XLSX workbook")

    workbook = load_workbook(BytesIO(content), read_only=True, data_only=True)
    items, scanned, matched_rows = [], 0, 0
    try:
        for sheet_index, sheet in enumerate(workbook.worksheets, start=1):
            iterator = sheet.iter_rows(values_only=True)
            columns = None
            header_row = None
            for row_number, row in enumerate(iterator, start=1):
                values = list(row)
                if columns is None:
                    if row_number > 30:
                        break
                    mapped = {key: find_column(values, candidates) for key, candidates in HEADERS.items()}
                    if mapped["product"] is not None:
                        columns, header_row = mapped, row_number
                    continue

                scanned += 1
                def cell(key):
                    index = columns.get(key)
                    return clean(str(values[index])) if index is not None and index < len(values) and values[index] is not None else ""

                product, substance = cell("product"), cell("substance")
                route, country, holder = cell("route"), cell("country"), cell("holder")
                if not product:
                    continue

                matched = [term for term in TERMS if term in " ".join((product, substance, route)).lower()]
                if not matched:
                    continue

                matched_rows += 1
                fingerprint_input = "|".join((sheet.title, str(row_number), product, substance, route, country, holder))
                fingerprint = sha256(fingerprint_input.encode("utf-8")).hexdigest()[:20]
                summary = (
                    "EMA Article 57 public dataset row. EMA states this dataset contains products with valid "
                    "marketing authorisations in the EEA. Explicit CGT keyword match: " + ", ".join(matched) +
                    f". Workbook location: sheet {sheet.title!r}, row {row_number} (header row {header_row}). "
                    f"Active substance: {substance or 'not specified'}. Route: {route or 'not specified'}. "
                    f"Country: {country or 'not specified'}. Marketing authorisation holder: "
                    f"{holder or 'not specified'}. This is a discovery signal, not independent confirmation "
                    "of cell/gene-therapy classification or indication."
                )
                items.append({
                    "title_en": product,
                    "summary_en": summary,
                    "original_url": f"{DATA_URL}#pcell-sheet-{sheet_index}-row-{row_number}",
                    "external_id": f"EMA57:{fingerprint}",
                    "source_name": "European Medicines Agency – Article 57",
                    "source_type": "company",
                    "company": holder or None,
                    "tags": ["regulatory", "ema", "article-57", "eea-marketing-authorisation",
                             "cell-gene-therapy-candidate", "evidence-tier:primary", "index-host:ema.europa.eu"],
                })
    finally:
        workbook.close()
    return items, scanned, matched_rows


def run():
    response = requests.get(DATA_URL, headers={"User-Agent": "PCELL-Research-Index/1.0"}, timeout=90)
    if response.status_code in (403, 404, 429):
        print(f"EMA Article 57: skipped; source temporarily unavailable (HTTP {response.status_code}).")
        return
    response.raise_for_status()
    try:
        items, scanned, matched_rows = parse_workbook(response.content)
    except ValueError as exc:
        print(f"EMA Article 57: skipped; {exc}.")
        return

    if not items:
        print(f"EMA Article 57: scanned {scanned} data rows; no explicit CGT keyword matches. No records written.")
        return

    inserted = save(items)
    print(
        f"EMA Article 57: scanned {scanned} data rows; {matched_rows} explicit CGT keyword matches; "
        f"{inserted} inserted/refreshed candidates."
    )
