import requests
from common import save, clean
from taxonomy import classify

API = "https://clinicaltrials.gov/api/v2/studies"


def names(rows, key="name"):
    """Normalize ClinicalTrials.gov list fields, which may contain strings or objects."""
    result = []
    for item in rows or []:
        if isinstance(item, str):
            value = item
        elif isinstance(item, dict):
            value = item.get(key)
        else:
            value = None
        value = clean(value) if value else ""
        if value and value not in result:
            result.append(value)
    return result


def run():
    response = requests.get(API, timeout=60, params={
        "query.term": '"cell therapy" OR "CAR-T" OR "stem cell" OR "mesenchymal"',
        "sort": "LastUpdatePostDate:desc", "pageSize": 100, "countTotal": "true",
    }, headers={"User-Agent": "PCELL-Research-Index/1.0"})
    response.raise_for_status()
    payload = response.json()
    items = []
    for study in payload.get("studies", []):
        if not isinstance(study, dict):
            continue
        p = study.get("protocolSection") or {}
        if not isinstance(p, dict):
            continue
        ident = p.get("identificationModule") or {}
        status = p.get("statusModule") or {}
        design = p.get("designModule") or {}
        sponsor_data = p.get("sponsorCollaboratorsModule") or {}
        conditions = names((p.get("conditionsModule") or {}).get("conditions", []))
        interventions = names((p.get("armsInterventionsModule") or {}).get("interventions", []))
        locations = (p.get("contactsLocationsModule") or {}).get("locations", []) or []
        countries = sorted(set(names(locations, "country")))
        nct = ident.get("nctId")
        if not nct:
            continue
        phases = design.get("phases") or []
        phase = ", ".join(x for x in phases if isinstance(x, str)) or None
        overall = status.get("overallStatus")
        study_type = design.get("studyType")
        enrollment = design.get("enrollmentInfo") or {}
        enroll_text = (
            f"Enrollment: {enrollment['count']} ({enrollment.get('type', 'not specified')})"
            if isinstance(enrollment, dict) and enrollment.get("count") is not None else None
        )
        desc_module = p.get("descriptionModule") or {}
        desc = clean(desc_module.get("briefSummary") if isinstance(desc_module, dict) else "")
        updated_struct = status.get("studyLastUpdatePostDateStruct") or {}
        first_struct = status.get("studyFirstPostDateStruct") or {}
        updated = updated_struct.get("date") if isinstance(updated_struct, dict) else None
        updated = updated or (first_struct.get("date") if isinstance(first_struct, dict) else None)
        metadata = [
            f"NCT ID: {nct}", f"Overall status: {overall}" if overall else None,
            f"Study type: {study_type}" if study_type else None,
            f"Phase: {phase}" if phase else None, enroll_text,
            f"Conditions: {', '.join(conditions[:12])}" if conditions else None,
            f"Interventions: {', '.join(interventions[:12])}" if interventions else None,
            f"Countries: {', '.join(countries[:12])}" if countries else None,
            f"Last updated: {updated}" if updated else None,
        ]
        lead_sponsor = sponsor_data.get("leadSponsor") or {}
        lead = lead_sponsor.get("name") if isinstance(lead_sponsor, dict) else None
        title = clean(ident.get("briefTitle") or nct)
        summary = " | ".join(x for x in [desc, *metadata] if x)[:1500]
        signal = classify(title + " " + summary)
        tags = ["clinical-trial", "cell-therapy"] + conditions[:8]
        tags += ["tech:" + x.lower().replace(" ", "-").replace("/", "-") for x in signal["technologies"]]
        tags += [signal["importance"]]
        items.append({
            "title_en": title,
            "summary_en": summary,
            "original_url": f"https://clinicaltrials.gov/study/{nct}",
            "source_name": "ClinicalTrials.gov", "source_type": "clinical_trial",
            "published_at": updated, "tags": tags,
            "trial_phase": phase, "company": lead,
        })
    print(f"clinicaltrials: {save(items, update_existing=True)} inserted/refreshed from {len(items)} API studies")
