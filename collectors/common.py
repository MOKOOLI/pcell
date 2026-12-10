import os, re, json, hashlib, psycopg2, psycopg2.extras
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

KEYWORDS = ["cell therapy", "car-t", "car t", "stem cell", "gene therapy",
            "mesenchymal", "tcr", "nk cell", "ipsc", "cell-based", "crispr"]

TRIAL_CHANGE_FIELDS = (
    "title_en", "trial_phase", "trial_status", "company", "enrollment_count",
    "start_date", "completion_date", "conditions", "interventions", "countries",
    "results_available", "study_type",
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
        query.sort(key=lambda pair: (pair[0], pair[1]))
        return urlunsplit((parts.scheme.lower(), netloc, parts.path or "/", urlencode(query, doseq=True), ""))
    except (TypeError, ValueError):
        return raw


def conn():
    return psycopg2.connect(os.environ["DATABASE_URL"])


def clean(t):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", t or "")).strip()


def relevant(text):
    t = (text or "").lower()
    return any(k in t for k in KEYWORDS)


def _event_value(value):
    """Normalize dates and unordered registry arrays before comparison/storage."""
    if value is not None and hasattr(value, "isoformat"):
        return value.isoformat()
    if isinstance(value, list):
        return sorted(value)
    return value


def trial_field_changes(previous, item):
    """Return observed field-level changes; previous is keyed by DB column name."""
    changes = []
    for field in TRIAL_CHANGE_FIELDS:
        old_value = _event_value(previous.get(field))
        new_value = _event_value(item.get(field))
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


def save(items, update_existing=False):
    """Save source records by canonical URL; refresh mutable trial metadata on conflict."""
    if not items:
        return 0
    cols = [
        "title_en","summary_en","original_url","source_name","source_type",
        "published_at","tags","trial_phase","patent_number","company","image_url",
        "external_id","trial_status","study_type","enrollment_count","start_date",
        "completion_date","conditions","interventions","countries","results_available",
        "patent_application_number","patent_publication_number","patent_publication_date","patent_filing_date","patent_applicant","patent_family_id","patent_family_source",
        "source_confidence"
    ]
    conflict = (
        "DO UPDATE SET title_en=EXCLUDED.title_en, summary_en=EXCLUDED.summary_en, "
        "source_name=EXCLUDED.source_name, published_at=EXCLUDED.published_at, "
        "tags=EXCLUDED.tags, trial_phase=EXCLUDED.trial_phase, company=EXCLUDED.company, "
        "external_id=EXCLUDED.external_id, trial_status=EXCLUDED.trial_status, "
        "study_type=EXCLUDED.study_type, enrollment_count=EXCLUDED.enrollment_count, "
        "start_date=EXCLUDED.start_date, completion_date=EXCLUDED.completion_date, "
        "conditions=EXCLUDED.conditions, interventions=EXCLUDED.interventions, "
        "countries=EXCLUDED.countries, results_available=EXCLUDED.results_available, "
        "patent_application_number=EXCLUDED.patent_application_number, "
        "patent_publication_number=EXCLUDED.patent_publication_number, "
        "patent_publication_date=EXCLUDED.patent_publication_date, "
        "patent_filing_date=EXCLUDED.patent_filing_date, patent_applicant=EXCLUDED.patent_applicant, "
        "patent_family_id=EXCLUDED.patent_family_id, patent_family_source=EXCLUDED.patent_family_source, "
        "source_confidence=EXCLUDED.source_confidence"
        if update_existing else "DO NOTHING"
    )
    sql = f"INSERT INTO news_items ({','.join(cols)}) VALUES %s ON CONFLICT (original_url) {conflict}"
    rows = [tuple((i.get(c) if i.get(c) is not None else []) if c in {"conditions", "interventions", "countries"} else i.get(c) for c in cols) for i in items]
    with conn() as c, c.cursor() as cur:
        trial_items = [item for item in items if item.get("source_type") == "clinical_trial" and item.get("original_url")]
        for item in trial_items:
            cur.execute(
                "SELECT external_id, title_en, trial_phase, trial_status, company, enrollment_count, "
                "start_date, completion_date, conditions, interventions, countries, results_available, study_type "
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
        psycopg2.extras.execute_values(cur, sql, rows)
        return cur.rowcount


def source_host_tag(url):
    """Expose the publisher host as a non-sensitive grouping tag."""
    try:
        host = (urlsplit(url or "").hostname or "").lower().removeprefix("www.")
    except ValueError:
        host = ""
    return "publisher-host:" + host if host else "publisher-host:unknown"


def source_evidence_tier(url, source_type=None, source_name=None):
    """Classify source provenance from its observed host; never infer verification."""
    try:
        host = (urlsplit(url or "").hostname or "").lower().removeprefix("www.")
    except ValueError:
        host = ""
    if not host:
        return "unknown"
    if host == "news.google.com":
        return "aggregator"
    official_hosts = (
        "clinicaltrials.gov", "who.int", "fda.gov", "ema.europa.eu",
        "pmda.go.jp", "tga.gov.au", "gov.uk", "gov.au", "gov.cn",
        "gov.in", "gov.ir", "irct.ir",
    )
    if any(host == item or host.endswith("." + item) for item in official_hosts):
        return "primary"
    if host.endswith(".gov") or host.endswith(".gov.uk") or host.endswith(".go.jp"):
        return "primary"
    research_hosts = (
        "biorxiv.org", "medrxiv.org", "pubmed.ncbi.nlm.nih.gov",
        "europepmc.org", "ebi.ac.uk",
    )
    if any(host == item or host.endswith("." + item) for item in research_hosts):
        return "research"
    media_hosts = (
        "reuters.com", "statnews.com", "fiercebiotech.com", "endpts.com",
        "biopharmadive.com", "theguardian.com", "bbc.com", "bbc.co.uk",
        "nature.com",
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
