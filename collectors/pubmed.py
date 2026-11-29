"""PubMed E-utilities collector with bounded retries and robust XML parsing."""
import time
import requests
import xml.etree.ElementTree as ET
from common import save, clean

B = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"
HEADERS = {"User-Agent": "PCELL-Research-Index/1.0 (contact: admin@pcell.app)"}

def get(url, params):
    last = None
    for attempt in range(4):
        try:
            response = requests.get(url, params=params, headers=HEADERS, timeout=45)
            if response.status_code in (429, 500, 502, 503, 504):
                response.raise_for_status()
            response.raise_for_status()
            return response
        except requests.RequestException as exc:
            last = exc
            if attempt == 3:
                break
            time.sleep(2 ** attempt)
    raise last

def text(node):
    return clean("".join(node.itertext())) if node is not None else ""

def run():
    query = '("cell therapy"[Title/Abstract] OR "CAR-T"[Title/Abstract] OR "CAR T"[Title/Abstract] OR "stem cell therapy"[Title/Abstract] OR "mesenchymal stem cell"[Title/Abstract] OR "natural killer cell"[Title/Abstract])'
    payload = get(B + "esearch.fcgi", {
        "db": "pubmed", "retmode": "json", "retmax": 100,
        "sort": "pub date", "reldate": 30, "datetype": "pdat", "term": query,
    }).json()
    ids = payload.get("esearchresult", {}).get("idlist", [])
    if not ids:
        print("pubmed: 0 results in the last 30 days")
        return
    xml = get(B + "efetch.fcgi", {"db": "pubmed", "id": ",".join(ids), "retmode": "xml"}).text
    root = ET.fromstring(xml)
    items = []
    for article in root.findall(".//PubmedArticle"):
        pmid = text(article.find(".//PMID"))
        title = text(article.find(".//ArticleTitle"))
        abstract = " ".join(text(n) for n in article.findall(".//Abstract/AbstractText") if text(n))
        if not pmid or not title:
            continue
        pubdate = article.find(".//PubDate")
        year = text(pubdate.find("Year")) if pubdate is not None else ""
        medline = text(pubdate.find("MedlineDate")) if pubdate is not None else ""
        date_value = f"{year}-01-01" if year.isdigit() else None
        journal = text(article.find(".//Journal/Title")) or "PubMed"
        items.append({
            "title_en": title, "summary_en": abstract[:1500],
            "original_url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/",
            "source_name": journal, "source_type": "journal",
            "published_at": date_value, "tags": ["pubmed", "research"],
        })
    inserted = save(items)
    print(f"pubmed: {inserted} inserted from {len(items)} parsed articles ({len(ids)} IDs)")
