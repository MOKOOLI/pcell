import requests, xml.etree.ElementTree as ET
from common import save, clean

B = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"

def run():
    ids = requests.get(B + "esearch.fcgi", timeout=60, params={
        "db": "pubmed", "retmode": "json", "retmax": 40, "sort": "date", "reldate": 7,
        "datetype": "pdat", "term": '("cell therapy"[Title/Abstract] OR "CAR-T"[Title/Abstract] OR "stem cell therapy"[Title/Abstract])'
    }).json()["esearchresult"]["idlist"]
    if not ids:
        return print("pubmed: 0")
    x = requests.get(B + "efetch.fcgi", timeout=60, params={"db": "pubmed", "id": ",".join(ids), "retmode": "xml"}).text
    items = []
    for a in ET.fromstring(x).findall(".//PubmedArticle"):
        pmid = a.findtext(".//PMID")
        title = clean("".join(a.find(".//ArticleTitle").itertext()))
        abst = clean(" ".join("".join(t.itertext()) for t in a.findall(".//AbstractText")))
        y = a.findtext(".//PubDate/Year")
        items.append({"title_en": title, "summary_en": abst[:1500],
            "original_url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/",
            "source_name": a.findtext(".//Journal/Title") or "PubMed",
            "source_type": "journal", "published_at": f"{y}-01-01" if y else None, "tags": ["pubmed"]})
    print("pubmed:", save(items))
