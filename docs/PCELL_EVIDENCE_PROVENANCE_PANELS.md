# PCELL evidence provenance panels

The evidence provenance panel makes the source record and identifier visible on disease, target, and gene intelligence pages.

## Source-of-truth identifiers
- Disease pages show the Open Targets disease identifier and its source record.
- Target pages show the Ensembl target identifier and its Open Targets record.
- Gene pages show the NCBI Gene ID and its NCBI record.

## Discovery versus validated relationships
Literature and ClinicalTrials.gov search results on these pages are discovery leads based on text or registry search. The panel explicitly warns that a textual match does not prove biological causality, therapeutic targeting, or efficacy. Exact publication-to-trial links are handled separately by the PMID/DOI reference matcher.

## Operational notes
- No new API, key, database migration, or environment variable.
- Source URLs use identifiers already resolved by the corresponding authoritative provider.
