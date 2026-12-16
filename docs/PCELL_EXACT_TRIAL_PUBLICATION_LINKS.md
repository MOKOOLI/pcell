# Exact publication-to-trial references

PCELL can display clinical-trial registry records that cite a publication on its DOI detail page.

## Matching method
- The DOI detail page resolves bibliographic metadata through Crossref and Europe PMC.
- The lookup searches ClinicalTrials.gov API v2 using the exact PMID and DOI as query terms.
- A candidate is displayed only after the returned registry record's `referencesModule.references` contains the exact PMID or a DOI parsed from the citation string.
- Text-search results alone are never treated as a relationship.
- Results are cached for six hours and limited to eight displayed registry records.

## Interpretation limits
A registry citation is evidence that the study record lists that publication as a reference. It does not establish that the paper reports trial outcomes, that the trial caused the publication, or that a treatment is effective. Registry search can return only a bounded candidate set; no result means no exact match was found in the retrieved records, not proof that no relationship exists.

## Sources
- ClinicalTrials.gov API v2: https://clinicaltrials.gov/data-about-studies/learn-about-api
- ClinicalTrials.gov Study Data Structure: https://clinicaltrials.gov/data-api/about-api/study-data-structure
