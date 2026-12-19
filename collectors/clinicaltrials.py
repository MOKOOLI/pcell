"""ClinicalTrials.gov API v2 collector with structured trial metadata."""
import time
import re
from datetime import datetime
import requests
from common import save, clean, source_evidence_tier, source_host_tag
from taxonomy import classify, therapy_class_tags
from provider_health import record_provider_run

API = "https://clinicaltrials.gov/api/v2/studies"
MAX_PAGES = 10


def names(rows, key="name"):
    result = []
    for item in rows or []:
        value = item if isinstance(item, str) else item.get(key) if isinstance(item, dict) else None
        value = clean(value) if value else ""
        if value and value not in result:
            result.append(value)
    return result


def normalize_date(value):
    """Convert ClinicalTrials.gov partial dates to PostgreSQL DATE-safe ISO values."""
    value = clean(value) if value else ""
    if not value:
        return None
    # Registry dates may have day, month, or year precision. Validate the
    # calendar date before normalizing partial precision to a SQL DATE.
    try:
        if len(value) == 7 and value[4] == "-":
            return datetime.strptime(value, "%Y-%m").date().replace(day=1).isoformat()
        if len(value) == 4 and value.isdigit():
            return datetime.strptime(value, "%Y").date().replace(month=1, day=1).isoformat()
        if len(value) == 10:
            return datetime.strptime(value, "%Y-%m-%d").date().isoformat()
    except ValueError:
        return None
    return None


def extract_outcomes(outcomes_module, key):
    """Extract bounded registry outcome measures without inventing missing values."""
    rows = outcomes_module.get(key, []) if isinstance(outcomes_module, dict) else []
    result = []
    for row in rows if isinstance(rows, list) else []:
        if not isinstance(row, dict):
            continue
        measure_raw = row.get("measure")
        measure = clean(measure_raw if isinstance(measure_raw, str) else "")
        if not measure:
            continue
        item = {"measure": measure[:1000]}
        # The registry's protocolSection.outcomesModule Outcome schema defines
        # only measure, description and timeFrame (not type/population). 
        for field in ("description", "timeFrame"):
            raw_value = row.get(field)
            value = clean(raw_value if isinstance(raw_value, str) else "")
            if value:
                item[field] = value[:3000]
        result.append(item)
    return result[:100]


def extract_collaborators(sponsor_module):
    """Preserve collaborator names and registry-provided classes."""
    rows = sponsor_module.get("collaborators", []) if isinstance(sponsor_module, dict) else []
    result, seen = [], set()
    for row in rows if isinstance(rows, list) else []:
        if not isinstance(row, dict):
            continue
        name_raw = row.get("name")
        name = clean(name_raw if isinstance(name_raw, str) else "")
        if not name or name.casefold() in seen:
            continue
        seen.add(name.casefold())
        item = {"name": name[:500]}
        category_raw = row.get("class")
        category = clean(category_raw if isinstance(category_raw, str) else "")
        if category:
            item["class"] = category[:120]
        result.append(item)
    return result[:200]



def collaborator_entity_candidates(nct_id, collaborators):
    """Build deterministic, review-only organization candidates from registry collaborators.

    This intentionally does not merge entities or assert that similarly named
    organizations are the same legal entity. The registry name and NCT ID are
    retained as provenance for a later human-reviewed persistence step.
    """
    nct = normalize_nct_id(nct_id)
    if not nct or not isinstance(collaborators, list):
        return []

    import hashlib
    import unicodedata

    result, seen = [], set()
    for item in collaborators[:200]:
        if not isinstance(item, dict):
            continue
        raw_name = item.get("name")
        name = clean(raw_name) if isinstance(raw_name, str) else ""
        if not name:
            continue
        # Normalize Unicode and whitespace for stable matching, but preserve
        # legal suffixes and the original display name to avoid false merges.
        normalized = unicodedata.normalize("NFKC", name).casefold()
        normalized = re.sub(r"[^\w]+", " ", normalized, flags=re.UNICODE)
        match_key = " ".join(normalized.split())
        if len(match_key) < 3 or match_key in seen:
            continue
        seen.add(match_key)
        digest = hashlib.sha256(match_key.encode("utf-8")).hexdigest()[:24]
        registry_class = clean(item.get("class")) if isinstance(item.get("class"), str) else ""
        result.append({
            "entity_key": f"org_candidate_{digest}",
            "entity_type": "organization_candidate",
            "canonical_name_candidate": name[:500],
            "match_key": match_key[:500],
            "source_name": "ClinicalTrials.gov",
            "source_record_id": nct,
            "evidence_field": "sponsorCollaboratorsModule.collaborators",
            "registry_class": registry_class[:120] or None,
            "confidence": "registry_named_collaborator",
            "review_status": "unresolved",
        })
    return result

