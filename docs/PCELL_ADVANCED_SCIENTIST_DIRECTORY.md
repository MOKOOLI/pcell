# PCELL Advanced Scientist Directory

## Scope
This increment adds bilingual, responsive search and filtering to the existing verified public scientist directory.

- Search matches display name, professional headline, institution, country, biography, ORCID, and existing expertise tags.
- An expertise selector is populated from the verified profiles currently returned by the directory.
- Result counts update as the user searches or filters.
- Only profiles already marked `visibility='public'` and `verification_status='verified'` are supplied to the directory.
- Existing profile messaging controls and external profile links are preserved.
- Search runs in the browser against the directory's existing capped result set (currently up to 200 profiles); it does not expose private or pending profiles.

## Current data boundary
The current `pcell_scientist_profiles` schema stores display name, headline, institution, country, biography, expertise tags, ORCID, website, Google Scholar and LinkedIn links. It does not yet have structured fields for employment history, laboratory techniques, publication records, researcher identifiers beyond ORCID, or collaboration interests. This change deliberately does not fabricate those fields or add an unreviewed migration.

A later schema increment can add structured researcher IDs (e.g. Scopus Author ID / ResearcherID), publication references, career history, laboratory skills, therapeutic modalities and collaboration interests, with editorial review and explicit profile-owner consent.

## Deployment
This is a draft stacked PR based on the member notification work. No merge, production migration, or deployment is performed by this change.
