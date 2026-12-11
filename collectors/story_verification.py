"""Cross-source evidence grouping and conservative narrative divergence flags."""
import json
import re
from urllib.parse import urlsplit
try:
    from .common import conn, find_duplicate_story_candidates
except ImportError:
    from common import conn, find_duplicate_story_candidates

RULES = [
    ("trial_primary_endpoint", "Primary endpoint outcome language",
     r"\b(?:met|achieved)\b.{0,80}\bprimary endpoint\b",
     r"\b(?:failed to meet|did not meet|missed)\b.{0,80}\bprimary endpoint\b"),
    ("regulatory_decision", "Regulatory approval language",
     r"\b(?:FDA|EMA|MHRA|PMDA|regulator|agency)\b(?![^.!?]{0,45}\b(?:not|never|failed|declined)\b)[^.!?]{0,45}\bapproved\b|\b(?:FDA|EMA|MHRA|PMDA)\b[^.!?]{0,30}\bapproval granted\b",
     r"\b(?:FDA|EMA|MHRA|PMDA|regulator|agency)\b[^.!?]{0,45}\b(?:not(?:\s+yet)?\s+approved|(?:did|does|has) not approve(?:d)?|approval denied|approval rejected|rejected|refused approval|declined to approve)\b"),
    ("safety_signal", "Safety-signal language",
     r"\bno (?:new )?safety signals?\b|\bno evidence of (?:increased )?toxicity\b",
     r"\b(?:serious|new|significant) safety signal\b|\bunexpected serious toxicity\b"),
]


def _publisher_url(row):
    """Return a validated publisher website URL stored in source tags, if available."""
    tags = row.get("tags") or []
    raw = next((x.split(":", 1)[1] for x in tags if x.startswith("publisher-url:")), "")
    expected_host = next((x.split(":", 1)[1].lower().removeprefix("www.") for x in tags if x.startswith("publisher-host:")), "")
    try:
        parsed = urlsplit(raw)
        actual_host = (parsed.hostname or "").lower().removeprefix("www.")
        # Accessing .port validates malformed and out-of-range port syntax.
        parsed.port
        if (parsed.scheme.lower() in ("http", "https") and actual_host
                and not parsed.username and not parsed.password
                and actual_host != "news.google.com"
                and (not expected_host or actual_host == expected_host)):
            return raw
    except ValueError:
        pass
    return None


def _source(row):
    tags = row.get("tags") or []
    host = next((x.split(":", 1)[1] for x in tags if x.startswith("publisher-host:")), "unknown")
    tier = next((x.split(":", 1)[1] for x in tags if x.startswith("evidence-tier:")), "unknown")
    # A Google News source.href is publisher attribution metadata, not verified origin evidence.
    if "publisher-attribution:google-news-metadata" in tags:
        tier = "attributed"
    return host, tier


def detect_potential_conflicts(records):
    """Detect opposing explicit phrases across domains; this is not fact-checking."""
    seen = []
    for row in records:
        host, tier = _source(row)
        if host in ("", "unknown", "news.google.com") or tier == "attributed":
            continue
        text = " ".join((row.get("title_en") or "", row.get("summary_en") or ""))
        for code, label, positive, negative in RULES:
            pos, neg = bool(re.search(positive, text, re.I)), bool(re.search(negative, text, re.I))
            if pos != neg:
                seen.append({"type": code, "label": label, "side": "positive" if pos else "negative",
                             "host": host, "title": row.get("title_en"), "url": row.get("original_url"), "publisher_url": _publisher_url(row)})
    conflicts = []
    for code, label, _, _ in RULES:
        pos = {x["host"]: x for x in seen if x["type"] == code and x["side"] == "positive"}
        neg = {x["host"]: x for x in seen if x["type"] == code and x["side"] == "negative"}
        for hp, a in pos.items():
            for hn, b in neg.items():
                if hp != hn:
                    conflicts.append({"type": code, "label": label,
                        "interpretation": "potential-narrative-conflict",
                        "side_a": "positive-language", "side_b": "negative-language",
                        "source_a": a, "source_b": b})
                    if len(conflicts) >= 5:
                        return conflicts
    return conflicts


