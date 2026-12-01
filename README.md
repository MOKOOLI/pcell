# PCELL — Global Cell Therapy Intelligence

Bilingual intelligence platform for cell-therapy research, clinical trials, regulatory milestones, patents and company developments.

## Automated sources
- PubMed and Europe PMC: biomedical literature and abstracts.
- ClinicalTrials.gov API v2: study status, phase, enrollment, conditions, interventions, sponsor and countries.
- US FDA CBER: official list of licensed cellular and gene therapy products.
- bioRxiv, medRxiv and selected news feeds: preprints and industry developments.
- Global News Radar: discovery feeds for regulators (FDA, EMA, MHRA, PMDA, TGA), universities, research centres, scientific societies and developers. News results are leads, not verified corporate disclosures.
- Company monitoring: curated public news queries for major cell-therapy developers. These are news signals, not verified company disclosures or complete product pipelines.

## Company and pipeline interpretation
Company news and ClinicalTrials.gov sponsor records are linked through the company field where the source provides a sponsor. The current database is an evidence feed, not yet a normalized company/product/pipeline registry. Product-to-trial relationships must be verified before being presented as definitive.

## Regulatory sources
FDA CBER approved product list: https://www.fda.gov/vaccines-blood-biologics/cellular-gene-therapy-products/approved-cellular-and-gene-therapy-products
FDA Purple Book: https://purplebooksearch.fda.gov/
The FDA collector stores product name and manufacturer as regulatory records. The source page does not consistently provide approval dates in the product table, so no date is inferred.

EMA PMS Public API: https://api.pms.ema.europa.eu/public/v1/swagger
The EMA public API currently requires registered client credentials and exposes a limited public dataset. EMA API ingestion is not enabled until credentials and the applicable terms are configured. The EMA API is not a complete ATMP clinical pipeline source.

## Patent integrations
USPTO Open Data Portal ingestion remains optional and requires `USPTO_ODP_API_KEY`. Patent-related press coverage remains classified as news, not verified patent records.
EPO OPS and WIPO PATENTSCOPE are not bulk-ingested until licensing and terms for the intended use are confirmed.

## Scheduled collection
GitHub Actions runs collection every six hours and can be started manually. The run includes topic classification, global radar ingestion and a ranked daily briefing snapshot. Configure repository secret `DATABASE_URL`. A missing optional provider credential must not block the other collectors.

## Intelligence modules
- `collectors/taxonomy.py` tags CAR-T, TCR-T, TIL, NK/NKT, MSC, iPSC, HSC/HSPC, Treg, gamma-delta T, dendritic-cell, EV/exosome and manufacturing topics. Classification is discovery support, not clinical validation.
- `collectors/global_radar.py` expands monitoring to regulators, academic centres, societies and industry signals; Google News RSS is treated as discovery-only and original links are retained.
- `collectors/trial_monitor.py` snapshots trial records and records observed changes after the baseline run. It cannot reconstruct earlier history.
- `collectors/daily_briefing.py` ranks the latest indexed records and persists the daily snapshot in `daily_briefings`.

## Data quality
- Original source URLs are retained.
- Duplicate URLs are ignored by the database unique constraint.
- Each source is isolated so one upstream outage does not stop ingestion.
- Source category describes provenance, not clinical validity or regulatory endorsement.
- Machine translations should be checked against original sources before scientific use.

## Local collection
```bash
pip install -r collectors/requirements.txt
cd collectors
DATABASE_URL='postgresql://...' python run_all.py
```
