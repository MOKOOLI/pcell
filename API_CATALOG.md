# PCELL API & Data Provider Catalog

This catalog distinguishes live request-time APIs, indexed collector feeds, credential-gated providers, and sources that are only catalogued. A source is not called "connected" merely because its homepage is listed.

## Strict scope

PCELL indexes direct evidence for **cell therapy and gene therapy only**. Cell-free extracellular-vesicle/exosome products, organoid-only research, generic biotechnology and general life-science activity are excluded unless the record independently contains explicit cell-therapy or gene-therapy evidence. Organization registries are discovery aids; a registry match alone never qualifies an institution as a CGT partner.

## Live request-time APIs

| PCELL route | Providers | Purpose | Evidence boundary |
|---|---|---|---|
| `/api/targets/{ensemblId}` | Open Targets Platform | Target–disease associations and target evidence | Association evidence is not clinical validation |
| `/api/genes/{symbolOrGeneId}` | NCBI Gene E-utilities | Human gene identity, nomenclature, genomic context | Use the NCBI record and assembly metadata for genomic interpretation |
| `/api/proteins/{geneSymbol}` | UniProtKB reviewed entries | Protein function, sequence, domains, subcellular location and GO cross-references | Reviewed protein record; not a druggability verdict |
| `/api/pathways/{geneSymbol}` | Reactome Content Service + UniProt mapping | Curated human pathway membership | Pathway membership is not proof of therapeutic actionability |
| `/api/structures/{geneSymbol}` | RCSB PDB Search API + Data API + UniProt mapping | Experimental structures and computed models, method, resolution and sequence coverage | A model or partial structure is not proof of native full-length conformation or epitope accessibility |
| `/api/trials` | PCELL ClinicalTrials.gov indexed records | Trial search, status, outcomes, collaborators and change history | Registry metadata; history starts when PCELL monitoring begins |
| `/api/literature?q=...` | Europe PMC, OpenAlex, Crossref | Federated publication discovery with DOI deduplication | Discovery metadata; not critical appraisal |
| OpenAlex Awards collector | OpenAlex Awards API | Research funders and awarded CGT grants, including amount, award period, recipient and provenance | Requires a free verified `OPENALEX_API_KEY`; awarded grants are not open calls; source records are aggregated and must be checked against funders |
| `/api/funding?q=...` | NIH RePORTER, Europe PMC GRIST, Grants.gov indexed records | Awarded research records plus separately labelled open notices | NIH/GRIST are awarded-grant records, not open calls |
| `/api/grants` | Grants.gov indexed records | Search the locally indexed official opportunity notices | Availability depends on a successful collector sync |
| `/api/investors` | PCELL indexed financing records and `investor-mention:` evidence tags | Searchable investor directory with mention counts, linked companies and cited evidence | Mention counts are not confirmed deal counts or current investment mandates |
| `/api/sources` | PCELL source registry and health history | Provider status, access mode, last check and observed entries | "Catalogued", "reachable" and "connected" are distinct states |

| `/api/organizations?q=...` | Research Organization Registry (ROR) v2 | Global research organization search, identifiers, country, types and websites | Organization identity only; not product or approval verification |
| `/api/gene-ontology?q=...` | EMBL-EBI QuickGO / Gene Ontology | Search curated biological process, molecular function and cellular component terms | Ontology annotation is not clinical efficacy evidence |
| `POST /api/pathway-analysis` | Reactome Analysis Service | Submit a gene/protein list for pathway over-representation analysis | Computational enrichment is hypothesis-generating, not causal or clinical proof |

| `/api/sec-edgar/{cik}` | U.S. SEC EDGAR Submissions API | Public-company identity, ticker/exchange metadata and recent material filings | Requires `SEC_EDGAR_USER_AGENT` with application name and monitored contact email; issuer disclosures are not independent clinical verification |
| `/api/ema-medicines?q=...` | EMA Product Management Service (PMS) Public API, FHIR R5 | Search public human medicinal product definitions by name or XEVMPD identifier | Requires EMA OAuth2 client credentials; curated public data only, with exclusions including manufacturer information and nullified products |

## Collector and discovery sources already present in the repository