def detect_possible_syndication(records):
    """Flag identical substantial summaries across publisher domains for human review."""
    fingerprints = {}
    for row in records:
        host, tier = _source(row)
        if host in ("", "unknown", "news.google.com") or tier == "attributed":
            continue
        summary = re.sub(r"\s+", " ", re.sub(r"[^\w]+", " ", (row.get("summary_en") or "").casefold())).strip()
        if len(summary) < 80:
            continue
        fingerprints.setdefault(summary, {}).setdefault(host, {
            "host": host, "title": row.get("title_en"), "url": row.get("original_url")
        })
    flags = []
    for sources in fingerprints.values():
        if len(sources) >= 2:
            flags.append({
                "type": "possible_syndication",
                "interpretation": "identical-substantial-summary-across-publishers",
                "hosts": sorted(sources),
                "sources": list(sources.values()),
            })
    return flags[:5]


def summarize_group(records):
    publishers = {}
    for row in records:
        host, tier = _source(row)
        if host in ("", "unknown", "news.google.com"):
            continue
        item = {"title": row.get("title_en"), "url": row.get("original_url"),
                "publisher_url": _publisher_url(row), "source": row.get("source_name"), "publisher_host": host,
                "evidence_tier": tier,
                "published_at": (row.get("published_at").isoformat() if hasattr(row.get("published_at"), "isoformat") else str(row.get("published_at"))) if row.get("published_at") else None}
        # Keep the strongest available evidence for each publisher domain.
        # An aggregator attribution must never mask a direct publisher record
        # merely because it appeared first in the input batch.
        rank = {"primary": 4, "research": 3, "secondary": 2, "unknown": 1, "aggregator": 0, "attributed": -1}
        current = publishers.get(host)
        if current is None or rank.get(tier, 0) > rank.get(current["evidence_tier"], 0):
            publishers[host] = item
    values = list(publishers.values())
    # Aggregator-provided publisher metadata remains visible as an attribution lead,
    # but cannot increase the independent publisher count or verification status.
    independent_values = [x for x in values if x["evidence_tier"] != "attributed"]
    primary = sum(x["evidence_tier"] == "primary" for x in independent_values)
    research = sum(x["evidence_tier"] == "research" for x in independent_values)
    secondary = sum(x["evidence_tier"] == "secondary" for x in independent_values)
    distinct = len(independent_values)
    if distinct >= 2:
        # Distinct publisher domains do not prove independent reporting or truth.
        status = "multi-source-unverified"
    elif distinct == 1:
        status = "single-source"
    else:
        status = "unverified"
    return {"headline": records[0].get("title_en") or "Untitled story",
            "evidence_count": len(records), "distinct_sources": distinct,
            "primary_count": primary, "research_count": research,
            "secondary_count": secondary, "verification_status": status,
            "evidence": values, "conflict_flags": detect_potential_conflicts(records) + detect_possible_syndication(records)}


def build_story_evidence_groups(records, window_days=30):
    """Build time-bounded, distinct-URL candidate groups for review; never merge records."""
    output = []
    for candidate in find_duplicate_story_candidates(records, window_days=window_days):
        summary = summarize_group(candidate["records"])
        summary["headline"] = candidate["title"] or summary["headline"]
        output.append({
            "candidate_key": candidate["candidate_tag"] + ":" + candidate["first_published_at"][:10],
            **summary,
        })
    return output


def run():
    with conn() as db, db.cursor() as cur:
        cur.execute("""
            SELECT title_en, summary_en, original_url, source_name, source_type, tags, published_at
            FROM news_items
            WHERE tags IS NOT NULL AND EXISTS (
                SELECT 1 FROM unnest(tags) AS tag WHERE tag LIKE 'story-candidate:%'
            )
        """)
        columns = [d[0] for d in cur.description]
        records = [dict(zip(columns, raw)) for raw in cur.fetchall()]
        groups = build_story_evidence_groups(records, window_days=30)
        # Rebuild the derived review table atomically so obsolete group keys disappear.
        cur.execute("DELETE FROM story_evidence_groups")
        for item in groups:
            cur.execute("""
                INSERT INTO story_evidence_groups
                  (candidate_key, headline, evidence_count, distinct_sources, primary_count,
                   research_count, secondary_count, verification_status, evidence, conflict_flags, refreshed_at)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s::jsonb,%s::jsonb,now())
            """, (item["candidate_key"], item["headline"], item["evidence_count"], item["distinct_sources"],
                  item["primary_count"], item["research_count"], item["secondary_count"],
                  item["verification_status"], json.dumps(item["evidence"], ensure_ascii=False),
                  json.dumps(item["conflict_flags"], ensure_ascii=False)))
    print("story verification: %s time-bounded candidate groups refreshed" % len(groups))


if __name__ == "__main__":
    run()
