"""Read-only audit of indexed cell and gene therapy coverage and metadata quality."""
from collections import Counter
from datetime import datetime, timezone
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
import argparse
import json
from pathlib import Path

try:
    from .common import conn
except ImportError:
    from common import conn

EXPECTED_MODALITIES = (
    ("CAR-T", "car-t"), ("TCR-T", "tcr-t"), ("TIL", "til"), ("NK", "nk"),
    ("NKT", "nkt"), ("MSC", "msc"), ("iPSC", "ipsc"), ("HSC", "hsc"),
    ("HSPC", "hspc"), ("Treg", "treg"), ("Gamma-delta T", "gamma-delta-t"),
    ("Dendritic cell", "dendritic-cell"), ("Stem cell", "stem-cell"),
    ("Gene-modified cell", "gene-modified-cell"), ("Exosome / EV", "exosome---ev"),
    ("Organoid", "organoid"), ("Cell manufacturing", "cell-manufacturing"),
    ("Gene therapy", "gene-therapy"), ("AAV vector", "aav-vector"),
    ("Lentiviral vector", "lentiviral-vector"), ("Retroviral vector", "retroviral-vector"),
    ("Adenoviral vector", "adenoviral-vector"), ("Non-viral delivery", "non-viral-delivery"),
    ("CRISPR", "crispr"), ("Base editing", "base-editing"), ("Prime editing", "prime-editing"),
    ("Genome editing", "genome-editing"), ("Gene replacement", "gene-replacement"),
    ("Gene silencing", "gene-silencing"),
)


def _as_utc_datetime(value):
    if value is None:
        return None
    if isinstance(value, datetime):
        parsed = value
    else:
        try:
            parsed = datetime.fromisoformat(str(value).replace('Z', '+00:00'))
        except (TypeError, ValueError):
            return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def _normalized_url(value):
    try:
        parts = urlsplit(str(value).strip())
        if not parts.scheme or not parts.netloc:
            return None
        # Coverage artifacts must never echo credentials embedded in source URLs.
        sensitive = {"token", "access_token", "refresh_token", "api_key", "apikey",
                     "key", "secret", "client_secret", "password", "signature", "auth"}
        safe_query = [
            (key, item) for key, item in parse_qsl(parts.query, keep_blank_values=True)
            if key.lower() not in sensitive
        ]
        return urlunsplit((
            parts.scheme.lower(), parts.netloc.lower(), parts.path,
            urlencode(safe_query, doseq=True), '',
        ))
    except (TypeError, ValueError):
        return None


