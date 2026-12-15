# PCELL trial publication references

## Purpose
Expose publication references explicitly listed in ClinicalTrials.gov study records on PCELL disease and target discovery pages.

## Data path
- Search endpoint: ClinicalTrials.gov API v2 `/studies`.
- Requested reference fields: `ReferencePMID` and `ReferenceCitation`.
- Response path: `protocolSection.referencesModule.references[]`.
- PMID links resolve to the corresponding PubMed record.
- A DOI link is shown only when a DOI string is explicitly present in the registry citation text and passes the DOI-pattern extraction. No DOI is inferred from a title.

## Interpretation
These are registry-listed citations, not proof that the paper reports trial results. The registry reference type is not currently exposed in the UI, so the UI labels them as references rather than results publications. Missing references do not imply that no related publication exists.

## Limits
- The discovery search returns at most eight recently updated trial matches per term.
- Up to twelve references are displayed per trial.
- Results are cached for six hours.
- No database migration, API key, paid service or environment variable is required.
- PCELL links to source PubMed/DOI records; it does not claim that a citation has been independently validated.
