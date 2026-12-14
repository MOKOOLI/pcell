# PCELL Cell & Gene Therapy Intelligence — Integrated Product Plan

## Product outcome
PCELL is the source-aware intelligence workspace for the global cell and gene therapy ecosystem. It serves researchers, clinicians, developers, manufacturers, investors and funding teams with traceable evidence and actionable discovery.

## Product domains and acceptance criteria

| Domain | Required coverage | Acceptance criteria |
|---|---|---|
| Clinical intelligence | Global trial registries, phase, status, endpoints, outcomes, sponsor, collaborators, sites and changes | Registry and update timestamp visible; identifiers preserved; no false global-completeness claim |
| Gene therapy | AAV, lentiviral/retroviral, non-viral delivery, in-vivo/ex-vivo, CRISPR and other editing modalities | Modality, vector/cargo, target, indication, developer, stage, source and evidence type normalized |
| Cell therapy | CAR-T, TCR-T, TIL, NK, MSC, iPSC, HSC and other engineered/non-engineered modalities | Product/platform, autologous/allogeneic, target, indication, stage and source traceable |
| Research intelligence | PubMed/Europe PMC, preprints, Crossref/OpenAlex, pathways, targets and structures | DOI/PMID deduplication; publication date and source link; discovery separated from appraisal |
| Regulatory & products | FDA/CBER, EMA, MHRA, PMDA, TGA and validated national sources | Jurisdiction, product, indication, decision date, label/source URL and update timestamp |
| Safety | Regulator safety communications, product labels, trial adverse events and long-term follow-up | Preserve event definition, severity, population, product, source and reporting period; never infer causality |
| Manufacturing & CMC | GMP facilities, CDMOs, process development, analytical methods, potency, release testing, scale-up and supply chain | Facility/service claims tied to primary evidence; capability and certification dates retained |
| Patents | USPTO, EPO OPS, WIPO where access permits; families, claims, applicants and linked trials/products | Application/publication/grant identifiers distinct; family type and jurisdiction explicit |
| Companies & pipelines | Developers, sponsors, products, modality, indications, stages, partnerships and milestones | Entity resolution with confidence; primary-source evidence and observed-at timestamps |
| Capital & investors | Financing rounds, named investors, M&A, licensing and strategic partnerships | Amount/currency/date/round/parties only when sourced; discovery leads visibly unverified |
| Funding | Open calls, deadlines, eligibility, awards and funders | Open opportunities distinct from historical awards; eligibility not inferred from keywords |
| Personalization | Saved topics, entities, modalities, indications, geography and alerts | Authenticated per-user storage, consent, delivery status and unsubscribe controls |
| Knowledge graph | Gene → protein → pathway → disease → target → therapy → trial → patent → company → investor | Stable entity identifiers, typed edges, source citations, timestamps and confidence |
| AI research assistant | Cross-domain Q&A, comparison, summaries and watchlist briefings | Every factual answer cites source, date, evidence class and limitations; no unsupported clinical recommendations |

## Cross-cutting data contract
Every normalized record should carry, where available:
- source name, source URL, source record ID, retrieved timestamp, publication timestamp and update timestamp
- record type, evidence type, verification status, confidence and jurisdiction
- modality, vector or cell platform, target, indication and development stage
- raw payload hash or immutable source snapshot reference for auditability

Never treat provider cataloguing as connection, endpoint reachability as parsed ingestion, a funding award as an open call, a press release as regulatory approval, or a keyword match as verified company/investor activity.

## Delivery sequence
1. Reliability foundation: initialize and seed source registry; provider/collector run visibility; stale-data indicators; retry/backoff; idempotent ingestion; entity/DOI/registry deduplication; query relevance tests.
2. Gene-therapy expansion: curated modality/vector taxonomy; NCBI/Ensembl gene references; UniProt targets; trial and publication joins; primary-source product/developer links.
3. Regulatory and safety: official product approvals, labels and safety notices with jurisdiction-specific coverage.
4. Manufacturing/CMC: verified CDMO/facility directory and structured process/capability evidence.
5. Capital and funding: normalize investors, rounds, transactions, grants and eligibility/deadlines; keep licensed providers credential-gated.
6. Knowledge graph and personalization: typed relationships, saved watchlists and alerts with user-level authorization.
7. AI assistant and benchmarking: citation-first retrieval, confidence boundaries, cross-company/platform comparisons and transparent methodology.

## Current implementation boundary
The /[lang]/cgt hub is a navigation and coverage layer, not a claim that every domain is already fully ingested. It labels modules as live foundation, partial/verify or planned integration. Existing routes and provider catalogs remain the source of truth for actual integration status. Update module status only when the corresponding API, ingestion, freshness and production checks pass.

## Release gates
- Unit tests for normalization, deduplication, relevance and source status.
- API contract tests for available/unavailable/partial-provider cases.
- Preview build, TypeScript checks and security tests.
- Production smoke tests for representative records in each released domain.
- Source freshness and ingestion health visible to users.
- No production claim based solely on a merged PR or successful build.
