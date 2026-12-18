# PCELL — Global Cell Therapy Intelligence

Bilingual intelligence platform for cell-therapy research, clinical trials, regulatory milestones, patents, company developments and investment discovery leads.

## API coverage

See [API_CATALOG.md](API_CATALOG.md) for the live routes, provider coverage, credential requirements, collection safety boundaries and next integrations. The catalog separates live request-time APIs from indexed collector data and sources that are only catalogued.

## Six product pillars
1. **Global intelligence radar** — regulator, institution, society, manufacturing and industry discovery feeds. RSS results are leads, not verified disclosures.
2. **Clinical trial intelligence** — ClinicalTrials.gov API v2 structured metadata, repeatable snapshots and field-level observed change events.
3. **Scientific intelligence** — PubMed and Europe PMC literature discovery. Index records and abstracts are evidence pointers, not independent critical appraisal.
4. **Company and investment radar** — sponsor/manufacturer-linked records plus a separate discovery feed for financing, M&A and partnership leads. Entity matching and financial facts require primary-source confirmation.
5. **Personalized intelligence** — daily ranked briefing foundation. Per-user saved preferences and private delivery require an authenticated user model and an approved delivery provider; they are not represented as active until configured.
6. **PCELL Pro / enterprise** — sponsorship information is available. Paid subscriptions, organization workspaces, SSO, billing and entitlement enforcement require an identity and payment integration and are not enabled by the public information pages alone.

## Automated sources
- PubMed and Europe PMC: biomedical literature, abstracts and free researcher-discovery fallback.
- EURAXESS official Jobs RSS: CGT-relevant research vacancies and doctoral leads, filtered by direct CGT evidence and held for editorial review before publication.
- ClinicalTrials.gov API v2: study status, phase, enrollment, conditions, interventions, sponsor, dates, countries and results availability.
- US FDA CBER: official list of licensed cellular and gene therapy products.
- bioRxiv, medRxiv and selected news feeds: preprints and industry developments.
- Global News Radar: discovery feeds for regulators (FDA, EMA, MHRA, PMDA, TGA), universities, research centres, scientific societies and developers.
- Investment radar: discovery-only queries for funding, financing, M&A and strategic partnerships.
- Grants.gov Applicant REST API: public search and detail endpoints for cell/gene-therapy-relevant US funding opportunities; records link back to the official notice and are stored as discovery records, not eligibility determinations.

## Clinical-trial monitoring
- The collector stores structured metadata including NCT ID, overall status, study type, phase, enrollment, raw and normalized date precision, conditions, interventions, countries, results availability, structured primary/secondary outcomes and registry-reported collaborators. Lead sponsor and collaborators remain distinct.
- The monitor stores a JSON snapshot and emits a field-level event when observed fields change. Missing optional outcome/collaborator arrays do not erase previously observed values or create false deletion events. The bilingual Trial Outcome Intelligence page and read-only `/api/trials` endpoint expose published records, outcomes, collaborators and field-change history.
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
- **Global News Radar** is configured to run daily at 03:17 UTC (`17 3 * * *`). GitHub scheduled workflows run from the repository's default branch. The job is gated by the repository variable `PCELL_PREVIEW_DB_ISOLATED == 'true'` and reads only the `PCELL_PREVIEW_DATABASE_URL` secret; it refuses to proceed when the Preview database configuration is missing.
- **General collector workflow** (`.github/workflows/collect.yml`) supports manual dispatch, collector/migration-triggered pushes to `main`, and a daily Preview refresh at 02:17 UTC (`17 2 * * *`). The Preview isolation gate and restricted database credentials remain mandatory.
- **Read-only coverage audit** (`.github/workflows/coverage-audit.yml`) supports manual dispatch and verifies the approved Preview endpoint before running.
- These safeguards are intended to prevent accidental Production writes. A configured schedule does not guarantee that a future run will succeed, and no collection is represented as active unless the required isolation variable and secret are configured.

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

## Project collaboration

- **Project partner & collaborator:** [fatemengh79@gmail.com](mailto:fatemengh79@gmail.com)

### Grants.gov attribution

This product uses the Grants.gov API but is not endorsed or certified by the U.S. Department of Health and Human Services. Grants.gov opportunity information is presented with links to the official notice; applicants must verify eligibility, deadlines, and award terms in the original notice.

## CGT opportunity editorial review

- Apply the latest `db/migrations/20261217_01_pcell_cgt_opportunities.sql`, `20261217_02_eu_funding_tenders_provenance.sql` and `20261217_03_opportunity_editorial_review.sql` migrations to the target Neon database. The collector migration runner also creates and upgrades these tables.
- Set `PCELL_OPPORTUNITY_REVIEW_TOKEN` to a long, unique secret in the Vercel environment used by the deployment. Never commit the real value to Git.
- Open `/fa/editorial/opportunities` or `/en/editorial/opportunities`, enter the token and load the pending queue. The token is held in page memory only and is not persisted in browser storage.
- Only token-authorized editors can see submitter contact details or approve/reject records. Public opportunity endpoints expose only published records.


## Scientist profile verification

- Public submissions are stored as private, pending profiles and are not indexed or shown in the public directory before editorial approval.
- Set `PCELL_SCIENTIST_REVIEW_TOKEN` to a unique secret in Vercel Production. For backward compatibility, the review API can fall back to `PCELL_OPPORTUNITY_REVIEW_TOKEN`; a dedicated scientist token is recommended.
- Open `/fa/editorial/scientists` or `/en/editorial/scientists`, enter the token and load the queue. The token is held in page memory only.
- Approval makes the profile public and verified; rejection keeps it private. The moderation API requires a Bearer token and does not trust a client-supplied role header.
- Verify identity and public research evidence before approval. An ORCID string or self-reported affiliation alone is not proof of identity.


## Production editorial access configuration

The editorial workspace is intentionally private. The Next.js proxy protects all `/fa/editorial/*` and `/en/editorial/*` pages, `/api/editorial/*` moderation routes, entity-alias review and newsletter campaign administration with HTTP Basic Auth.

- In Vercel Project → Settings → Environment Variables, create `PCELL_EDITORIAL_USERS` for **Production** as a JSON array. Each entry must include `username`, a unique `password` of at least 16 characters, and `role` set to `admin` or `editor`.
- Example shape only (never use this placeholder as a real password): `[{"username":"pcell-owner","password":"<your-unique-random-password>","role":"admin"}]`.
- The legacy pair `PCELL_EDITORIAL_USER` and `PCELL_EDITORIAL_PASSWORD` remains supported, but `PCELL_EDITORIAL_USERS` is recommended for multiple accounts and role separation.
- Set separate Production-only Bearer secrets `PCELL_SCIENTIST_REVIEW_TOKEN` and `PCELL_OPPORTUNITY_REVIEW_TOKEN` for their respective moderation queues. Keep these different from the Basic Auth password.
- If Basic Auth is missing or malformed, the proxy fails closed with HTTP 503; an anonymous or forged role-header request must never receive editorial data.
- After adding or rotating secrets, redeploy Production. Never commit actual credentials or send them in public issues or pull requests.
