import os, re, json, html, hashlib, psycopg2, psycopg2.extras
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

KEYWORDS = ["cell therapy", "car-t", "car t", "stem cell", "gene therapy",
            "mesenchymal", "tcr", "nk cell", "ipsc", "cell-based", "crispr"]

TRIAL_CHANGE_FIELDS = (
    "title_en", "trial_phase", "trial_status", "company", "enrollment_count", "enrollment_type",
    "start_date", "start_date_raw", "completion_date", "completion_date_raw",
    "primary_completion_date", "primary_completion_date_raw", "conditions", "interventions", "countries",
    "results_available", "study_type", "primary_outcomes", "secondary_outcomes", "collaborators",
)


TRACKING_QUERY_KEYS = {"gclid", "fbclid", "dclid", "mc_cid", "mc_eid", "ref_src"}


def canonicalize_url(url):
    """Normalize safe URL noise without removing parameters that may identify a record."""
    if not isinstance(url, str) or not url.strip():
        return url
    raw = url.strip()
    try:
        parts = urlsplit(raw)
        if parts.scheme.lower() not in {"http", "https"} or not parts.hostname or parts.username or parts.password:
            return raw
        host = parts.hostname.lower()
        if ":" in host and not host.startswith("["):
            host = f"[{host}]"
        port = parts.port
        netloc = host if port is None or (parts.scheme.lower() == "https" and port == 443) or (parts.scheme.lower() == "http" and port == 80) else f"{host}:{port}"
        query = [(key, value) for key, value in parse_qsl(parts.query, keep_blank_values=True)
                 if not key.lower().startswith("utm_") and key.lower() not in TRACKING_QUERY_KEYS]
        # Preserve only PCELL EMA workbook row locators; strip ordinary fragments.
        fragment = ""
        if (host == "www.ema.europa.eu"
                and parts.path == "/en/documents/other/article-57-product-data_en.xlsx"
                and re.fullmatch(r"pcell-sheet-\d+-row-\d+", parts.fragment)):
            fragment = parts.fragment
        return urlunsplit((parts.scheme.lower(), netloc, parts.path or "/", urlencode(query, doseq=True), fragment))
    except (TypeError, ValueError):
        return raw


def conn():
    # Bound database connection waits so a network/endpoint issue is visible
    # instead of consuming the entire GitHub Actions job timeout.
    return psycopg2.connect(os.environ["DATABASE_URL"], connect_timeout=15)


_COLLECTOR_METRICS = {
    "records_seen": 0,
    "records_inserted": 0,
    "records_updated": 0,
}


def reset_collector_metrics():
    """Reset persistence counters at the start of one collector module."""
    for key in _COLLECTOR_METRICS:
        _COLLECTOR_METRICS[key] = 0


def collector_metrics():
    """Return a copy of persistence counters for the current collector module."""
    return dict(_COLLECTOR_METRICS)


def _accumulate_collector_metrics(records_seen=0, records_inserted=0, records_updated=0):
    _COLLECTOR_METRICS["records_seen"] += max(0, int(records_seen or 0))
    _COLLECTOR_METRICS["records_inserted"] += max(0, int(records_inserted or 0))
    _COLLECTOR_METRICS["records_updated"] += max(0, int(records_updated or 0))


def record_collector_metrics(records_seen=0, records_inserted=0, records_updated=0):
    """Record persistence counts for collectors that write to non-news tables."""
    _accumulate_collector_metrics(records_seen, records_inserted, records_updated)




def clean(t):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t or ""))).strip()


def relevant(text):
    t = (text or "").lower()
    return any(k in t for k in KEYWORDS)


def _event_value(value):
    """Normalize dates and unordered registry arrays before comparison/storage."""
    if value is not None and hasattr(value, "isoformat"):
        return value.isoformat()
    if isinstance(value, list):
        return sorted(value, key=lambda item: json.dumps(item, sort_keys=True, ensure_ascii=False, default=str))
    return value


JSON_TRIAL_FIELDS = {"primary_outcomes", "secondary_outcomes", "collaborators"}


def trial_field_changes(previous, item):
    """Return observed field-level changes; empty optional JSON arrays are not deletions."""
    changes = []
    for field in TRIAL_CHANGE_FIELDS:
        old_value = _event_value(previous.get(field))
        new_value = _event_value(item.get(field))
        if field in JSON_TRIAL_FIELDS and not new_value:
            continue
        if old_value != new_value:
            changes.append({
                "field_name": field,
                "old_value": old_value,
                "new_value": new_value,
            })
    return changes


