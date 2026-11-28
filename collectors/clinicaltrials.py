import requests
from common import save, clean

def run():
    r = requests.get("https://clinicaltrials.gov/api/v2/studies", timeout=60, params={
        "query.term": '"cell therapy" OR "CAR-T" OR "stem cell" OR "mesenchymal"',
        "sort": "LastUpdatePostDate:desc", "pageSize": 50})
    r.raise_for_status()
    items = []
    for s in r.json().get("studies", []):
        p = s["protocolSection"]
        nct = p["identificationModule"]["nctId"]
        items.append({
            "title_en": p["identificationModule"].get("briefTitle", nct),
            "summary_en": clean(p.get("descriptionModule", {}).get("briefSummary"))[:1500],
            "original_url": f"https://clinicaltrials.gov/study/{nct}",
            "source_name": "ClinicalTrials.gov", "source_type": "clinical_trial",
            "published_at": p.get("statusModule", {}).get("studyFirstPostDateStruct", {}).get("date"),
            "tags": ["clinical-trial"],
            "trial_phase": ", ".join(p.get("designModule", {}).get("phases", [])) or None,
            "company": p.get("sponsorCollaboratorsModule", {}).get("leadSponsor", {}).get("name"),
        })
    print("clinicaltrials:", save(items))
