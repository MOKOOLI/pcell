# PCELL Clinical trial discovery from disease and target records

This feature adds a live, cached discovery panel to disease and target intelligence pages.

- Disease pages search ClinicalTrials.gov using the disease display name in the registry condition field.
- Target pages search the approved gene/target symbol in the registry intervention field.
- The panel displays registry identifiers, title, status, phase, study type and last update when available.
- Requests are cached for six hours and bounded to eight results.
- The UI explicitly describes these as registry text matches, not validated biological or therapeutic links.
- No database migration, API key, paid service or new environment variable is required.

ClinicalTrials.gov remains the source of truth for each record. Users can open the original study or the full registry search.