def should_record_trial_changes(update_existing, previous_exists):
    """Only emit change events when the corresponding upsert will update a row."""
    return bool(update_existing and previous_exists)



def _conflict_update_assignments():
    """Build conservative upsert assignments that never erase known values with blanks."""
    text_fields = (
        "title_en", "summary_en", "source_name", "trial_phase", "company",
        "external_id", "trial_status", "study_type", "enrollment_type", "start_date_raw", "completion_date_raw", "primary_completion_date_raw", "patent_number", "image_url",
        "patent_application_number", "patent_publication_number",
        "patent_applicant", "patent_family_id", "patent_family_source",
    )
    nullable_fields = (
        "published_at", "enrollment_count", "start_date", "completion_date", "primary_completion_date",
        "results_available", "patent_publication_date", "patent_filing_date", "patent_grant_date",
        "source_confidence", "source_evidence_tier",
    )
    json_fields = ("primary_outcomes", "secondary_outcomes", "collaborators")
    array_fields = ("conditions", "interventions", "countries")
    assignments = [
        f"{field}=COALESCE(NULLIF(BTRIM(EXCLUDED.{field}), ''), news_items.{field})"
        for field in text_fields
    ]
    assignments.extend(
        f"{field}=COALESCE(EXCLUDED.{field}, news_items.{field})"
        for field in nullable_fields
    )
    assignments.extend(
        f"{field}=CASE WHEN jsonb_typeof(EXCLUDED.{field})='array' "
        f"AND jsonb_array_length(EXCLUDED.{field}) > 0 "
        f"THEN EXCLUDED.{field} ELSE news_items.{field} END"
        for field in json_fields
    )
    assignments.extend(
        f"{field}=CASE WHEN COALESCE(cardinality(EXCLUDED.{field}), 0) > 0 "
        f"THEN EXCLUDED.{field} ELSE news_items.{field} END"
        for field in array_fields
    )
    assignments.append(
        "tags=ARRAY(SELECT DISTINCT unnest("
        "COALESCE(news_items.tags, ARRAY[]::text[]) || "
        "COALESCE(EXCLUDED.tags, ARRAY[]::text[])))"
    )
    return ", ".join(assignments)