- ClinicalTrials.gov API v2.
- European Commission CORDIS Data Extraction API for EU-funded CGT project discovery. It supports the authenticated asynchronous API (`CORDIS_API_KEY`), a short-lived official S3 export URL (`CORDIS_EXTRACTION_URL`), or a repository-local ZIP supplied through the manual Preview workflow input (`CORDIS_EXTRACTION_FILE`).
- NCBI PubMed E-utilities and Europe PMC REST, including the free Europe PMC researcher-discovery fallback.
- EURAXESS official Jobs RSS (`https://euraxess.ec.europa.eu/job-feed`): direct-CGT-filtered job and doctoral discovery leads; all imported records remain pending editorial review until the original vacancy, eligibility and deadline are checked.
- bioRxiv and medRxiv feeds/APIs.
- Crossref and OpenAlex metadata discovery.
- FDA CBER licensed cellular and gene-therapy product listing.
- Grants.gov Applicant REST API.
- FundingData financing rounds and capital-event API, including cited company descriptions/websites, named and lead investors, round stage/instrument, disclosed amounts, company geography, sector and corroborating-source metadata where returned.
- USPTO Open Data Portal.
- EPO Open Patent Services.
- Curated regulator, society, research-centre, company and industry discovery feeds.
- Trial snapshot monitoring and field-level change events.

## Researcher and career discovery

- EURAXESS Jobs RSS is a public official feed and does not require an API key. PCELL filters entries for direct cell/gene-therapy evidence, preserves the original listing URL and feed provenance, and stores discoveries in the opportunity editorial queue. It is not a complete global job index and does not automatically publish or independently verify eligibility, deadline, or employment terms.
- Europe PMC and PubMed are free bibliographic fallback providers for researcher discovery. Results are publication-evidence leads, not identity, current-affiliation, or employment verification. OpenAlex remains the preferred bibliometric provider when configured and available.

## Credential-gated providers

| Provider | Required secret | Role |
|---|---|---|
| EMA PMS Public API | `EMA_PMS_CLIENT_ID`, `EMA_PMS_CLIENT_SECRET`, `EMA_PMS_TOKEN_URL` | OAuth2 access to public human medicinal product data; token URL is supplied during EMA registration |
| FundingData | `FUNDINGDATA_API_KEY` | Financing rounds, named investors and capital-event discovery |
| USPTO ODP | `USPTO_ODP_API_KEY` | US patent application records |
| EPO OPS | `EPO_OPS_CONSUMER_KEY`, `EPO_OPS_CONSUMER_SECRET` | International patent bibliographic records and family data |
| CORDIS | `CORDIS_API_KEY` (optional when using an official export) | European Commission project extraction; alternatives are the short-lived `CORDIS_EXTRACTION_URL` secret or manual `cordis_archive_path` workflow input. Local archive paths must resolve inside the repository. |

Secrets must be configured in the GitHub/Vercel environment by the repository owner. They must never be committed to source control or exposed through a public API.

## Additional WHO ICTRP data providers (not necessarily Primary Registries)

WHO's current data-provider list also includes the Netherlands' **Overview of Medical Research (OMON)**. OMON is catalogued separately from the WHO Primary Registry list: it is an official data provider to ICTRP, and its records include former NTR, ToetsingOnline, the Research Portal and public CTIS data. PCELL links the official OMON portal but does not claim a validated API or bulk-ingestion permission.

The WHO ICTRP web service has separate partner approval and access conditions. WHO states that service access may involve cost, and its conditions restrict charging third parties accessing the data. PCELL must obtain written clarification that its intended public, sponsored intelligence model is permitted before pursuing this service. Until then, use official registry links and individually licensed sources only.

## Global primary clinical-trial registry network

PCELL catalogs the WHO-recognized primary registries below as discovery destinations. These entries are deliberately marked **catalogued/manual-only** until an official machine-readable interface, licensing terms, authentication requirements and permitted reuse are verified. They are not represented as connected ingestion pipelines.

