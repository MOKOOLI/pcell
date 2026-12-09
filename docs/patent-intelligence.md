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
- `patent_number` stores the granted patent number when supplied, otherwise the publication number.
- `patent_filing_date` stores the filing date. It is not copied into `published_at`.
- `patent_applicant` stores the applicant name as returned by USPTO.
- The official Patent Center application URL is preferred when an application number exists.
- A Google Patents URL is only constructed from an actual patent/publication identifier, never from an application number.
- Modality tags are conservative title-keyword hints, not legal or scientific classifications.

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
- EPO OPS and WIPO PATENTSCOPE are currently catalogued health-check endpoints,
  not confirmed ingestion pipelines.
- Duplicate applications are collapsed within each run; database URL conflict
  handling prevents duplicate inserts for an identical canonical application URL.
- Modality matching is keyword-based and needs human review.
