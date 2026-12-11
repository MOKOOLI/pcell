# Patent intelligence ingestion

## Current implementation

PCELL's USPTO Open Data Portal collector is an optional primary-registry discovery
provider. It searches invention-title fields for cell-therapy-related terms and
stores candidates as `source_type=patent`. Every candidate remains subject to
editorial review; discovery does not establish novelty, validity, ownership, grant
status, freedom to operate, or legal scope.

The collector requires the GitHub Actions secret
`USPTO_ODP_API_KEY`. If it is absent, the collector logs a safe skip and does not
fail the rest of the pipeline. The Global News Radar workflow passes this optional
secret only to the isolated Preview collector process. Never put API keys in code,
logs, commits, or database fields.

Official API onboarding and documentation:
- https://data.uspto.gov/apis/getting-started
- https://data.uspto.gov/swagger/index.html

## Identity and provenance rules

- `patent_application_number` stores the application identifier.
- `patent_publication_number` stores the published application identifier when supplied.
- `patent_number` stores only an actual granted patent number. A publication identifier belongs in `patent_publication_number` and is never used as a substitute grant number.
- `patent_filing_date` stores the filing date. It is not copied into `published_at`.
- `patent_applicant` stores the applicant name as returned by USPTO.
- The official Patent Center application URL is preferred when an application number exists.
- A Google Patents URL is only constructed from an actual patent/publication identifier, never from an application number.
- Modality tags are conservative title-keyword hints, not legal or scientific classifications.


## Applicant, inventor, assignee, and current-owner semantics

These roles are not interchangeable and must never be collapsed into a generic
"company" or "owner" field:

- **Applicant**: the person or organization identified in the application record
  as applying for the patent. This is the role currently extracted into
  `patent_applicant` by the USPTO/EPO collectors.
- **Inventor**: the natural person(s) credited with inventing the subject matter.
  Inventorship does not by itself establish ownership or applicant status.
- **Assignee / recorded proprietor**: a party identified by a registry record as
  holding rights through an assignment or other recorded transaction. The exact
  term and legal effect vary by jurisdiction and source.
- **Current owner**: a conclusion that requires reviewing the relevant legal
  events and chain of title through the date of assessment. A single applicant
  or assignee field is not sufficient to establish this.
- **Licensee**: a party granted specified rights under a licence. A licence is
  not an assignment and does not automatically make the licensee the owner.

### Evidence model for any future rights data

Any future assignment or licence feature must retain source-level evidence and
avoid overwriting the original application record. At minimum, each event should
carry:

- jurisdiction and patent/application/publication identifier;
- event type (for example, assignment, reassignment, security interest, licence
  where the source actually discloses it, or correction);
- assignor and assignee exactly as named by the source;
- execution/effective date and registry-recorded/recorded date as separate values
  when both are supplied;
- source authority, source URL, retrieval timestamp, and source document/reference;
- raw source wording or a preserved source excerpt, plus parsing/version metadata;
- review state and reviewer/audit history for any normalized organization link.

Do not infer a transfer merely because the applicant name changes between
documents, because two organizations have similar names, or because an entity
alias is approved. Do not infer a licence from a partnership, collaboration,
trial sponsorship, press release, or patent co-applicant record.

### Current product boundary

The current PCELL patent schema stores application, publication, grant,
applicant, and family identifiers/dates. It does **not** provide a complete
assignment-event ledger, verified chain of title, current-owner determination,
or licence registry. The company-intelligence classifier therefore labels a
patent-to-organization link as **patent applicant attribution** when the
evidence field is `patent_applicant`, and explicitly states that current
ownership, assignment, legal status, and product rights require separate
verification.

Until an authoritative rights event is available and reviewed, UI labels must
remain "Applicant" or "Applicant attribution" rather than "Owner" or "Current
owner". An absent event is not evidence that no transfer or licence exists.

## Operational requirements

The schema changes are additive and are applied by the collector migration runner.
Do not run migrations or the collector against Production. Preview execution must
be explicitly authorized and must use `PCELL_PREVIEW_DATABASE_URL` only.

A configured API key is not evidence of successful ingestion. Verify a successful
API response, parsed application count, inserted row count, and resulting Preview
records before describing the source as operational.

## Known limitations

- Search is limited to the configured title queries and first 50 results per term;
  this is not exhaustive patent landscape coverage.
- Current collector does not yet retrieve full patent families, claims, citations,
  legal events, assignments, international equivalents, or prosecution histories.
- EPO OPS has an optional credentialed bibliographic collector, but its credentials
  and successful ingestion have not yet been confirmed. WIPO PATENTSCOPE remains
  manual-only; it is not an automated ingestion pipeline.
- Duplicate applications are collapsed within each run; database URL conflict
  handling prevents duplicate inserts for an identical canonical application URL.
- Modality matching is keyword-based and needs human review.


## EPO Open Patent Services

The optional EPO OPS collector uses the official REST interface and OAuth2 client credentials. Configure GitHub Actions secrets `EPO_OPS_CONSUMER_KEY` and `EPO_OPS_CONSUMER_SECRET` to enable it. Without both values it safely skips. It searches the title-or-abstract index with bounded queries and a maximum 100-result range per query; this is not exhaustive coverage. Applicant names are extracted only from the structured applicants element, not from inventor names. Search requests are paced at least 6.2 seconds apart to remain below EPO's published general guideline of ten searches per minute per IP. EPO offers a free non-paying tier up to 4 GB per week, subject to registration, terms, and fair-use limits.

Official references:
- https://www.epo.org/en/searching-for-patents/data/web-services/ops
- https://www.epo.org/en/service-support/ordering/fair-use

## WIPO PATENTSCOPE

PCELL does not scrape or automatically query the public PATENTSCOPE interface. WIPO's current terms prohibit automated queries, scraping, and bulk acquisition. PATENTSCOPE remains a manual research destination only. Programmatic PCT data products require separate WIPO arrangements and may be paid.

Official references:
- https://www.wipo.int/en/web/patentscope/data/terms_patentscope
- https://www.wipo.int/en/web/patentscope/data/index
