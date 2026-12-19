# PCELL Unified Platform Review

Review date: 2026-12-19  
Repository: `MOKOOLI/pcell`

## Product decision

PCELL should be operated as one connected cell and gene therapy intelligence workspace, not as a collection of disconnected pages. The existing routes, APIs and collectors are reused wherever possible. New navigation entries must point to real routes; no page or provider is described as fully operational unless ingestion, freshness and production checks support that claim.

## Unified product domains

| Domain | Existing PCELL surface | Current maturity boundary |
|---|---|---|
| Global overview and cross-domain search | `/[lang]/intelligence`, `/[lang]/cgt` | Search and overview foundation exists; breadth depends on indexed records and DB availability. |
| Clinical trials and international registries | `/atlas`, `/pipeline`, `/registries`, `/trial-intelligence`, `/alerts` | ClinicalTrials.gov-backed core; international registry cataloguing must not be confused with ingestion. |
| Scientific literature, evidence and education | `/literature`, `/evidence`, `/breakthroughs`, `/academy` | Europe PMC/OpenAlex/Crossref discovery and evidence-link foundations; discovery is not critical appraisal. |
| Gene, target, protein, pathway and structure | `/molecular` hub; detail routes `/genes/[geneSymbol]`, `/targets/[ensemblId]`, `/proteins/[geneSymbol]`, `/pathways/[geneSymbol]`, `/structures/[geneSymbol]` | NCBI Gene/Open Targets/UniProt/Reactome and structural context; the working entry point is the molecular hub, not nonexistent category index pages. Biological association is not clinical validation. |
| Disease intelligence | `/diseases` | Disease-area discovery and links to existing molecular and clinical workspaces; no diagnostic or treatment recommendation. |
| Gene delivery and modalities | `/delivery`, `/molecular`, `/pipeline` | Indexed-record classification; modality and vector labels require conservative normalization and review. |
| Products and regulatory decisions | `/products`, `/safety` | Selected FDA/EMA/other regulator sources; jurisdiction and source coverage vary. |
| Safety intelligence | `/safety` | Regulatory and indexed safety signals; not a comprehensive pharmacovigilance database. |
| Companies and therapeutic pipelines | `/companies`, `/competitive-intelligence`, `/products` | Public-evidence profiles and trial-linked pipeline; entity links and product ownership need provenance. |
| Investors, funding and transactions | `/investors` (canonical redirect to `/investments`), `/investments`, `/funding` | Public investor/deal/funding evidence; leads are not verified mandates or completed transactions. |
| Grants and opportunities | `/grants`, `/opportunities` | Historical awards must remain distinct from open calls; eligibility and deadlines require source validation. |
| Patents and technology transfer | `/patents`, `/intelligence?type=patent`, `/collaborations` | USPTO/EPO ingestion is credential- and run-dependent; patent discovery is not legal novelty or FTO advice. |
| Manufacturing, GMP and CMC | `/manufacturing` | Indexed signals only; not a GMP audit, facility qualification or validated CDMO directory. |
| Events and conferences | `/events`, `/live`, `/videos` | Official events and community submissions; event status, registration and replay links need validation. |
| Scientists and organizations | `/scientists`, `/organizations`, `/connect` | Directory and collaboration foundations; profiles and affiliations may be incomplete. |
| Partnerships and licensing | `/collaborations`, `/collaborate`, `/connect` | Public announcements and user-submitted opportunities require review; terms are not inferred. |
| Alerts and briefings | `/alerts`, `/briefing`, `/newsletter` | Local watchlist and editorial/newsletter foundations; cross-device and outbound delivery must be tested separately. |
| Source health and developer access | `/sources`, `/api` | Source registry and API documentation; catalogued, reachable, connected and data-producing are separate states. |
| Sponsorship and sustainability | `/sponsorship` | Sponsorship surface exists; commercial inventory and metrics should be based on actual traffic and consent. |

## Navigation integration

The primary navigation groups the ecosystem into:
1. Research & evidence
2. Clinical development
3. Industry & market
4. Monitoring & partnerships

The research group exposes gene, disease, target, pathway, protein and molecular-structure routes. The industry group exposes investor profiles as well as financing and deal intelligence. The CGT hub is the canonical coverage map linking the major domains.

## Data trust rules

- Every record should retain source name, canonical source URL, source record identifier and relevant publication/retrieval/update timestamps.
- Provider catalogue presence, endpoint reachability, successful parsing, inserted records and fresh production data are different states.
- A grant award is not an open funding call.
- A press release or trial registry record is not regulatory approval.
- A registry sponsor is not proof of product ownership or licensing.
- A patent publication is not a granted patent, legal opinion, novelty assessment or freedom-to-operate conclusion.
- Missing values remain unknown; do not infer them from keyword matches.
- Search and AI-generated summaries must preserve links to primary evidence and disclose data limitations.

## Release gates for each domain

A domain may be promoted from partial to live only after:
- The upstream source and terms are documented.
- Collection or live retrieval succeeds and parsing is tested.
- Deduplication and relevance tests pass.
- Production records can be inspected with source provenance.
- A last-updated timestamp and source-health state are visible.
- Empty, unavailable and stale states are clearly distinguished.
- Typecheck, unit tests, collector tests and production smoke checks pass.

## Current blockers / items requiring separate validation

- USPTO and EPO automated patent coverage depends on credentials and successful collection runs.
- Some international trial registries are catalogued but are not confirmed as ingestion sources.
- Regulatory and safety coverage is jurisdiction-limited and should not be represented as exhaustive.
- Manufacturing/CMC is currently signal discovery, not a verified CDMO/GMP capability registry.
- Investor and partnership records need entity-level verification and source links.
- Browser-local alerts are not equivalent to synchronized email or push notifications.
- A citation-first AI assistant requires a dedicated retrieval, citation and safety layer; the existing evidence graph/search foundation is not itself a deployed conversational assistant.
- Production data availability and Neon quota/compute health must be checked before publishing live counts.

## Cost and operational guardrails

Prefer public/free official APIs and bounded incremental collection. Cache successful reads, avoid repeatedly transferring large result sets, and keep optional credentialed providers safely disabled when keys are absent. Do not start paid compute, add paid services, run production migrations or launch large collectors without explicit authorization.

## Success definition

PCELL is complete when its visible domains are backed by verified data flows, reliable source health, transparent evidence provenance, usable bilingual navigation, responsive UI and passing production smoke checks—not merely when every route exists.
