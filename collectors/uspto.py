"""Optional USPTO Open Data Portal patent application search.

Requires USPTO_ODP_API_KEY. Without it this provider is skipped safely.
API credentials are never written to the database or logs.
"""
import os, requests
from common import save, clean

API="https://api.uspto.gov/api/v1/patent/applications/search"
TERMS=['"cell therapy"','"CAR-T"','"stem cell"','"gene therapy"','"mesenchymal stem cell"']

def run():
    key=os.getenv("USPTO_ODP_API_KEY")
    if not key:
        print("USPTO ODP: skipped (USPTO_ODP_API_KEY not configured)")
        return
    items=[]
    for term in TERMS:
        try:
            response=requests.post(API,headers={"X-API-KEY":key,"Accept":"application/json"},
                json={"q":f'applicationMetaData.inventionTitle:{term}',"pagination":{"offset":0,"limit":50}},
                timeout=60)
            response.raise_for_status()
            payload=response.json()
            records=payload.get("patentFileWrapperDataBag") or payload.get("results") or payload.get("data") or []
            for rec in records:
                meta=rec.get("applicationMetaData") or rec.get("patentApplicationMetaData") or {}
                title=clean(meta.get("inventionTitle") or rec.get("inventionTitle"))
                app_no=meta.get("applicationNumberText") or meta.get("applicationNumber") or rec.get("applicationNumber")
                pub_no=meta.get("publicationNumber") or meta.get("publicationNumberText")
                if not title or not (app_no or pub_no): continue
                identifier=pub_no or app_no
                url=f"https://patents.google.com/patent/US{identifier}"
                filing=meta.get("filingDate") or meta.get("applicationFilingDate")
                applicants=meta.get("firstApplicantName") or meta.get("applicantName")
                items.append({"title_en":title,"summary_en":f"USPTO ODP patent application record. Application: {app_no or 'not provided'}. Publication: {pub_no or 'not provided'}. Applicant: {applicants or 'not provided'}. Filing date: {filing or 'not provided'}.",
                    "original_url":url,"source_name":"USPTO Open Data Portal","source_type":"patent",
                    "published_at":filing,"patent_number":str(identifier),"company":clean(applicants),
                    "tags":["uspto","patent","cell-gene-therapy"]})
        except Exception as exc:
            print(f"USPTO query failed ({term}): {type(exc).__name__}: {exc}")
    print(f"USPTO ODP: {save(items)} records inserted from {len(items)} parsed results")
if __name__=="__main__": run()
