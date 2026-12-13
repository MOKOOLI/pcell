"""Conservative, official-source-only enrichment for already published trials.

Dry-run is the default. Applying updates requires both --apply and
PCELL_ALLOW_TRIAL_BACKFILL=1. This script updates existing rows only; it never
inserts, deletes, republishes, or changes editorial status.
"""
import argparse
import os
import re
import time
from urllib.parse import urlsplit
from concurrent.futures import ThreadPoolExecutor, as_completed

import psycopg2.extras
import requests

from common import conn
from clinicaltrials import (
    extract_collaborators, extract_outcomes, names, normalize_date,
    normalize_nct_id,
)

API = "https://clinicaltrials.gov/api/v2/studies/{}"
USER_AGENT = "PCELL-Research-Index/2.0"


def nct_from_record(external_id, original_url):
    candidate = external_id or ""
    if not candidate and isinstance(original_url, str):
        parts = urlsplit(original_url)
        if parts.scheme == "https" and parts.hostname in {"clinicaltrials.gov", "www.clinicaltrials.gov"}:
            match = re.search(r"/study/(NCT\d{8})/?$", parts.path)
            candidate = match.group(1) if match else ""
    return normalize_nct_id(candidate)

def fetch_study(nct_id, session=None):
    client = session or requests
    last_error = None
    for attempt in range(4):
        try:
            response = client.get(
                API.format(nct_id), timeout=30,
                headers={"User-Agent": USER_AGENT},
            )
            if response.status_code == 429 or response.status_code >= 500:
                response.raise_for_status()
            response.raise_for_status()
            payload = response.json()
            protocol = payload.get("protocolSection") or {}
            returned_id = normalize_nct_id(
                (protocol.get("identificationModule") or {}).get("nctId")
            )
            if returned_id != nct_id:
                raise ValueError(f"Registry returned mismatched NCT id for {nct_id}")
            return payload
        except (requests.RequestException, ValueError) as exc:
            last_error = exc
            if attempt == 3:
                break
            time.sleep(2 ** attempt)
    raise RuntimeError(f"ClinicalTrials.gov fetch failed for {nct_id}: {last_error}")


def build_metadata(study, original_url):
    protocol = study.get("protocolSection") or {}
    ident = protocol.get("identificationModule") or {}
    status = protocol.get("statusModule") or {}
    design = protocol.get("designModule") or {}
    sponsor = protocol.get("sponsorCollaboratorsModule") or {}
    outcomes = protocol.get("outcomesModule") or {}
    nct_id = normalize_nct_id(ident.get("nctId"))
    if not nct_id:
        raise ValueError("ClinicalTrials.gov response has no valid NCT id")

    enrollment = design.get("enrollmentInfo") or {}
    locations = (protocol.get("contactsLocationsModule") or {}).get("locations", []) or []
    start_raw = ((status.get("startDateStruct") or {}).get("date") or None)
    completion_raw = ((status.get("completionDateStruct") or {}).get("date") or None)
    primary_raw = ((status.get("primaryCompletionDateStruct") or {}).get("date") or None)
    lead_sponsor = sponsor.get("leadSponsor") or {}
    phases = design.get("phases") or []

    return {
        "original_url": original_url,
        "external_id": nct_id,
        "trial_status": status.get("overallStatus"),
        "study_type": design.get("studyType"),
        "trial_phase": ", ".join(x for x in phases if isinstance(x, str)) or None,
        "company": lead_sponsor.get("name") if isinstance(lead_sponsor, dict) else None,
        "enrollment_count": enrollment.get("count") if isinstance(enrollment, dict) else None,
        "enrollment_type": enrollment.get("type") if isinstance(enrollment, dict) else None,
        "start_date": normalize_date(start_raw),
        "start_date_raw": start_raw,
        "completion_date": normalize_date(completion_raw),
        "completion_date_raw": completion_raw,
        "primary_completion_date": normalize_date(primary_raw),
        "primary_completion_date_raw": primary_raw,
        "conditions": names((protocol.get("conditionsModule") or {}).get("conditions", [])),
        "interventions": names((protocol.get("armsInterventionsModule") or {}).get("interventions", [])),
        "countries": sorted(set(names(locations, "country"))),
        "results_available": bool(study.get("hasResults") or study.get("resultsSection")),
        "primary_outcomes": extract_outcomes(outcomes, "primaryOutcomes"),
        "secondary_outcomes": extract_outcomes(outcomes, "secondaryOutcomes"),
        "collaborators": extract_collaborators(sponsor),
        "source_confidence": "primary_registry",
    }


def existing_records():
    with conn() as db, db.cursor() as cur:
        cur.execute("""
            SELECT original_url, external_id
            FROM news_items
            WHERE source_type='clinical_trial' AND status='published'
              AND original_url LIKE 'https://clinicaltrials.gov/study/%'
            ORDER BY id
        """)
        return cur.fetchall()


