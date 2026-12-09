"""Industry and company event discovery for PCELL.

Google News is used only as a discovery aggregator. Each result keeps its
publisher URL/name and provenance tags; it is not treated as an official
company announcement or a verified event. All candidates enter editorial review.
"""
from datetime import datetime
import re
from urllib.parse import quote_plus

import feedparser

from common import clean, save, source_evidence_tier, source_host_tag

GOOGLE_NEWS = "https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q="
WINDOW = "when:14d"

# Topic-based discovery reduces dependence on a small fixed company watchlist.
QUERIES = [
    ("financing", '"cell therapy" OR CAR-T biotech (funding OR financing OR investment OR IPO)'),
    ("partnership", '"cell therapy" OR CAR-T (partnership OR collaboration OR licensing OR "strategic alliance")'),
    ("merger_acquisition", '"cell therapy" biotech (acquisition OR merger OR takeover OR acquired)'),
    ("clinical_milestone", '(CAR-T OR TCR-T OR TIL OR "NK cell") (Phase 1 OR Phase 2 OR Phase 3 OR topline OR readout)'),
    ("regulatory", '("cell therapy" OR CAR-T OR "stem cell therapy") (FDA OR EMA OR PMDA OR approval OR authorization)'),
    ("manufacturing", '("cell therapy" OR CAR-T) (GMP OR CDMO OR manufacturing OR "vein-to-vein" OR automation)'),
    ("patent", '("cell therapy" OR CAR-T OR "NK cell") (patent OR patentability OR "patent granted")'),
    ("conference", '("cell therapy" OR CAR-T OR TCR-T OR "NK cell") (conference OR congress OR abstract OR symposium)'),
    ("commercial_launch", '("cell therapy" OR CAR-T) (launch OR commercialization OR reimbursement OR market access)'),
    ("safety_signal", '("cell therapy" OR CAR-T OR TIL) (safety OR toxicity OR "safety signal" OR hold)'),
    ("treg_therapy", '("Treg cell therapy" OR "regulatory T cell" OR "T-reg") (clinical trial OR Phase OR treatment)'),
    ("gamma_delta_t", '("gamma delta T cell" OR "γδ T cell" OR "gdT") (therapy OR clinical trial OR company)'),
    ("dendritic_cell", '("dendritic cell vaccine" OR "dendritic cell therapy") (clinical trial OR results OR company)'),
    ("cord_blood_hsc", '("cord blood" OR "umbilical cord blood") (HSC OR hematopoietic stem cell OR cell therapy) (clinical OR transplant OR manufacturing)'),
    ("allogeneic_off_the_shelf", '("off-the-shelf" OR allogeneic) (CAR-T OR NK cell OR T cell therapy) (clinical OR manufacturing OR trial)'),
    ("cell_manufacturing_automation", '("cell therapy manufacturing" OR "cell processing") (closed system OR automation OR scale-up OR GMP)'),
    ("cell_derived_vesicles", '("extracellular vesicle" OR exosome) (cell therapy OR regenerative medicine OR clinical trial)'),

]

# Curated names indicate headline mentions only, not sponsorship or ownership.
COMPANY_ALIASES = {
    "CRISPR Therapeutics": ("CRISPR Therapeutics",),
    "Intellia Therapeutics": ("Intellia Therapeutics",),
    "Kite / Gilead": ("Kite Pharma", "Kite/Gilead"),
    "bluebird bio": ("bluebird bio",),
    "Novartis": ("Novartis",),
    "Bristol Myers Squibb": ("Bristol Myers Squibb", "Bristol Myers"),
    "Adaptimmune": ("Adaptimmune",),
    "Iovance Biotherapeutics": ("Iovance Biotherapeutics", "Iovance"),
    "Autolus Therapeutics": ("Autolus Therapeutics", "Autolus"),
    "Legend Biotech": ("Legend Biotech",),
    "Arcellx": ("Arcellx",),
    "Allogene Therapeutics": ("Allogene Therapeutics", "Allogene"),
    "Cellectis": ("Cellectis",),
    "Fate Therapeutics": ("Fate Therapeutics",),
    "Nkarta": ("Nkarta",),
    "Mesoblast": ("Mesoblast",),
    "Sana Biotechnology": ("Sana Biotechnology",),
    "Century Therapeutics": ("Century Therapeutics",),
    "Orca Bio": ("Orca Bio",),
    "Regeneron": ("Regeneron",),
}

