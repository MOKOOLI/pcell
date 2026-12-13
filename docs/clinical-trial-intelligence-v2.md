# Clinical Trial Intelligence v2 — implementation brief

**Status:** proposed implementation contract  
**Branch:** `feat/clinical-trial-intelligence-v2`  
**Source of truth:** ClinicalTrials.gov API v2  
**Scope:** additive improvements to the existing trial collector and monitoring model. Do not replace the current collector or rewrite existing production data.

## Product outcome

Turn registry snapshots into explainable, reviewable signals about cell-therapy clinical development. The system must distinguish registry facts, computed indicators, and editorial interpretation. It must never present a computed signal as a clinical conclusion or investment recommendation.

## Supported therapy taxonomy

Normalize interventions into configurable tags while retaining the exact source-reported intervention text:

- CAR-T
- TCR-T
- NK / CAR-NK
- MSC
- iPSC-derived cell therapy
- HSC / hematopoietic cell therapy
- TIL
- Other / unclassified

A tag is a discovery aid, not proof that a study belongs to a specific modality. Store the matching rule/version and allow uncertain matches to remain unclassified for review.

## Required study record

Retain the raw source payload or a durable source reference, and normalize these fields when supplied:

- NCT identifier and canonical registry URL
- brief title, official title, brief summary
- overall status and study type
- phase (including early-phase and not-applicable values without coercion)
- sponsor and collaborators, preserving source-reported roles
- conditions and interventions, preserving original strings
- enrollment value and enrollment type (anticipated / actual)
- study start, primary completion, and study completion dates, including date precision where available
- locations/countries and recruitment-site count where available
- primary outcome measures and secondary outcome measures
- results-posted / results-available indicator and first-posted / last-update dates
- source fetch time, source last-update time, API version, and collector version

Missing values must remain null/unknown. Do not infer a completed study from a past completion date.

## Change-event contract

Compare normalized snapshots by NCT ID. Emit an event only when a monitored field changes; initial ingestion and legacy baseline upgrades must not create synthetic change events.

Event fields:

- stable event ID
- NCT ID
- field path
- old value and new value (bounded and safely serialized)
- observed-at timestamp
- source-reported last-update date
- source URL
- collector version
- event classification and classification-rule version

Classifications:

1. **Recruitment:** overall status changes, including recruiting, not-yet-recruiting, active-not-recruiting, suspended, terminated, withdrawn, completed, and unknown.
2. **Timeline:** start, primary completion, or completion date changes.
3. **Enrollment:** enrollment value or enrollment type changes.
4. **Design:** phase, study type, conditions, interventions, or outcome measures change.
5. **Results:** results availability or results-posting dates change.
6. **Sponsor:** lead sponsor or collaborator list changes.
7. **Geography:** location/country list changes.

A single registry update may produce multiple field-level events. Deduplicate repeated observations of the same change. Preserve the raw before/after values for auditability.

## Explainable signal layer

Compute transparent indicators from observed facts; do not call them predictions:

- **Recruitment transition:** status changed since prior snapshot.
- **Timeline revision:** completion or primary-completion date moved earlier/later.
- **Enrollment revision:** numeric and percentage change only when both values are valid and comparable; never compare anticipated with actual as if equivalent.
- **Results posted:** registry now reports results availability.
- **New geography:** one or more countries/locations newly appear in the source record.
- **Sponsor change:** source-reported lead sponsor changed.

Every indicator must link to its triggering event(s), expose the observation date, and display a short explanation. Do not generate a composite success score, trial-quality score, efficacy ranking, or investment score in this phase.

## Data quality and safety rules

- Validate NCT identifiers and canonicalize registry URLs.
- Preserve source wording alongside normalized values.
- Keep source-reported facts separate from derived tags and editorial notes.
- Treat registry data as self-reported registry information, not independent verification.
- Handle partial API responses and pagination; never mark a study absent merely because one request failed.
- Record fetch failures and retry metadata without overwriting the last successful snapshot.
- Use idempotent upserts and deterministic event deduplication.
- Bound payload sizes and avoid logging secrets or full sensitive request headers.
- Escape source text at render time; never treat registry text as executable markup.
- Do not infer patient-level outcomes, efficacy, safety, or regulatory approval from registry status.

## Dashboard requirements

A trial detail view should show:

1. Source identity and last checked time.
2. Current registry facts with unknown values clearly labeled.
3. A chronological change timeline with field-level before/after values.
4. Therapy tags with confidence/review state and original intervention text.
5. Direct link to the ClinicalTrials.gov record.
6. Clear labels for source facts versus computed indicators.

Filters should include modality, recruitment status, phase, country, sponsor, results availability, and last observed change. Filters must operate on normalized fields and preserve a way to inspect the original source record.

## API and implementation boundaries

Keep the existing data model and routes as the compatibility baseline. Before adding migrations or endpoints:

1. Inspect current schema, collector, route handlers, and UI consumers.
2. Map existing column names to this contract; reuse compatible fields.
3. Add only missing fields/tables with additive, reversible migrations.
4. Keep collection read/write access separate from editorial review actions.
5. Do not automatically merge entity aliases or sponsor identities based only on fuzzy matching.
6. Add pure unit tests for normalization, comparison, classification, and deduplication before wiring database writes.

Suggested internal modules (adapt to the repository's actual conventions):
- `clinical-trials/normalize`
- `clinical-trials/compare-snapshots`
- `clinical-trials/classify-events`
- `clinical-trials/therapy-taxonomy`

## Acceptance criteria

- Re-fetching an unchanged study creates zero new change events.
- First ingestion creates a baseline and zero change events.
- A legacy record upgraded to the new snapshot format creates a baseline and zero false events.
- A real status change creates exactly one recruitment event.
- A timeline change records old and new date values without inventing date precision.
- An enrollment change is classified correctly and does not compare incompatible enrollment types.
- Multiple changed fields create separate, traceable events.
- Replayed collector input is idempotent.
- API failure leaves the last successful snapshot intact.
- Every dashboard signal can be traced to a source field and observation.
- Existing collector tests and security tests remain green.

## Delivery sequence

- [ ] Inventory current schema, collector, routes, and dashboard consumers.
- [ ] Write mapping from current implementation to this contract.
- [ ] Add normalization and taxonomy unit tests.
- [ ] Add deterministic snapshot-diff and event-classification tests.
- [ ] Implement additive persistence changes only where required.
- [ ] Integrate collector with idempotent event writes.
- [ ] Expose timeline and filters in the UI.
- [ ] Run full CI and verify Preview isolation before any deployment.

## Non-goals for this iteration

No efficacy prediction, patient recruitment advice, automated sponsor ownership claims, financial transaction verification, or autonomous clinical conclusions. No Production database migration or write is authorized by this brief.