def update_existing(metadata):
    """Update only a matching published trial row; never INSERT or DELETE."""
    sql = """
        UPDATE news_items SET
          external_id = COALESCE(NULLIF(%s, ''), external_id),
          trial_status = COALESCE(NULLIF(%s, ''), trial_status),
          study_type = COALESCE(NULLIF(%s, ''), study_type),
          trial_phase = COALESCE(NULLIF(%s, ''), trial_phase),
          company = COALESCE(NULLIF(%s, ''), company),
          enrollment_count = COALESCE(%s, enrollment_count),
          enrollment_type = COALESCE(NULLIF(%s, ''), enrollment_type),
          start_date = COALESCE(%s, start_date),
          start_date_raw = COALESCE(NULLIF(%s, ''), start_date_raw),
          completion_date = COALESCE(%s, completion_date),
          completion_date_raw = COALESCE(NULLIF(%s, ''), completion_date_raw),
          primary_completion_date = COALESCE(%s, primary_completion_date),
          primary_completion_date_raw = COALESCE(NULLIF(%s, ''), primary_completion_date_raw),
          conditions = CASE WHEN cardinality(%s::text[]) > 0 THEN %s::text[] ELSE conditions END,
          interventions = CASE WHEN cardinality(%s::text[]) > 0 THEN %s::text[] ELSE interventions END,
          countries = CASE WHEN cardinality(%s::text[]) > 0 THEN %s::text[] ELSE countries END,
          results_available = COALESCE(%s, results_available),
          primary_outcomes = CASE WHEN jsonb_array_length(%s::jsonb) > 0 THEN %s::jsonb ELSE primary_outcomes END,
          secondary_outcomes = CASE WHEN jsonb_array_length(%s::jsonb) > 0 THEN %s::jsonb ELSE secondary_outcomes END,
          collaborators = CASE WHEN jsonb_array_length(%s::jsonb) > 0 THEN %s::jsonb ELSE collaborators END,
          source_confidence = COALESCE(NULLIF(%s, ''), source_confidence)
        WHERE original_url=%s AND source_type='clinical_trial' AND status='published'
        RETURNING id
    """
    json_primary = psycopg2.extras.Json(metadata["primary_outcomes"])
    json_secondary = psycopg2.extras.Json(metadata["secondary_outcomes"])
    json_collaborators = psycopg2.extras.Json(metadata["collaborators"])
    params = (
        metadata["external_id"], metadata["trial_status"], metadata["study_type"],
        metadata["trial_phase"], metadata["company"], metadata["enrollment_count"],
        metadata["enrollment_type"], metadata["start_date"], metadata["start_date_raw"],
        metadata["completion_date"], metadata["completion_date_raw"],
        metadata["primary_completion_date"], metadata["primary_completion_date_raw"],
        metadata["conditions"], metadata["conditions"],
        metadata["interventions"], metadata["interventions"],
        metadata["countries"], metadata["countries"], metadata["results_available"],
        json_primary, json_primary, json_secondary, json_secondary,
        json_collaborators, json_collaborators, metadata["source_confidence"],
        metadata["original_url"],
    )
    with conn() as db, db.cursor() as cur:
        cur.execute(sql, params)
        row = cur.fetchone()
        return row[0] if row else None


def run(apply=False, workers=4):
    records = existing_records()
    targets = []
    skipped = 0
    for url, external_id in records:
        nct_id = nct_from_record(external_id, url)
        if not nct_id:
            skipped += 1
            continue
        targets.append((url, nct_id))

    results, failures = [], []
    with ThreadPoolExecutor(max_workers=max(1, min(workers, 6))) as pool:
        futures = {
            pool.submit(fetch_study, nct_id): (url, nct_id)
            for url, nct_id in targets
        }
        for future in as_completed(futures):
            url, nct_id = futures[future]
            try:
                results.append(build_metadata(future.result(), url))
            except Exception as exc:
                failures.append({"nct_id": nct_id, "error": str(exc)[:500]})

    updated = 0
    if apply:
        if os.getenv("PCELL_ALLOW_TRIAL_BACKFILL") != "1":
            raise RuntimeError("Apply blocked: set PCELL_ALLOW_TRIAL_BACKFILL=1 explicitly.")
        for item in results:
            if update_existing(item) is not None:
                updated += 1

    report = {
        "published_records": len(records),
        "valid_nct_targets": len(targets),
        "fetched": len(results),
        "skipped_invalid_ids": skipped,
        "failed_fetches": failures,
        "mode": "apply" if apply else "dry-run",
        "updated_existing_rows": updated,
        "no_inserts_or_deletes": True,
    }
    print(report)
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Apply metadata updates to matching published rows.")
    parser.add_argument("--workers", type=int, default=4)
    args = parser.parse_args()
    run(apply=args.apply, workers=args.workers)
