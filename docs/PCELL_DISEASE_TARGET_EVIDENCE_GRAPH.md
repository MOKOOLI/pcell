# PCELL disease-to-target evidence links

## What the page displays

Disease intelligence pages now request the first 15 target associations from Open Targets Platform 26.12. Each result includes:
- The target's Ensembl identifier, approved symbol and approved name when available.
- The aggregate association score returned by Open Targets.
- The per-datasource scores returned for that association.
- An internal link to the corresponding PCELL target-intelligence page.
- A link to the original Open Targets disease record.

## Interpretation and limits

The aggregate score is an evidence aggregation score, not a probability of disease, a causal estimate, a clinical recommendation, or a treatment-efficacy measure. Datasource scores are shown as reported by the provider. A source score does not independently establish that a target is clinically actionable.

ClinicalTrials.gov and literature results elsewhere on the disease page remain text-search discovery leads unless an exact registry identifier or publication identifier is verified by the dedicated matcher.

## API compatibility

The Open Targets clients use the 26.12 GraphQL endpoint:
`https://api.platform.opentargets.org/api/v4/graphql`

The disease association query uses the 26.12 `sort` argument syntax. The older 26.09 API is scheduled for deactivation on 1 February 2027; avoid introducing new calls to the legacy endpoint.

## Operational notes

- Public API; no API key or new environment variable.
- Six-hour Next.js revalidation.
- First 15 results only; the count field reports the provider's total association count.
- No database migration or paid service.
