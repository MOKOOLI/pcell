# PCELL — Global Cell Therapy Intelligence

A bilingual intelligence platform for cell-therapy research, clinical trials, patents and industry developments.

## Automated data sources
- PubMed and Europe PMC: biomedical literature and abstracts.
- ClinicalTrials.gov API v2: trial status, phase, enrollment, conditions, interventions, sponsor and countries.
- USPTO Open Data Portal Patent File Wrapper: US patent application bibliographic metadata (requires `USPTO_ODP_API_KEY`).
- bioRxiv, medRxiv and selected RSS feeds: preprints and industry news.

Patent-related press coverage remains classified as news, not as a verified patent record.

## USPTO configuration
Create a USPTO.gov account, obtain an Open Data Portal API key, and add it in GitHub repository Settings → Secrets and variables → Actions as `USPTO_ODP_API_KEY`.
Official documentation: https://data.uspto.gov/apis/getting-started

The scheduled collector searches official USPTO application records and stores the application number, available patent number, applicant, status and relevant dates. A missing API key skips only the patent collector; all other sources continue.

## EPO and WIPO
EPO Open Patent Services requires registration and a usage agreement. Its terms restrict redistribution of raw OPS data. PCELL therefore does not bulk-ingest or republish EPO OPS records until the platform's intended use and licensing are confirmed.
WIPO PATENTSCOPE is not scraped. Use WIPO-authorized data products or obtain explicit permission before programmatic ingestion.
- EPO: https://developers.epo.org/
- WIPO terms: https://www.wipo.int/en/web/patentscope/data/terms_patentscope

## Scheduled collection
GitHub Actions runs collection every six hours and can also be started manually from Actions → Collect.

## Data quality
- Original source URLs are retained on every record.
- Duplicate URLs are ignored by the database unique constraint.
- Each source is isolated so one upstream outage does not stop all ingestion.
- A source category describes provenance, not clinical validity or regulatory endorsement.
- Patent records link to the official patent register.
- Translations are machine-generated and should be checked against original sources for scientific use.

## Local collection
```bash
pip install -r collectors/requirements.txt
cd collectors
DATABASE_URL='postgresql://...' python run_all.py
```
