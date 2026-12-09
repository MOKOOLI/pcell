# PCELL — Global Cell Therapy Intelligence

Bilingual intelligence platform for cell-therapy research, clinical trials, regulatory milestones, patents, company developments and investment discovery leads.

## Six product pillars
1. **Global intelligence radar** — regulator, institution, society, manufacturing and industry discovery feeds. RSS results are leads, not verified disclosures.
2. **Clinical trial intelligence** — ClinicalTrials.gov API v2 structured metadata, repeatable snapshots and field-level observed change events.
3. **Scientific intelligence** — PubMed and Europe PMC literature discovery. Index records and abstracts are evidence pointers, not independent critical appraisal.
4. **Company and investment radar** — sponsor/manufacturer-linked records plus a separate discovery feed for financing, M&A and partnership leads. Entity matching and financial facts require primary-source confirmation.
5. **Personalized intelligence** — daily ranked briefing foundation. Per-user saved preferences and private delivery require an authenticated user model and an approved delivery provider; they are not represented as active until configured.
6. **PCELL Pro / enterprise** — sponsorship information is available. Paid subscriptions, organization workspaces, SSO, billing and entitlement enforcement require an identity and payment integration and are not enabled by the public information pages alone.

## Automated sources
- PubMed and Europe PMC: biomedical literature and abstracts.
- ClinicalTrials.gov API v2: study status, phase, enrollment, conditions, interventions, sponsor, dates, countries and results availability.
- US FDA CBER: official list of licensed cellular and gene therapy products.
- bioRxiv, medRxiv and selected news feeds: preprints and industry developments.
- Global News Radar: discovery feeds for regulators (FDA, EMA, MHRA, PMDA, TGA), universities, research centres, scientific societies and developers.
- Investment radar: discovery-only queries for funding, financing, M&A and strategic partnerships.

## Clinical-trial monitoring
- The collector stores structured metadata including NCT ID, overall status, study type, phase, enrollment, start/completion dates, conditions, interventions, countries and results availability.
- The monitor stores a JSON snapshot and emits a field-level event when observed fields change.
- Existing legacy snapshots are upgraded as a new baseline without generating false change events.
- History begins when monitoring is enabled; earlier registry history is not reconstructed.

## Source confidence and interpretation
- primary_registry: data fetched from a primary registry such as ClinicalTrials.gov.
- discovery_lead: a news-feed lead that must be checked against an official company, regulator, journal or filing source.
- primary_index: bibliographic index record; inspect the article/publisher record for scientific appraisal.
- Company names linked from sponsor/manufacturer fields are source-provided associations, not proof of a product pipeline, ownership or causal relationship.
- Financial leads are not verified financing amounts or completed transactions.
- Machine translations should be checked against original sources before scientific use.

## Scheduled collection
The GitHub Actions collector workflow is configured for six-hour intervals and manual dispatch. GitHub scheduled workflows run only from the repository's default branch; this schedule will therefore become active after the workflow is merged into `main`. The workflow intentionally reads only the repository secret `PCELL_PREVIEW_DATABASE_URL` and fails closed when it is missing, so automated collection writes to the isolated Neon Preview database rather than Production. Configure that secret in GitHub Actions settings before enabling the workflow. A successful run is visible in `collector_runs`; schedule configuration alone does not guarantee every future run will succeed.

For local collection, set `DATABASE_URL` to the intended database connection string in your local environment.

## Local collection
```bash
pip install -r collectors/requirements.txt
cd collectors
DATABASE_URL='postgresql://...' python run_all.py
```

## contribution

PCELL welcomes contributions across science, source coverage, clinical-trial intelligence, company evidence, accessibility, security and documentation. The [contribution guide](CONTRIBUTING.md) lists **30 practical ways to contribute**, along with evidence standards, review expectations and a pull-request checklist.

Please do not submit fabricated records, citations, company relationships or project metrics. Preserve original source links and clearly distinguish source facts from interpretation.
