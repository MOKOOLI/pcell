import feedparser, time
from datetime import datetime
from common import save, clean, relevant

GN = "https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q="
FEEDS = [
  ("bioRxiv", "https://connect.biorxiv.org/biorxiv_xml.php?subject=cell_biology", "journal", None, True),
  ("medRxiv", "https://connect.medrxiv.org/medrxiv_xml.php?subject=all", "journal", None, True),
  ("Nature News", "https://www.nature.com/nature.rss", "journal", None, True),
  ("Google News", GN + '"CAR-T"+OR+"cell therapy"+when:3d', "news", None, False),
  # News coverage is not a verified patent record; keep it out of the patent category.
  ("Google News – Patent monitoring", GN + '"cell therapy"+patent+when:14d', "news", None, False),
  ("CRISPR Therapeutics", GN + '"CRISPR Therapeutics"+when:7d', "company", "CRISPR Therapeutics", False),
  ("Intellia", GN + '"Intellia Therapeutics"+when:7d', "company", "Intellia", False),
  ("Kite / Gilead", GN + '"Kite Pharma"+when:7d', "company", "Kite/Gilead", False),
  ("Bluebird Bio", GN + '"bluebird bio"+when:7d', "company", "bluebird bio", False),
  ("Novartis Cell Therapy", GN + 'Novartis+"CAR-T"+when:7d', "company", "Novartis", False),
  ("Bristol Myers Squibb", GN + '"Bristol Myers"+"cell therapy"+when:7d', "company", "BMS", False),
  ("Adaptimmune", GN + 'Adaptimmune+when:7d', "company", "Adaptimmune", False),
]

def run():
    total = 0
    for name, url, typ, company, filt in FEEDS:
        try:
            d = feedparser.parse(url)
            items = []
            for e in d.entries[:40]:
                title, sm = clean(e.get("title")), clean(e.get("summary"))
                if filt and not relevant(title + " " + sm):
                    continue
                pp = e.get("published_parsed") or e.get("updated_parsed")
                items.append({"title_en": title, "summary_en": sm[:1500], "original_url": e.link,
                    "source_name": name, "source_type": typ, "company": company, "tags": [typ],
                    "published_at": datetime.fromtimestamp(time.mktime(pp)) if pp else None})
            n = save(items); total += n
            print(f"{name}: {n}")
        except Exception as ex:
            print(f"{name} failed: {ex}")
    print("rss total:", total)
