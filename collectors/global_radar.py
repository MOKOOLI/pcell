"""Global Cell Therapy News Radar: source-transparent discovery candidates.

Google News is a discovery aggregator, not the originating regulator or institution.
Publisher attribution is preserved separately and all records remain unverified leads.
"""
from datetime import datetime
from urllib.parse import quote_plus, urlsplit

import feedparser

from common import save, clean, story_candidate_tag, source_evidence_tier, source_host_tag, canonicalize_url
from taxonomy import classify, classify_events, therapy_class_tags

GN = "https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q="
WINDOW = "when:14d"
QUERIES = [
    ("FDA CBER", '"FDA CBER" cell therapy OR gene therapy', "regulatory"),
    ("EMA", '"European Medicines Agency" ATMP OR cell therapy', "regulatory"),
    ("MHRA", 'MHRA cell therapy OR advanced therapy medicinal product', "regulatory"),
    ("PMDA Japan", 'PMDA regenerative medicine OR cell therapy', "regulatory"),
    ("TGA Australia", 'TGA cell therapy OR gene therapy', "regulatory"),
    ("Clinical research centres", '"cell therapy" clinical trial hospital research center', "institution"),
    ("Universities", '"CAR T" OR "TCR T" university research center', "institution"),
    ("Research institutes", '"stem cell therapy" institute research breakthrough', "institution"),
    ("ISCT", '"International Society for Cell & Gene Therapy" OR ISCT cell therapy', "society"),
    ("EBMT", 'EBMT cellular therapy transplant', "society"),
    ("ASGCT", 'ASGCT cell gene therapy', "society"),
    ("CAR-T industry", '"CAR-T" company clinical trial results manufacturing', "industry"),
    ("TCR-T industry", '"TCR-T" OR "TCR engineered" clinical trial company', "industry"),
    ("NK industry", '"NK cell therapy" clinical trial company', "industry"),
    ("MSC industry", '"mesenchymal stromal cell" clinical trial company', "industry"),
    ("iPSC industry", '"iPSC-derived" cell therapy clinical trial company', "industry"),
    ("Gene therapy platforms", '"gene therapy" OR AAV OR CRISPR OR "genome editing" clinical trial', "industry"),
    ("Gene editing industry", 'base editing OR prime editing OR CRISPR clinical development company', "industry"),
    ("Gene therapy investment", '"gene therapy" OR AAV OR CRISPR (funding OR financing OR investment OR acquisition OR partnership)', "investment"),
    ("Cell therapy manufacturing", 'cell therapy GMP manufacturing scale up supply chain', "manufacturing"),
    ("Regulatory decisions", 'cell therapy approval rejection clinical hold safety alert regulator', "regulatory"),
    ("Investment and M&A leads", '("cell therapy" OR CAR-T OR "stem cell") (funding OR financing OR investment OR acquisition OR merger OR partnership)', "investment"),
]


def collect_feed(source, query, domain, session=feedparser):
    """Fetch one Google News discovery query and preserve actual publisher provenance."""
    url = GN + quote_plus(f"({query}) {WINDOW}")
    feed = session.parse(url)
    batch = []
    for entry in feed.entries[:35]:
        title = clean(entry.get("title"))
        summary = clean(entry.get("summary"))
        link = entry.get("link")
        if not title or not link:
            continue
        signal = classify(title + " " + summary)
        if not signal["relevant"]:
            continue
        published = entry.get("published_parsed") or entry.get("updated_parsed")
        try:
            published_at = datetime(*published[:6]) if published else None
        except (TypeError, ValueError):
            published_at = None
        event = classify_events(title + " " + summary)
        publisher = entry.get("source") or {}
        publisher_name = clean(publisher.get("title")) or f"Google News discovery ({source} query)"
        publisher_href = publisher.get("href")
        publisher_url = publisher_href or link
        tags = [
            "global-radar",
            "discovery-source:google-news",
            "discovery-topic:" + domain,
            "discovery-query:" + source.lower().replace(" ", "-"),
            signal["importance"],
            "evidence-tier:" + source_evidence_tier(publisher_url, "news", publisher_name),
            source_host_tag(publisher_url),
        ]
        # Preserve the publisher website URL separately from the Google News article-discovery URL.
        if publisher_href:
            normalized_publisher_url = canonicalize_url(publisher_href)
            try:
                parsed_publisher_url = urlsplit(normalized_publisher_url or "")
                valid_publisher_url = (
                    parsed_publisher_url.scheme in ("http", "https")
                    and bool(parsed_publisher_url.hostname)
                    and not parsed_publisher_url.username
                    and not parsed_publisher_url.password
                    and parsed_publisher_url.hostname.lower() != "news.google.com"
                )
                parsed_publisher_url.port  # Reject malformed and out-of-range ports.
            except ValueError:
                valid_publisher_url = False
            if valid_publisher_url:
                tags.append("publisher-url:" + normalized_publisher_url)
                # Google News supplies this attribution metadata; it is not independent verification.
                tags.append("publisher-attribution:google-news-metadata")
        candidate_tag = story_candidate_tag(title)
        if candidate_tag:
            tags.append(candidate_tag)
        tags += ["event:" + name for name in event["event_types"]]
        if event["breaking_candidate"]:
            tags.append("breaking-candidate")
        if domain == "investment":
            tags.append("investment-lead")
        tags += therapy_class_tags(signal["technologies"])
        tags += ["tech:" + x.lower().replace(" ", "-").replace("/", "-") for x in signal["technologies"]]
        batch.append({
            "title_en": title,
            "summary_en": summary[:1500],
            "original_url": link,
            "source_name": publisher_name,
            "source_type": "news",
            "published_at": published_at,
            "tags": tags,
            "source_confidence": "discovery_lead",
        })
    return batch


def run():
    inserted = 0
    failed = 0
    for source, query, domain in QUERIES:
        try:
            batch = collect_feed(source, query, domain)
            count = save(batch)
            inserted += count
            print(f"global_radar/{source}: {count} inserted; {len(batch)} relevant candidates")
        except Exception as exc:
            failed += 1
            print(f"global_radar/{source} failed: {type(exc).__name__}")
    print(f"global radar complete: {inserted} inserted; {failed}/{len(QUERIES)} queries failed")
    if failed == len(QUERIES):
        raise RuntimeError("all global radar queries failed")


if __name__ == "__main__":
    run()