def extract_last_update_date(status):
    """Read the current API v2 status field for the last posted update."""
    if not isinstance(status, dict):
        return None
    date_struct = status.get("lastUpdatePostDateStruct") or {}
    return clean(date_struct.get("date") or "") or None if isinstance(date_struct, dict) else None


def normalize_nct_id(value):
    """Accept only canonical ClinicalTrials.gov NCT identifiers."""
    value = clean(value) if value else ""
    return value.upper() if re.fullmatch(r"NCT\d{8}", value.upper()) else None


def fetch_studies(location=None):
    token = None
    for _ in range(MAX_PAGES):
        params = {
            "query.term": '"cell therapy" OR "cellular therapy" OR "cell-based therapy" OR "CAR-T" OR "CAR T" OR "chimeric antigen receptor" OR "TCR-T" OR "T cell receptor-engineered" OR "tumor infiltrating lymphocyte" OR "tumour infiltrating lymphocyte" OR "natural killer cell" OR "NK cell" OR "mesenchymal stromal cell" OR "mesenchymal stem cell" OR "hematopoietic stem cell" OR "haematopoietic stem cell" OR "induced pluripotent stem cell" OR "stem cell therapy" OR "regulatory T cell" OR "Treg therapy" OR "gamma delta T cell" OR "γδ T cell" OR "dendritic cell vaccine" OR "extracellular vesicle" OR exosome OR "gene therapy" OR "genome editing" OR "gene editing" OR "AAV" OR "adeno-associated virus" OR "lentiviral vector" OR "retroviral vector" OR "adenoviral vector" OR CRISPR OR "base editing" OR "prime editing" OR "gene replacement" OR "gene augmentation" OR "non-viral gene delivery"',
            "sort": "LastUpdatePostDate:desc", "pageSize": 100, "countTotal": "true",
        }
        if location:
            params["query.locn"] = location
        if token:
            params["pageToken"] = token
        response = requests.get(API, timeout=60, params=params,
                                headers={"User-Agent": "PCELL-Research-Index/2.0"})
        response.raise_for_status()
        payload = response.json()
        for study in payload.get("studies", []):
            if isinstance(study, dict):
                yield study
        token = payload.get("nextPageToken")
        if not token:
            break