def save(items, update_existing=False):
    """Save source records by canonical URL; refresh mutable trial metadata on conflict."""
    if not items:
        return 0
    # Normalize incoming URLs before conflict handling; preserve meaningful query parameters.
    items = [{**item, "original_url": canonicalize_url(item.get("original_url"))} for item in items]
    for item in items:
        item.setdefault("source_evidence_tier", source_evidence_tier(
            item.get("original_url"), item.get("source_type"), item.get("source_name")
        ))
    cols = [
        "title_en","summary_en","original_url","source_name","source_type",
        "published_at","tags","trial_phase","patent_number","company","image_url",
        "external_id","trial_status","study_type","enrollment_count","enrollment_type","start_date","start_date_raw",
        "completion_date","completion_date_raw","primary_completion_date","primary_completion_date_raw","primary_outcomes","secondary_outcomes","collaborators","conditions","interventions","countries","results_available",
        "patent_application_number","patent_publication_number","patent_publication_date","patent_filing_date","patent_grant_date","patent_applicant","patent_family_id","patent_family_source",
        "source_confidence", "source_evidence_tier"
    ]
    conflict = (
        "DO UPDATE SET " + _conflict_update_assignments()
        if update_existing else "DO NOTHING"
    )
    sql = f"INSERT INTO news_items ({','.join(cols)}) VALUES %s ON CONFLICT (original_url) {conflict} RETURNING (xmax = 0) AS inserted"
    rows = [tuple((i.get(c) if i.get(c) is not None else []) if c in {"conditions", "interventions", "countries"} else psycopg2.extras.Json(i.get(c) if i.get(c) is not None else []) if c in {"primary_outcomes", "secondary_outcomes", "collaborators"} else i.get(c) for c in cols) for i in items]
    with conn() as c, c.cursor() as cur:
        trial_items = [item for item in items if item.get("source_type") == "clinical_trial" and item.get("original_url")]
        for item in trial_items:
            cur.execute(
                "SELECT external_id, title_en, trial_phase, trial_status, company, enrollment_count, enrollment_type, "
                "start_date, start_date_raw, completion_date, completion_date_raw, primary_completion_date, "
                "primary_completion_date_raw, conditions, interventions, countries, results_available, study_type, "
                "primary_outcomes, secondary_outcomes, collaborators "
                "FROM news_items WHERE original_url=%s LIMIT 1",
                (item["original_url"],)
            )
            previous_row = cur.fetchone()
            if should_record_trial_changes(update_existing, previous_row is not None):
                previous = dict(zip(("external_id",) + TRIAL_CHANGE_FIELDS, previous_row))
                for change in trial_field_changes(previous, item):
                    cur.execute(
                        "INSERT INTO trial_field_change_events "
                        "(external_id, original_url, company, source_name, field_name, old_value, new_value) "
                        "VALUES (%s,%s,%s,%s,%s,%s::jsonb,%s::jsonb)",
                        (
                            item.get("external_id") or previous.get("external_id") or "unknown",
                            item["original_url"], item.get("company"), item.get("source_name"),
                            change["field_name"],
                            json.dumps(change["old_value"], default=str),
                            json.dumps(change["new_value"], default=str),
                        )
                    )
        returned = psycopg2.extras.execute_values(cur, sql, rows, fetch=True)
        # Persist collaborator organization candidates only after the parent
        # ClinicalTrials.gov record exists. Preserve human review decisions on
        # conflict; never create or merge canonical intelligence_entities here.
        for item in trial_items:
            # Enable only after the additive migration is applied and verified.
            if os.getenv("PCELL_TRIAL_COLLABORATOR_CANDIDATES_ENABLED", "").lower() != "true":
                continue
            candidates = item.get("collaborator_entity_candidates")
            if not isinstance(candidates, list) or not candidates:
                continue
            cur.execute("SELECT id FROM news_items WHERE original_url=%s LIMIT 1", (item["original_url"],))
            parent = cur.fetchone()
            if not parent:
                continue
            for candidate in candidates[:200]:
                if not isinstance(candidate, dict) or not candidate.get("match_key"):
                    continue
                cur.execute(
                    "INSERT INTO trial_collaborator_entity_candidates "
                    "(news_item_id, entity_key, canonical_name_candidate, match_key, "
                    "source_name, source_record_id, evidence_field, registry_class, confidence) "
                    "VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s) "
                    "ON CONFLICT (news_item_id, match_key) DO UPDATE SET "
                    "entity_key=EXCLUDED.entity_key, "
                    "canonical_name_candidate=EXCLUDED.canonical_name_candidate, "
                    "source_name=EXCLUDED.source_name, "
                    "source_record_id=EXCLUDED.source_record_id, "
                    "evidence_field=EXCLUDED.evidence_field, "
                    "registry_class=EXCLUDED.registry_class, "
                    "confidence=EXCLUDED.confidence, updated_at=now()",
                    (
                        parent[0], candidate.get("entity_key"),
                        candidate.get("canonical_name_candidate"), candidate.get("match_key"),
                        candidate.get("source_name"), candidate.get("source_record_id"),
                        candidate.get("evidence_field"), candidate.get("registry_class"),
                        candidate.get("confidence"),
                    )
                )
        written = len(returned)
        inserted = sum(1 for row in returned if row and row[0] is True)
        updated = written - inserted
        _accumulate_collector_metrics(len(items), inserted, updated)
        return written


def _published_datetime(value):
    """Parse a publication timestamp for conservative duplicate-candidate grouping."""
    from datetime import date, datetime, time, timezone
    if isinstance(value, datetime):
        parsed = value
    elif isinstance(value, date):
        parsed = datetime.combine(value, time.min)
    elif isinstance(value, str) and value.strip():
        try:
            parsed = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
        except ValueError:
            return None
    else:
        return None
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def find_duplicate_story_candidates(records, window_days=30):
    """Group same-headline, nearby-dated records for human review; never merge or delete."""
    from datetime import timedelta
    if not isinstance(window_days, int) or window_days < 0:
        raise ValueError("window_days must be a non-negative integer")
    prepared = []
    for record in records or []:
        if not isinstance(record, dict):
            continue
        title = clean(record.get("title_en") or record.get("title"))
        url = canonicalize_url(record.get("original_url"))
        published = _published_datetime(record.get("published_at"))
        candidate = story_candidate_tag(title)
        if not candidate or not url or not published:
            continue
        prepared.append({**record, "title_en": title, "original_url": url, "_published": published, "_candidate": candidate})
    by_candidate = {}
    for item in prepared:
        by_candidate.setdefault(item["_candidate"], []).append(item)
    groups = []
    for candidate, items in by_candidate.items():
        items.sort(key=lambda item: item["_published"])
        cluster = []
        cluster_start = None
        seen_urls = set()
        for item in items:
            if cluster_start is None or item["_published"] - cluster_start > timedelta(days=window_days):
                if len(seen_urls) >= 2:
                    groups.append(cluster)
                cluster = []
                seen_urls = set()
                cluster_start = item["_published"]
            if item["original_url"] not in seen_urls:
                cluster.append(item)
                seen_urls.add(item["original_url"])
        if len(seen_urls) >= 2:
            groups.append(cluster)
    result = []
    for group in groups:
        dates = [item["_published"] for item in group]
        result.append({
            "candidate_tag": group[0]["_candidate"],
            "title": group[0]["title_en"],
            "record_count": len(group),
            "sources": sorted({str(item.get("source_name") or item.get("source_type") or "Unknown") for item in group}),
            "first_published_at": min(dates).isoformat(),
            "last_published_at": max(dates).isoformat(),
            "records": [{key: value for key, value in item.items() if not key.startswith("_")} for item in group],
            "review_only": True,
        })
    return sorted(result, key=lambda group: group["last_published_at"], reverse=True)


