# PCELL Disease Intelligence Pages

## Scope
- Adds bilingual server-rendered disease reference pages at /[lang]/diseases/[diseaseId].
- Retrieves disease identity and description from the Open Targets GraphQL API.
- Adds source provenance and clear scientific caveats.
- Links disease rows in existing Open Targets target pages to their disease detail pages.

## Data integrity
- Disease identifiers are validated before being sent to the API.
- Pages show only fields returned by the source; absent descriptions are explicitly labeled unavailable.
- Open Targets disease records and target-disease associations are reference evidence, not diagnoses, causal proof or treatment-effect estimates.
- Pages revalidate every six hours and require no local disease database or API key.

## Deployment
This is a draft PR. No production deployment or merge is performed.
