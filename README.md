# PCELL — Global Cell Therapy Intelligence

A bilingual intelligence platform for cell-therapy research, clinical trials, patents and industry developments.

## Automated data sources
- PubMed and Europe PMC: biomedical literature and abstracts.
- ClinicalTrials.gov API v2: trial status, phase, enrollment, conditions, interventions, sponsor and countries.
- USPTO Open Data Portal: US patent application metadata (requires `USPTO_ODP_API_KEY`).
- EPO Open Patent Services: European/international patent bibliographic records (requires `EPO_OPS_KEY` and `EPO_OPS_SECRET`).
- bioRxiv, medRxiv and selected RSS feeds: preprints and industry news.

Patent press coverage remains classified as news, not as a verified patent record.

## Secrets
Configure these in GitHub repository Settings → Secrets and variables → Actions:
- `DATABASE_URL` (required for all collection)
- `USPTO_ODP_API_KEY` (optional; obtain from https://data.uspto.gov/apis/getting-started)
- `EPO_OPS_KEY` and `EPO_OPS_SECRET` (optional; register at https://developers.epo.org/)

Without optional patent credentials, the corresponding collector reports a skip and the other feeds continue.

## WIPO / PATENTSCOPE
PCELL does not scrape PATENTSCOPE. WIPO's terms prohibit automated queries and bulk acquisition through the public search interface. Use WIPO-authorized data products or obtain explicit permission before implementing programmatic ingestion. See https://www.wipo.int/en/web/patentscope/data/terms_patentscope.

## Scheduled collection
GitHub Actions runs collection every six hours and can also be started manually from Actions → Collect.

## Data quality
- Original source URLs are retained on every record.
- Duplicate URLs are ignored by the database unique constraint.
- Each source is isolated so one upstream outage does not stop all ingestion.
- A source category describes provenance, not clinical validity or regulatory endorsement.
- Patent records are linked to the relevant official patent register where available.
- Translations are machine-generated and should be checked against the original source for scientific use.

## Local collection
```bash
pip install -r collectors/requirements.txt
cd collectors
DATABASE_URL='postgresql://...' python run_all.py
```
