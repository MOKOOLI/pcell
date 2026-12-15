"""FDA official list of licensed cellular and gene therapy products.

The collector parses the FDA CBER HTML table when the public page is available.
FDA edge protection can return an apology page instead of the source; in that
case this source is skipped with an explicit warning, without failing other feeds.
"""
from html.parser import HTMLParser
import re
import requests
from common import clean, save

URL = "https://www.fda.gov/vaccines-blood-biologics/cellular-gene-therapy-products/approved-cellular-and-gene-therapy-products?redirect=1"


class ProductTableParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = []
        self.row = None
        self.cell = None
        self.link = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "tr":
            self.row = []
        elif tag in ("td", "th") and self.row is not None:
            self.cell = {"text": "", "href": None}
        elif tag == "a" and self.cell is not None:
            self.link = attrs.get("href")

    def handle_data(self, data):
        if self.cell is not None:
            self.cell["text"] += " " + data
            if self.link and self.cell["href"] is None:
                self.cell["href"] = self.link

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.cell["text"] = clean(self.cell["text"])
            self.row.append(self.cell)
            self.cell = None
            self.link = None
        elif tag == "tr" and self.row is not None:
            if self.row:
                self.rows.append(self.row)
            self.row = None


def slug(value):
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def run():
    response = requests.get(
        URL, headers={"User-Agent": "Mozilla/5.0 (compatible; PCELL-Research-Index/1.0)"},
        timeout=60,
    )
    # FDA's edge protection sometimes redirects automated requests to this
    # apology endpoint (observed as HTTP 404 in GitHub Actions).
    if "apology_objects" in response.url or "abuse-detection-apology" in response.text.lower():
        print("FDA CBER: skipped; FDA edge protection returned an abuse-detection page.")
        return
    if response.status_code in (403, 404, 429):
        print(f"FDA CBER: skipped; source temporarily unavailable (HTTP {response.status_code}).")
        return
    response.raise_for_status()
    parser = ProductTableParser()
    parser.feed(response.text)
    if not parser.rows:
        print("FDA CBER: skipped; no product table was present in the response.")
        return
    items = []
    for row in parser.rows:
        cells = [cell for cell in row if cell.get("text")]
        if len(cells) < 2:
            continue
        product, manufacturer = cells[0]["text"], cells[1]["text"]
        if not product or product.lower() in {"product & trade name", "product", "trade name"}:
            continue
        product_url = cells[0].get("href")
        if product_url and product_url.startswith("/"):
            product_url = "https://www.fda.gov" + product_url
        if not product_url or not product_url.startswith("http"):
            product_url = URL + "#" + slug(product)
        summary = (
            "FDA CBER licensed cellular or gene therapy product. "
            f"Manufacturer listed by FDA: {manufacturer}. "
            "This is a regulatory listing, not a claim of efficacy beyond the FDA authorization."
        )
        items.append({
            "title_en": product, "summary_en": summary, "original_url": product_url,
            "source_name": "US FDA – CBER", "source_type": "company",
            "company": manufacturer,
            "tags": ["regulatory", "fda", "licensed-product", "cell-gene-therapy", "evidence-tier:primary", "index-host:fda.gov"],
        })
    inserted = save(items)
    print(f"FDA CBER: {inserted} licensed product records inserted from {len(items)} parsed rows")
