# PCELL external-source outage handling

## Scope

Disease and molecular-target reference pages depend on the public Open Targets Platform API. A temporary provider outage, HTTP error, or network failure must not be presented as a missing disease/target record.

## Behavior

- Invalid disease or Ensembl identifiers continue to resolve as not-found routes.
- A valid identifier with no matching source record continues to resolve as not found.
- Upstream HTTP, GraphQL, or network failures render a bilingual source-unavailable state with retry and return navigation.
- The unavailable state explicitly says that the source could not be reached and that this does not mean the record is absent or that the result count is zero.
- No cached or fabricated association values are introduced by this fallback.

## Boundaries

This change affects only presentation of upstream failures on disease and target reference pages. It does not change ClinicalTrials.gov collection, database schemas, environment variables, API credentials, Production data, or deployment configuration.