- Australia / New Zealand — ANZCTR
- Brazil — ReBEC
- China — ChiCTR and ITMCTR
- South Korea — CRiS
- European Union — CTIS and legacy EU-CTR / EudraCT
- India — CTRI
- Cuba — RPCEC
- Germany — DRKS
- Iran — IRCT
- United Kingdom / international — ISRCTN
- Japan — jRCT
- Lebanon — LBCTR
- Thailand — TCTR
- Pan-Africa — PACTR
- Peru — REPEC
- Sri Lanka — SLCTR

WHO ICTRP aggregates records from its network but is not itself a primary registry. Its JSON/XML web service is offered under separate partner conditions for research use and may involve cost; PCELL does not claim open API access or automated ingestion. National registry records may overlap with ClinicalTrials.gov or one another, so any future connector must deduplicate by registry identifier and cross-registry links without discarding original IDs.

## Catalogued but not represented as automated API integrations

- WHO ICTRP and the Iranian IRCT registry: registry portals are catalogued; a stable supported automated data interface still needs separate validation and permission review.
- EMA PMS Public API: a request-time FHIR R5 route is implemented; live access remains credential-gated until EMA registration credentials are configured. CTIS trial data remains portal-based and is not represented as API-connected.\n- PMDA: official regulatory portal is catalogued; product-specific structured API coverage is not yet asserted.
- WIPO PATENTSCOPE: manual research only in the current implementation.
- A catalogue entry is not a successful data connection.

## Collection safety

The scheduled Preview workflow (`collect.yml`) writes only to the explicitly isolated Preview database and requires `PCELL_PREVIEW_DB_ISOLATED=true`, `PCELL_PREVIEW_DATABASE_URL` and `PCELL_PREVIEW_MIGRATION_DATABASE_URL`. Production collection is a separate workflow (`collect-production.yml`) with a separate GitHub `production` environment, separate runtime and migration database roles, structural checks that reject the Preview branch, and the independent `PCELL_PRODUCTION_COLLECTOR_ENABLED=true` variable. Scheduled Production runs execute only when that variable is enabled; manual Production runs additionally require the explicit `confirm_production` input. Do not remove these safeguards or point Preview collectors at Production. A successful Vercel deployment does not mean collectors have populated the database; verify the relevant GitHub Actions run and source-health records.

## Next high-value integrations

1. Gene Ontology and Reactome Analysis Service: richer functional annotations and gene-set pathway enrichment.
2. FDA openFDA and EMA PMS: regulatory and safety context, with region, access and product-type limitations clearly labelled.
3. EU Clinical Trials Information System (CTIS) and validated national registries: expand beyond ClinicalTrials.gov.
4. Company primary disclosures and regulatory filings (SEC EDGAR for public issuers); private-company and venture-round coverage still requires a licensed or carefully cited provider.
5. ROR and OpenAlex institution/funder graph: normalize organizations and connect grants, publications and clinical research.

## Operating principles

- Preserve original provider URLs, source names, retrieval timestamps and identifiers.
- Deduplicate by stable identifiers (DOI, NCT ID, accession, patent publication/application ID) without conflating different identifier types.
- Distinguish open funding calls from historical awards.
- Distinguish a discovery lead from a primary-source verified disclosure.
- Show provider errors and partial availability rather than silently presenting empty results as a complete global search.
- Do not infer investor mandates, eligibility, approval status or clinical efficacy from keyword matches.


## Official video and webinar feeds

| Source | Access | Authentication | PCELL use |
|---|---|---|---|
| ASGCT public YouTube channel | YouTube Atom channel RSS | None | Public conference recordings, webinars and educational videos |
| ISSCR public YouTube channel | YouTube Atom channel RSS | None | Public stem-cell research talks and educational videos |
| ESGCT public YouTube channel | YouTube Atom channel RSS | None | Public gene/cell therapy e-seminars and conference recordings |

The video collector stores links and metadata only; it does not download or re-host media. Only public CGT-relevant recordings are published.


## Investment and grant classification

The investment and deal radar intentionally excludes records tagged as `event-type:grant-award` from corporate financing, M&A, partnership and licensing signals. Awarded grants remain visible in the separate funder / research-funding evidence area. Investor-mention tags on grant-award records are excluded from the investor directory to reduce false investor attribution. Counts are based on indexed, published evidence and are not verified transaction totals.