def source_host_tag(url):
    """Expose a validated HTTP(S) publisher host as a non-sensitive grouping tag."""
    try:
        parts = urlsplit(url or "")
        if (parts.scheme.lower() not in {"http", "https"} or not parts.hostname
                or parts.username or parts.password):
            return "publisher-host:unknown"
        parts.port  # Reject malformed and out-of-range port syntax.
        host = (parts.hostname or "").lower().removeprefix("www.")
    except ValueError:
        host = ""
    return "publisher-host:" + host if host else "publisher-host:unknown"


def source_evidence_tier(url, source_type=None, source_name=None):
    """Classify source provenance from its observed host; never infer verification."""
    try:
        parts = urlsplit(url or "")
        # Evidence tiers describe web sources only; non-web schemes and URLs
        # containing user-info must never inherit trust from a familiar hostname.
        if (parts.scheme.lower() not in {"http", "https"} or not parts.hostname
                or parts.username or parts.password):
            return "unknown"
        parts.port  # Force validation of malformed port syntax.
        host = (parts.hostname or "").lower().removeprefix("www.")
    except ValueError:
        return "unknown"
    if not host:
        return "unknown"
    if host == "news.google.com":
        return "aggregator"
    official_hosts = (
        "clinicaltrials.gov", "who.int", "fda.gov", "ema.europa.eu",
        "pmda.go.jp", "tga.gov.au", "gov.uk", "gov.au", "gov.cn",
        "gov.in", "gov.ir", "irct.ir", "asgct.org", "isctglobal.org",
        "esgct.eu", "isscr.org", "ebmt.org", "bio.org",
    )
    if any(host == item or host.endswith("." + item) for item in official_hosts):
        return "primary"
    research_hosts = (
        "biorxiv.org", "medrxiv.org", "pubmed.ncbi.nlm.nih.gov",
        "europepmc.org", "ebi.ac.uk",
    )
    # Some research indexes are hosted under government domains (for example
    # PubMed under nih.gov); classify known research hosts before the generic
    # government-domain fallback.
    if any(host == item or host.endswith("." + item) for item in research_hosts):
        return "research"
    if host.endswith(".gov") or host.endswith(".gov.uk") or host.endswith(".go.jp"):
        return "primary"
    # Nature.com hosts both peer-reviewed research and newsroom content.
    # A domain-only rule cannot distinguish those article types safely, so it
    # remains unknown until article-level metadata is available.
    media_hosts = (
        "reuters.com", "statnews.com", "fiercebiotech.com", "endpts.com",
        "biopharmadive.com", "theguardian.com", "bbc.com", "bbc.co.uk",
    )
    if any(host == item or host.endswith("." + item) for item in media_hosts):
        return "secondary"
    return "unknown"


def story_candidate_tag(title):
    """Create a conservative headline grouping hint, not a confirmed event ID."""
    import unicodedata
    normalized = unicodedata.normalize("NFKC", title or "").casefold()
    # Syndicated headlines often append the publisher after a separator.
    normalized = re.split(r"\s+(?:[-|–—]|::)\s+", normalized, maxsplit=1)[0]
    normalized = re.sub(r"[^\w]+", " ", normalized, flags=re.UNICODE)
    normalized = re.sub(r"\s+", " ", normalized).strip()
    if not normalized:
        return None
    digest = hashlib.sha256(normalized.encode("utf-8")).hexdigest()[:16]
    return "story-candidate:" + digest
