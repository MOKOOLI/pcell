"""EMA Article 57 public dataset: discover cell/gene-therapy-related medicines."""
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

def run():
    response = requests.get(DATA_URL, headers={"User-Agent": "PCELL-Research-Index/1.0"}, timeout=90)
    if response.status_code in (403, 404, 429):
        print(f"EMA Article 57: skipped; source temporarily unavailable (HTTP {response.status_code}).")
        return
    response.raise_for_status()
    if not response.content.startswith(b"PK"):
        print("EMA Article 57: skipped; response was not an XLSX workbook.")
        return
    workbook = load_workbook(BytesIO(response.content), read_only=True, data_only=True)
    items, scanned = [], 0
    try:
        for sheet in workbook.worksheets:
            iterator = sheet.iter_rows(values_only=True)
            columns = None
            for row_number, row in enumerate(iterator, start=1):
                values = list(row)
                if columns is None:
                    mapped = {key: find_column(values, candidates) for key, candidates in HEADERS.items()}
                    if mapped["product"] is not None and mapped["substance"] is not None:
                        columns = mapped
                    continue
                scanned += 1
                def cell(key):
                    index = columns[key]
                    return clean(str(values[index])) if index is not None and index < len(values) and values[index] is not None else ""
                product, substance = cell("product"), cell("substance")
                route, country, holder = cell("route"), cell("country"), cell("holder")
                if not product:
                    continue
                matched = [term for term in TERMS if term in " ".join((product, substance, route)).lower()]
                if not matched:
                    continue
                fingerprint = sha256("|".join((product, substance, route, country, holder)).encode("utf-8")).hexdigest()[:20]
                summary = (
                    "EMA Article 57 public dataset row. EMA states this dataset contains products with valid "
                    "marketing authorisations in the EEA. Explicit CGT keyword match: " + ", ".join(matched) +
                    f". Active substance: {substance or 'not specified'}. Route: {route or 'not specified'}. "
                    f"Country: {country or 'not specified'}. This is a discovery signal, not independent "
                    "confirmation of cell/gene-therapy classification or indication."
                )
                items.append({
                    "title_en": product, "summary_en": summary,
                    "original_url": DATA_URL + "?pcell_record=" + fingerprint,
                    "source_name": "European Medicines Agency – Article 57",
                    "source_type": "company", "company": holder or None,
                    "tags": ["regulatory", "ema", "article-57", "eea-marketing-authorisation",
                             "cell-gene-therapy-candidate", "evidence-tier:primary", "index-host:ema.europa.eu"],
                })
    finally:
        workbook.close()
    if not items:
        print(f"EMA Article 57: scanned {scanned} rows; no explicit CGT keyword matches. No records written.")
        return
    inserted = save(items)
    print(f"EMA Article 57: scanned {scanned} rows; {len(items)} explicit CGT keyword matches; {inserted} inserted.")