def build_coverage_report(records, sources, now=None):
    """Build transparent coverage metrics from rows; never infer missing real-world activity."""
    rows = list(records or [])
    source_rows = list(sources or [])
    modality_counts = Counter()
    country_counts = Counter()
    source_type_counts = Counter()
    source_type_quality = {}
    evidence_counts = Counter()
    missing = Counter()
    external_ids = Counter()
    normalized_urls = Counter()
    trial_count = 0
    trial_status_counts = Counter()

    for row in rows:
        source_type = (row.get("source_type") or "unknown").strip() or "unknown"
        source_type_counts[source_type] += 1
        quality = source_type_quality.setdefault(source_type, {"records": 0, "technology_tagged": 0, "technology_untagged": 0, "evidence_tagged": 0, "evidence_untagged": 0})
        quality["records"] += 1
        tags = row.get("tags") or []
        tech_tags = {tag.split(":", 1)[1] for tag in tags if isinstance(tag, str) and tag.startswith("tech:") and ":" in tag}
        for tag in tech_tags:
            modality_counts[tag] += 1
        evidence = next((tag.split(":", 1)[1] for tag in tags if isinstance(tag, str) and tag.startswith("evidence-tier:")), "not_tagged")
        evidence_counts[evidence] += 1
        quality["technology_tagged" if tech_tags else "technology_untagged"] += 1
        quality["evidence_untagged" if evidence == "not_tagged" else "evidence_tagged"] += 1

        normalized_url = _normalized_url(row.get("original_url"))
        if normalized_url:
            normalized_urls[normalized_url] += 1

        for field in ("title_en", "original_url", "source_name", "published_at"):
            if not str(row.get(field) or "").strip():
                missing[field] += 1
        if not tech_tags:
            missing["technology_tag"] += 1

        if source_type == "clinical_trial":
            trial_count += 1
            status = str(row.get("trial_status") or "not_reported").strip().lower()
            trial_status_counts[status] += 1
            for country in row.get("countries") or []:
                if str(country).strip():
                    country_counts[str(country).strip()] += 1
            if not str(row.get("external_id") or "").strip():
                missing["trial_external_id"] += 1
            if not str(row.get("trial_status") or "").strip():
                missing["trial_status"] += 1
            if not any(str(country).strip() for country in (row.get("countries") or [])):
                missing["trial_countries"] += 1
            if not str(row.get("trial_phase") or "").strip():
                missing["trial_phase"] += 1
            external_id = str(row.get("external_id") or "").strip()
            if external_id:
                external_ids[external_id] += 1

    duplicate_external_ids = {key: count for key, count in external_ids.items() if count > 1}
    total = len(rows)
    modality_coverage = [
        {"modality": label, "tag": tag, "records": modality_counts.get(tag, 0)}
        for label, tag in EXPECTED_MODALITIES
    ]
    observed_modalities = [{"tag": key, "records": count} for key, count in sorted(modality_counts.items(), key=lambda item: (-item[1], item[0]))]

    status_counts = Counter(str(source.get("connection_status") or "unknown") for source in source_rows)
    source_kinds = Counter(str(source.get("source_kind") or "unknown") for source in source_rows)
    now_utc = _as_utc_datetime(now) if now is not None else datetime.now(timezone.utc)
    if now_utc is None:
        now_utc = datetime.now(timezone.utc)
    freshness_counts = Counter()
    source_details = []
    for source in source_rows:
        checked_at = _as_utc_datetime(source.get("last_checked_at"))
        age_hours = None if checked_at is None else (now_utc - checked_at).total_seconds() / 3600
        if checked_at is None:
            freshness = "never_checked"
        elif age_hours < -1:
            freshness = "clock_skew"
        elif age_hours < 24:
            freshness = "fresh"
        elif age_hours < 168:
            freshness = "aging"
        else:
            freshness = "stale"
        freshness_counts[freshness] += 1
        source_details.append({
            "source_key": str(source.get("source_key") or "unknown"),
            "status": str(source.get("connection_status") or "unknown"),
            "last_checked_at": source.get("last_checked_at"),
            "last_success_at": source.get("last_success_at"),
            "http_status": source.get("http_status"),
            "entries_seen": source.get("entries_seen"),
            "check_age_hours": None if age_hours is None else round(age_hours, 2),
            "freshness": freshness,
        })
    duplicate_urls = {key: count for key, count in normalized_urls.items() if count > 1}
    return {
        "generated_at": now_utc.isoformat(),
        "scope": "currently indexed database records only; not a census of global activity",
        "records": {
            "total": total,
            "by_source_type": dict(sorted(source_type_counts.items())),
            "quality_by_source_type": {key: value for key, value in sorted(source_type_quality.items())},
            "clinical_trials": trial_count,
            "clinical_trial_status": dict(sorted(trial_status_counts.items())),
        },
        "modalities": {
            "expected": modality_coverage,
            "observed_tags": observed_modalities,
            "untagged_records": missing["technology_tag"],
        },
        "geography": {
            "clinical_trial_country_mentions": sum(country_counts.values()),
            "countries": [{"country": key, "records": count} for key, count in country_counts.most_common()],
            "note": "Country counts are based only on country fields supplied by indexed clinical-trial records.",
        },
        "provenance": {
            "evidence_tiers": dict(sorted(evidence_counts.items())),
            "sources_catalogued": len(source_rows),
            "sources_checked": sum(1 for source in source_rows if source.get("last_checked_at") is not None),
            "sources_with_successful_check": sum(1 for source in source_rows if source.get("last_success_at") is not None),
            "source_check_details": source_details,
            "source_freshness": dict(sorted(freshness_counts.items())),
            "source_connection_status": dict(sorted(status_counts.items())),
            "source_kinds_catalogued": dict(sorted(source_kinds.items())),
        },
        "metadata_quality": {
            "missing_field_counts": dict(sorted(missing.items())),
            "duplicate_trial_external_ids": duplicate_external_ids,
            "duplicate_trial_external_id_groups": len(duplicate_external_ids),
            "duplicate_url_groups": len(duplicate_urls),
            "duplicate_url_records": sum(duplicate_urls.values()),
            "duplicate_url_candidates": duplicate_urls,
        },
    }


def run(output_path=None):
    """Read-only database report. Requires DATABASE_URL; transaction is explicitly read-only."""
    with conn() as db, db.cursor() as cur:
        cur.execute("SET TRANSACTION READ ONLY")
        cur.execute("""
            SELECT title_en, original_url, source_name, source_type, tags, published_at,
                   trial_phase, trial_status, external_id, countries
            FROM news_items
        """)
        record_columns = [item[0] for item in cur.description]
        records = [dict(zip(record_columns, row)) for row in cur.fetchall()]
        cur.execute("""
            SELECT source_key, source_kind, connection_status, last_checked_at,
                   last_success_at, http_status, entries_seen
            FROM intelligence_sources
        """)
        source_columns = [item[0] for item in cur.description]
        sources = [dict(zip(source_columns, row)) for row in cur.fetchall()]
    report = build_coverage_report(records, sources)
    rendered = json.dumps(report, ensure_ascii=False, indent=2, default=str)
    if output_path:
        destination = Path(output_path)
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_text(rendered + "\n", encoding="utf-8")
        print(f"Coverage report written to {destination}")
    print(rendered)
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Generate a read-only PCELL coverage audit.")
    parser.add_argument("--output", help="Optional path for a machine-readable JSON report.")
    args = parser.parse_args()
    run(output_path=args.output)
