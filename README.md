# PCELL — Global Cell Therapy Intelligence

A bilingual intelligence platform for cell-therapy research, clinical trials, patents and industry developments.

## Current ingestion sources
- PubMed: recent biomedical literature.
- Europe PMC: biomedical literature and abstracts. Canonical PubMed URLs are used when a PMID exists to reduce duplicates.
- ClinicalTrials.gov API v2: trial status, phase, enrollment, conditions, interventions, sponsor and country metadata.
- bioRxiv / medRxiv / selected RSS feeds: preprints and industry news.

Patent-related press coverage is classified as **news**, not a verified patent record. Direct USPTO Open Data Portal integration requires an API key; do not populate the patent index with unverified news links.

## Scheduled collection
GitHub Actions runs collection every six hours and can also be started manually. Set repository secret `DATABASE_URL` to the Neon connection string.

## USPTO API integration
To enable verified US patent/application ingestion in a later release:
1. Create/sign in to a USPTO.gov account and obtain an Open Data Portal API key.
2. Add it as the GitHub Actions secret `USPTO_API_KEY`.
3. Implement and validate the ODP application-search adapter against the current USPTO schema before enabling ingestion.

The public ODP API requires an API key. See https://data.uspto.gov/apis/getting-started.

## Data quality
- Original source URLs are retained on every record.
- Duplicate URLs are ignored by the database unique constraint.
- Source collection is isolated: an upstream failure does not stop other collectors.
- A source category describes record provenance, not clinical validity or regulatory endorsement.
- Translations are machine-generated and should be checked against original sources for scientific use.

## Local collection
```bash
pip install -r collectors/requirements.txt
cd collectors
DATABASE_URL='postgresql://...' python run_all.py
```
