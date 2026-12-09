# Company Pipeline Intelligence

## Purpose

The company pipeline view is an evidence browser over public clinical-trial registry records currently indexed by PCELL. It is not a verified product portfolio, investment recommendation, or complete view of a sponsor's development activity.

## Data path

1. Published news_items rows with source_type = clinical_trial hold the registry record and parsed fields.
2. story_entity_links connects a source record to an organization entity and stores the evidence field, value, and confidence used for that link.
3. Company detail pages request the general evidence feed and the clinical-trial subset independently. The dedicated trial query is capped at 200 rows per organization.
4. The UI presents the registry's original URL and the available linkage provenance.

If the entity-link query cannot be used, the reader falls back to the legacy case-insensitive news_items.company match. Legacy matches do not have entity-link provenance and should be interpreted accordingly.

## Field semantics

| Field | Interpretation |
| --- | --- |
| trial_phase | Phase text parsed from the registry; missing values remain unknown. |
| trial_status | Registry status at the time the source record was collected. It may become stale. |
| study_type | Study design/type text as indexed. |
| enrollment_count | Registry enrollment target, not necessarily actual enrollment. |
| start_date / completion_date | Registry dates; completion may be estimated. |
| conditions | Indications/conditions listed in the registry. |
| interventions | Registry intervention labels, not normalized product identities. |
| countries | Countries represented in the indexed record. |
| results_available | Registry results-availability flag; not an independent appraisal of results. |
| source_confidence | Collector-level confidence metadata, not clinical evidence certainty. |
| evidence_field / evidence_value | Field/value used by the entity-linking process. |
| link_confidence | Confidence label attached to the organization-record link; not proof of legal ownership. |

## Intervention landscape

The intervention landscape groups exact, case-insensitive intervention strings across the loaded trial records. It deliberately does not merge similar labels, map synonyms, or infer that the sponsor owns the intervention. A registry intervention can be a drug, biologic, procedure, device, or combination regimen.

## Comparison export

Company comparison CSV exports only the indexed-coverage metrics visible in the comparison table. It is not a market-share dataset. Cells are quoted and formula-leading values are neutralized to reduce spreadsheet formula-injection risk. The UTF-8 BOM supports common spreadsheet import workflows.

## Known limitations

- Coverage is bounded by the upstream sources, collection cadence, parsing quality, publication status, and query limits.
- A 200-row limit means a company with more indexed trial records may have a truncated page-level view.
- Registry sponsor attribution does not establish product ownership, licensing, or contractual relationships.
- A company/entity link may be incorrect or incomplete; review the displayed provenance and original registry record.
- Missing fields are not inferred.
- Registry status and dates can change after collection. PCELL does not claim real-time registry synchronization unless a current collection timestamp is explicitly displayed.
- Trial record counts are not evidence of clinical success, scientific superiority, commercial readiness, or the full development pipeline.

## Operational boundaries

This feature changes application code only. It does not execute collectors, write to Preview or Production databases, apply migrations, deploy to Production, or merge the pull request.

## Registry field completeness

The company pipeline snapshot reports average field completeness across ten selected registry fields: phase, status, study type, enrollment target, start date, completion date, conditions, interventions, countries, and results availability. A value counts as reported when it is present; explicit numeric zero and boolean false are treated as reported values. The percentage is the arithmetic mean of per-record populated-field percentages for the records loaded on that company page.

This is a metadata-presence indicator only. It does not assess source authority, data accuracy, clinical-trial quality, evidence certainty, or whether the underlying study is complete. It inherits the page's bounded record coverage and should not be compared across organizations without considering coverage differences.