def run():
    ingestion_started = time.perf_counter()
    items = []
    # Global search plus a dedicated Iran location pass. Merge by NCT ID so
    # Iran-based studies are not lost behind the global page limit.
    studies_by_id = {}
    provider_errors = []
    provider_seen = {}
    for provider, location in (("ClinicalTrials.gov global search", None),
                               ("ClinicalTrials.gov Iran location search", "Iran")):
        started = time.perf_counter()
        seen = 0
        error = None
        try:
            for study in fetch_studies(location=location):
                seen += 1
                protocol = study.get("protocolSection") or {}
                nct_id = ((protocol.get("identificationModule") or {}).get("nctId"))
                if nct_id:
                    studies_by_id[nct_id] = study
        except Exception as exc:
            error = f"{type(exc).__name__}: {str(exc)[:800]}"
            provider_errors.append(f"{provider}: {error}")
        provider_seen[provider] = seen
        try:
            record_provider_run(
                provider, "failed" if error else "success",
                time.perf_counter() - started, seen, 0, error,
            )
        except Exception as telemetry_error:
            print(f"clinicaltrials telemetry warning ({provider}): {type(telemetry_error).__name__}: {telemetry_error}")

    if not studies_by_id and provider_errors:
        raise RuntimeError("ClinicalTrials.gov providers failed: " + "; ".join(provider_errors))

    for study in studies_by_id.values():
        p = study.get("protocolSection") or {}
        ident = p.get("identificationModule") or {}
        status = p.get("statusModule") or {}
        design = p.get("designModule") or {}
        sponsor_data = p.get("sponsorCollaboratorsModule") or {}
        outcomes_data = p.get("outcomesModule") or {}
        primary_outcomes = extract_outcomes(outcomes_data, "primaryOutcomes")
        secondary_outcomes = extract_outcomes(outcomes_data, "secondaryOutcomes")
        collaborators = extract_collaborators(sponsor_data)
        conditions = names((p.get("conditionsModule") or {}).get("conditions", []))
        interventions = names((p.get("armsInterventionsModule") or {}).get("interventions", []))
        locations = (p.get("contactsLocationsModule") or {}).get("locations", []) or []
        countries = sorted(set(names(locations, "country")))
        nct = normalize_nct_id(ident.get("nctId"))
        if not nct:
            continue
        phases = design.get("phases") or []
        phase = ", ".join(x for x in phases if isinstance(x, str)) or None
        overall = status.get("overallStatus")
        study_type = design.get("studyType")
        enrollment = design.get("enrollmentInfo") or {}
        enrollment_count = enrollment.get("count") if isinstance(enrollment, dict) else None
        start_raw = clean((status.get("startDateStruct") or {}).get("date") or "") or None
        completion_raw = clean((status.get("completionDateStruct") or {}).get("date") or "") or None
        primary_completion_raw = clean((status.get("primaryCompletionDateStruct") or {}).get("date") or "") or None
        start = normalize_date(start_raw)
        completion = normalize_date(completion_raw)
        primary_completion = normalize_date(primary_completion_raw)
        enrollment_type = clean(enrollment.get("type") or "") or None if isinstance(enrollment, dict) else None
        updated = extract_last_update_date(status)
        updated = updated or (status.get("studyFirstPostDateStruct") or {}).get("date")
        lead_sponsor = sponsor_data.get("leadSponsor") or {}
        lead = lead_sponsor.get("name") if isinstance(lead_sponsor, dict) else None
        title = clean(ident.get("briefTitle") or nct)
        desc_module = p.get("descriptionModule") or {}
        desc = clean(desc_module.get("briefSummary") if isinstance(desc_module, dict) else "")
        results_available = bool(study.get("resultsSection"))
        metadata = [
            f"NCT ID: {nct}", f"Overall status: {overall}" if overall else None,
            f"Study type: {study_type}" if study_type else None,
            f"Phase: {phase}" if phase else None,
            f"Enrollment: {enrollment_count} ({enrollment.get('type', 'not specified')})" if enrollment_count is not None else None,
            f"Start date: {start}" if start else None,
            f"Completion date: {completion_raw} (precision preserved)" if completion_raw else None,
            f"Primary completion date: {primary_completion_raw}" if primary_completion_raw else None,
            f"Conditions: {', '.join(conditions[:12])}" if conditions else None,
            f"Interventions: {', '.join(interventions[:12])}" if interventions else None,
            f"Countries: {', '.join(countries[:12])}" if countries else None,
            f"Results posted: {'yes' if results_available else 'not indicated'}",
            f"Last updated: {updated}" if updated else None,
        ]
        summary = " | ".join(x for x in [desc, *metadata] if x)[:2500]
        signal = classify(title + " " + summary)
        # Search terms intentionally favor recall. Keep the published dataset
        # precision-oriented by requiring the taxonomy classifier to confirm
        # a cell- or gene-therapy-related concept before indexing the record.
        if not signal["relevant"]:
            continue
        trial_url = f"https://clinicaltrials.gov/study/{nct}"
        technologies = signal["technologies"]
        tags = ["clinical-trial"] + conditions[:8] + therapy_class_tags(technologies)
        tags += ["evidence-tier:" + source_evidence_tier(trial_url, "clinical_trial", "ClinicalTrials.gov")]
        tags.append(source_host_tag(trial_url))
        tags += ["tech:" + x.lower().replace(" ", "-").replace("/", "-") for x in technologies]
        tags += [signal["importance"]]
        items.append({
            "title_en": title, "summary_en": summary,
            "original_url": trial_url,
            "source_name": "ClinicalTrials.gov", "source_type": "clinical_trial",
            "published_at": updated, "tags": tags, "trial_phase": phase,
            "company": lead, "external_id": nct, "trial_status": overall,
            "study_type": study_type, "enrollment_count": enrollment_count, "enrollment_type": enrollment_type,
            "start_date": start, "start_date_raw": start_raw,
            "completion_date": completion, "completion_date_raw": completion_raw,
            "primary_completion_date": primary_completion, "primary_completion_date_raw": primary_completion_raw,
            "primary_outcomes": primary_outcomes, "secondary_outcomes": secondary_outcomes,
            "collaborators": collaborators,
            "collaborator_entity_candidates": collaborator_entity_candidates(nct, collaborators),
            "conditions": conditions, "interventions": interventions,
            "countries": countries, "results_available": results_available,
            "source_confidence": "primary_registry",
        })
    changed = save(items, update_existing=True)
    try:
        record_provider_run(
            "ClinicalTrials.gov merged ingestion",
            "failed" if provider_errors else "success",
            time.perf_counter() - ingestion_started, sum(provider_seen.values()), changed,
            "; ".join(provider_errors) if provider_errors else None,
        )
    except Exception as telemetry_error:
        print(f"clinicaltrials telemetry warning (merged ingestion): {type(telemetry_error).__name__}: {telemetry_error}")
    iran_count = sum(1 for item in items if any(str(country).strip().lower() == "iran" for country in item.get("countries", [])))
    print(f"clinicaltrials: {changed} inserted/refreshed from {len(items)} unique API studies; {iran_count} include an Iran site (global + dedicated Iran pass)")
    if provider_errors:
        raise RuntimeError("ClinicalTrials.gov partial provider failure: " + "; ".join(provider_errors))


if __name__ == "__main__":
    run()
