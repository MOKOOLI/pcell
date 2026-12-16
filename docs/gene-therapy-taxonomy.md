# PCELL gene-therapy taxonomy and trial discovery

## Purpose

Extend the existing precision-oriented cell-therapy classifier so PCELL can discover gene-therapy studies independently of cell-therapy terminology. The classifier is a retrieval and tagging aid, not a clinical, regulatory, efficacy, or causality assessment.

## Covered gene-therapy concepts

- Broad gene therapy / genetic medicine
- AAV, lentiviral, retroviral, and adenoviral vectors
- Non-viral gene delivery
- CRISPR, base editing, prime editing, and other genome-editing approaches
- Gene replacement / augmentation
- Gene silencing / RNA interference

A record may receive multiple technology tags. PCELL separates three discovery classes: cell therapy, gene therapy/vector delivery, and gene editing. CRISPR/base/prime/genome-editing-only records receive a `gene-editing` class rather than being automatically labelled gene therapy. A gene-only record is not labelled as cell therapy. Combined engineered-cell, vector and editing approaches may receive multiple classes.

## Research, trials and industry discovery

- ClinicalTrials.gov: broadens trial discovery across gene therapy, vectors and genome-editing terms, while the precision classifier remains the indexing gate.
- PubMed and Europe PMC: expands recent literature queries and tags papers with explicit technology and cell/gene class matches found in title or abstract.
- Global Radar: adds gene-therapy platform, gene-editing and financing discovery queries. Google News remains a discovery aggregator; its records are not treated as primary evidence.
- Grants.gov, NIH RePORTER and Europe PMC GRIST: expands public grant-opportunity and awarded-research searches to AAV, CRISPR and genome editing. Open calls remain distinct from already-awarded grants.
- CORDIS and FundingData: expands European project and cited investment discovery to gene therapy, vectors and genome editing. FundingData remains an aggregator and cited publisher links are preserved.

## ClinicalTrials.gov discovery

The existing ClinicalTrials.gov query gains gene-therapy and vector/editing search terms. The collector retains its existing bounded pagination and then applies the precision classifier before saving records. Query retrieval is not treated as proof that a study is a gene-therapy trial; the classifier's terms and original registry record remain inspectable.

## Data quality boundaries

- Preserve the original NCT identifier, registry URL, status, phase, sponsor, country and update date.
- Technology tags are explicit text matches and may need editorial review.
- A zero count means no matching currently indexed record, not no global activity.
- No new API key, paid service, database migration, secret, or production write is introduced.
