import requests
from common import save, clean

API = "https://clinicaltrials.gov/api/v2/studies"

def names(rows, key="name"):
    return [clean(x.get(key)) for x in (rows or []) if x.get(key)]

def run():
    response = requests.get(API, timeout=60, params={
        "query.term": '"cell therapy" OR "CAR-T" OR "stem cell" OR "mesenchymal"',
        "sort": "LastUpdatePostDate:desc", "pageSize": 100, "countTotal": "true",
    })
    response.raise_for_status()
    items = []
    for study in response.json().get("studies", []):
        p = study.get("protocolSection", {})
        ident = p.get("identificationModule", {})
        status = p.get("statusModule", {})
        design = p.get("designModule", {})
        sponsor_data = p.get("sponsorCollaboratorsModule", {})
        conditions = names(p.get("conditionsModule", {}).get("conditions", []))
        interventions = names(p.get("armsInterventionsModule", {}).get("interventions", []))
        locations = p.get("contactsLocationsModule", {}).get("locations", []) or []
        countries = sorted(set(names(locations, "country")))
        nct = ident.get("nctId")
        if not nct:
            continue
        phase = ", ".join(design.get("phases", [])) or None
        overall = status.get("overallStatus")
        study_type = design.get("studyType")
        enrollment = design.get("enrollmentInfo", {})
        enroll_text = (
            f"Enrollment: {enrollment['count']} ({enrollment.get('type', 'not specified')})"
            if enrollment.get("count") is not None else None
        )
        desc = clean(p.get("descriptionModule", {}).get("briefSummary"))
        updated = status.get("studyLastUpdatePostDateStruct", {}).get("date")
        updated = updated or status.get("studyFirstPostDateStruct", {}).get("date")
        metadata = [
            f"NCT ID: {nct}", f"Overall status: {overall}" if overall else None,
            f"Study type: {study_type}" if study_type else None,
            f"Phase: {phase}" if phase else None, enroll_text,
            f"Conditions: {', '.join(conditions[:12])}" if conditions else None,
            f"Interventions: {', '.join(interventions[:12])}" if interventions else None,
            f"Countries: {', '.join(countries[:12])}" if countries else None,
            f"Last updated: {updated}" if updated else None,
        ]
        lead = sponsor_data.get("leadSponsor", {}).get("name")
        items.append({
            "title_en": clean(ident.get("briefTitle") or nct),
            "summary_en": " | ".join(x for x in [desc, *metadata] if x)[:1500],
            "original_url": f"https://clinicaltrials.gov/study/{nct}",
            "source_name": "ClinicalTrials.gov", "source_type": "clinical_trial",
            "published_at": updated, "tags": ["clinical-trial", "cell-therapy"] + conditions[:8],
            "trial_phase": phase, "company": lead,
        })
    print("clinicaltrials:", save(items))
