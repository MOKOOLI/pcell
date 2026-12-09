# Contributing to PCELL

Thank you for helping improve PCELL, a global cell-therapy intelligence platform. Contributions are welcome across scientific data quality, source coverage, clinical-trial monitoring, company intelligence, accessibility, security and documentation.

## 30 ways to contribute

### Scientific and source intelligence
1. Add a reputable public source for cell-therapy research or regulatory updates, with its official URL and access terms.
2. Improve source metadata so readers can distinguish primary sources, bibliographic indexes and discovery leads.
3. Add a source-specific parser with fixtures captured from public example records.
4. Improve PubMed query coverage for a clearly defined cell-therapy modality.
5. Improve Europe PMC query coverage while documenting query scope and limitations.
6. Add coverage for an official regulator's cell or gene therapy announcements.
7. Add a research-institution feed after checking its publication and reuse terms.
8. Add source freshness reporting based only on recorded timestamps.
9. Improve duplicate detection while preserving original source URLs.
10. Add tests for malformed, incomplete or changed upstream source payloads.

### Clinical-trial intelligence
11. Improve ClinicalTrials.gov API field mapping with source-backed examples.
12. Add tests for unusual trial statuses and status transitions.
13. Improve normalization of conditions, interventions, phases or country labels without merging distinct source terms.
14. Improve trial-history event explanations so observed changes are not presented as clinical conclusions.
15. Add data-quality checks for missing or inconsistent registry fields.
16. Improve trial search, filtering or accessible keyboard interaction.
17. Add export formats with safe spreadsheet-cell handling and clear provenance.
18. Improve documentation of registry coverage limits and historical backfill constraints.

### Company and therapeutic-asset intelligence
19. Improve company entity matching with explainable evidence and human review.
20. Add an evidence-backed company alias with its source and review rationale.
21. Improve company pipeline views without treating a lead sponsor as proof of product ownership.
22. Add explicit relationship evidence for developer, sponsor, licensee, partner or acquired-asset claims.
23. Improve intervention landscape grouping while retaining the original registry labels.
24. Add a company dossier field only when its source and interpretation are documented.

### Product quality, security and community
25. Improve Persian or English translations while preserving scientific meaning.
26. Improve mobile layout, accessibility, contrast or screen-reader labels.
27. Add unit or regression tests for a reported bug.
28. Improve API security, authorization checks or input validation with regression tests.
29. Improve setup, deployment or troubleshooting documentation without exposing secrets.
30. Review an open change and provide reproducible feedback, test results or a focused code review.

## How to contribute

1. Open an issue describing the problem, proposed change and relevant source or reproduction steps.
2. For scientific or factual changes, include the original source URL, access date where relevant, and a short note explaining what the source does and does not establish.
3. Create a focused branch and keep the change small enough to review.
4. Add or update tests for behavior changes and data parsers.
5. Run the relevant checks locally and report the exact commands and outcomes.
6. Open a pull request describing the user impact, data provenance, limitations and any operational requirements.

## Evidence and safety principles

- Never fabricate trial records, company relationships, citations, contributors, usage metrics or collection results.
- A trial sponsor is not necessarily the owner or developer of every listed intervention.
- A news item or discovery lead is not a verified company announcement.
- Do not infer clinical efficacy, safety or regulatory approval from registry metadata alone.
- Preserve original source links and distinguish source-provided facts from PCELL interpretations.
- Do not commit credentials, tokens, patient data or other confidential information.
- Do not run collectors, write to databases, execute migrations or deploy to production as part of a contribution unless the repository maintainers explicitly authorize it.
- Label sponsored material clearly; sponsorship must not influence evidence classification or scientific conclusions.

## Pull request checklist

- [ ] The change has a clear scope and user benefit.
- [ ] Source URLs and evidence limitations are documented where applicable.
- [ ] Tests are added or updated for behavior changes.
- [ ] No secrets or confidential data are included.
- [ ] Relevant lint, type-check and test commands have been run.
- [ ] Operational effects (database writes, collection, migrations or deployment) are stated explicitly.