def detect_company_mentions(text):
    """Return curated company names explicitly mentioned in the supplied text."""
    value = text or ""
    return [
        canonical for canonical, aliases in COMPANY_ALIASES.items()
        if any(re.search(r"(?<!\\w)" + re.escape(alias) + r"(?!\\w)", value, re.I) for alias in aliases)
    ]

EVENT_RULES = (
    ("merger_acquisition", ("acquisition", "acquired", "merger", "takeover")),
    ("financing", ("funding", "financing", "series a", "series b", "series c", "investment", "ipo")),
    ("partnership", ("partnership", "collaboration", "license agreement", "licensing", "alliance")),
    ("regulatory", ("fda", "ema", "pmda", "approval", "approved", "authorization", "designation", "clinical hold")),
    ("clinical_milestone", ("phase 1", "phase 2", "phase 3", "topline", "readout", "primary endpoint", "first patient")),
    ("manufacturing", ("gmp", "cdmo", "manufacturing", "production facility", "automation", "vein-to-vein")),
    ("patent", ("patent", "patented", "patent granted")),
    ("conference", ("conference", "congress", "abstract", "symposium")),
    ("commercial_launch", ("commercial launch", "launches", "reimbursement", "market access")),
    ("safety_signal", ("safety signal", "toxicity", "clinical hold", "safety concern")),
)


def classify_event(text):
    """Return all keyword-matched event classes; this is triage, not fact-checking."""
    value = (text or "").casefold()
    return [label for label, terms in EVENT_RULES if any(term in value for term in terms)] or ["industry_update"]


def _published(entry):
    parsed = entry.get("published_parsed") or entry.get("updated_parsed")
    if not parsed:
        return None
    try:
        return datetime(*parsed[:6])
    except (TypeError, ValueError):
        return None


def collect_feed(query, event_hint, session=feedparser):
    url = GOOGLE_NEWS + quote_plus(f"({query}) {WINDOW}")
    parsed = session.parse(url)
    records = []
    for entry in parsed.entries[:50]:
        title = clean(entry.get("title"))
        link = entry.get("link")
        if not title or not link:
            continue
        publisher = entry.get("source") or {}
        publisher_name = clean(publisher.get("title")) or "Google News discovery"
        publisher_url = publisher.get("href") or link
        classes = classify_event(title + " " + clean(entry.get("summary")))
        if event_hint not in classes and classes != ["industry_update"]:
            classes = sorted(set(classes + [event_hint]))
        company_mentions = detect_company_mentions(title)
        tags = [
            "industry-radar",
            "event-type:" + event_hint,
            *["company-mention:" + company for company in company_mentions],
            *["event-class:" + item for item in classes],
            "discovery-source:google-news",
            "evidence-tier:" + source_evidence_tier(publisher_url, "industry_news", publisher_name),
            source_host_tag(publisher_url),
        ]
        records.append({
            "title_en": title,
            "summary_en": clean(entry.get("summary"))[:1500],
            "original_url": link,
            "source_name": publisher_name,
            "source_type": "industry_news",
            "company": company_mentions[0] if len(company_mentions) == 1 else None,
            "published_at": _published(entry),
            "tags": tags,
            "source_confidence": "discovery_lead",
        })
    return records


def run():
    total_seen = total_inserted = failures = 0
    for event_hint, query in QUERIES:
        try:
            items = collect_feed(query, event_hint)
            inserted = save(items)
            total_seen += len(items)
            total_inserted += inserted
            print(f"industry_radar/{event_hint}: {inserted} inserted from {len(items)} candidates")
        except Exception as exc:
            failures += 1
            print(f"industry_radar/{event_hint} failed: {type(exc).__name__}: {str(exc)[:250]}")
    print(f"industry radar complete: {total_inserted} inserted / {total_seen} candidates; failed queries {failures}/{len(QUERIES)}")
    if failures == len(QUERIES):
        raise RuntimeError("all industry discovery queries failed")


if __name__ == "__main__":
    run()
