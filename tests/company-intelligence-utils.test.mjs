import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyCompanyEvidenceLink,
  summarizeCompanyEvidenceLinks,
} from "../lib/company-intelligence-utils.mjs";

test("classifies a trial sponsor attribution without implying product ownership", () => {
  const result = classifyCompanyEvidenceLink({
    source_type: "clinical_trial",
    evidence_field: "lead_sponsor",
    evidence_value: "Example Biotech",
    link_confidence: "high",
  });
  assert.equal(result.relationship, "registry_sponsor_attribution");
  assert.equal(result.confidence, "high");
  assert.equal(result.needsReview, false);
  assert.match(result.interpretation, /does not establish product ownership/);
});

test("classifies patent applicant attribution separately from current ownership", () => {
  const result = classifyCompanyEvidenceLink({
    source_type: "patent",
    evidence_field: "applicant",
    link_confidence: "medium",
  });
  assert.equal(result.relationship, "patent_applicant_attribution");
  assert.match(result.interpretation, /current ownership/);
});

test("distinguishes registry collaborator and investigator attributions from sponsorship", () => {
  const collaborator = classifyCompanyEvidenceLink({
    source_type: "clinical_trial", evidence_field: "collaborators", link_confidence: "high",
  });
  assert.equal(collaborator.relationship, "registry_collaborator_attribution");
  assert.match(collaborator.interpretation, /does not establish sponsorship/);
  const investigator = classifyCompanyEvidenceLink({
    source_type: "clinical_trial", evidence_field: "overall_official", link_confidence: "medium",
  });
  assert.equal(investigator.relationship, "trial_investigator_attribution");
  assert.match(investigator.interpretation, /does not establish sponsor status/);
});

test("recognizes investigator role fields without implying sponsor status", () => {
  const result = classifyCompanyEvidenceLink({
    source_type: "clinical_trial",
    evidence_field: "investigator",
    link_confidence: "medium",
  });
  assert.equal(result.relationship, "trial_investigator_attribution");
  assert.match(result.interpretation, /does not establish sponsor status/);
});
test("recognizes common investigator role variants without promoting them to sponsor attribution", () => {
  for (const evidence_field of ["principal_investigator", "co-investigator", "investigators"]) {
    const result = classifyCompanyEvidenceLink({
      source_type: "clinical_trial",
      evidence_field,
      link_confidence: "medium",
    });
    assert.equal(result.relationship, "trial_investigator_attribution", evidence_field);
    assert.match(result.interpretation, /does not establish sponsor status/);
  }
});

test("does not promote unrelated trial contact fields to investigator attribution", () => {
  const result = classifyCompanyEvidenceLink({
    source_type: "clinical_trial",
    evidence_field: "study_contact",
    link_confidence: "medium",
  });
  assert.equal(result.relationship, "clinical_trial_record_association");
});

test("does not infer sponsor or applicant from source type alone", () => {
  assert.equal(
    classifyCompanyEvidenceLink({ source_type: "clinical_trial" }).relationship,
    "clinical_trial_record_association",
  );
  assert.equal(
    classifyCompanyEvidenceLink({ source_type: "patent" }).relationship,
    "patent_record_association",
  );
});

test("unknown confidence and missing provenance require review", () => {
  const result = classifyCompanyEvidenceLink({
    source_type: "news",
    link_confidence: "unverified",
  });
  assert.equal(result.confidence, "unknown");
  assert.equal(result.needsReview, true);
});

test("summarizes relationship and confidence counts deterministically", () => {
  const summary = summarizeCompanyEvidenceLinks([
    { source_type: "clinical_trial", evidence_field: "lead_sponsor", link_confidence: "high" },
    { source_type: "patent", evidence_field: "applicant", link_confidence: "medium" },
    { source_type: "news" },
  ]);
  assert.equal(summary.total, 3);
  assert.equal(summary.relationships.registry_sponsor_attribution, 1);
  assert.equal(summary.relationships.patent_applicant_attribution, 1);
  assert.equal(summary.confidence.unknown, 1);
  assert.equal(summary.needsReview, 1);
  assert.match(summary.caveat, /not proof of ownership/);
});

test("normalizes whitespace and case in provenance fields", () => {
  const result = classifyCompanyEvidenceLink({
    source_type: "PATENT",
    evidence_field: " Applicant ",
    evidence_value: "  Example Ltd  ",
    link_confidence: "HIGH",
  });
  assert.equal(result.relationship, "patent_applicant_attribution");
  assert.equal(result.evidenceValue, "Example Ltd");
});


import { classifyCompanyMilestone } from "../lib/company-intelligence-utils.mjs";

test("classifies an explicitly tagged financing signal as reported when source is not primary", () => {
  const result = classifyCompanyMilestone({
    tags: ["event-type:financing", "evidence-tier:secondary"],
    source_type: "news",
    source_confidence: "discovery_lead",
  });
  assert.equal(result.category, "financing");
  assert.equal(result.status, "reported");
  assert.equal(result.explicitEventTag, true);
});

test("labels primary-source records without claiming independent event verification", () => {
  const result = classifyCompanyMilestone({
    tags: ["event-type:regulatory", "evidence-tier:primary"],
    source_type: "regulatory",
    source_confidence: "high",
  });
  assert.equal(result.category, "regulatory");
  assert.equal(result.status, "primary_source_record");
  assert.match(result.caveat, /does not independently verify/);
});

test("requires review for ambiguous or absent event tags", () => {
  const ambiguous = classifyCompanyMilestone({
    tags: ["event-type:financing", "event-type:partnership"],
    source_type: "news",
  });
  assert.equal(ambiguous.category, "multiple_event_tags");
  assert.equal(ambiguous.needsReview, true);
  const missing = classifyCompanyMilestone({ source_type: "news" });
  assert.equal(missing.category, "unclassified");
  assert.equal(missing.status, "needs_review");
});

test("does not infer a clinical milestone from clinical-trial record type alone", () => {
  const result = classifyCompanyMilestone({ source_type: "clinical_trial", tags: [] });
  assert.equal(result.category, "clinical_trial_record");
  assert.equal(result.status, "needs_review");
  assert.equal(result.explicitEventTag, false);
});


import { classifyTrialChangeEvent } from "../lib/company-intelligence-utils.mjs";

test("prioritizes registry status and results-availability changes for prompt review", () => {
  const result = classifyTrialChangeEvent({ change_type: "summary, status, results_available" });
  assert.equal(result.attention, "high");
  assert.deepEqual(result.attentionFields, ["status", "results_available"]);
  assert.match(result.caveat, /not a clinical-impact/);
});

test("prioritizes sponsor changes alongside status and newly available results", () => {
  const result = classifyTrialChangeEvent({ change_type: "phase, sponsor, status, results_available" });
  assert.equal(result.attention, "high");
  assert.deepEqual(result.attentionFields, ["sponsor", "status", "results_available"]);
});

test("keeps phase, enrollment and completion changes in the review queue", () => {
  const result = classifyTrialChangeEvent({ change_type: "phase, enrollment_count, completion_date" });
  assert.equal(result.attention, "review");
  assert.equal(result.attentionFields.length, 3);
});

test("keeps other field changes routine and handles unknown fields conservatively", () => {
  const result = classifyTrialChangeEvent({ change_type: "title, conditions, newly_added_field" });
  assert.equal(result.attention, "routine");
  assert.deepEqual(result.fields, ["title", "conditions", "newly_added_field"]);
});

test("handles malformed or empty change records without throwing", () => {
  assert.equal(classifyTrialChangeEvent({}).attention, "routine");
  assert.equal(classifyTrialChangeEvent({ change_type: null }).fields.length, 0);
});


import { summarizeCompanyMilestones } from "../lib/company-intelligence-utils.mjs";

test("summarizes explicitly tagged company milestones separately from records needing review", () => {
  const summary = summarizeCompanyMilestones([
    { source_type: "news", tags: ["event-type:financing", "evidence-tier:secondary"] },
    { source_type: "news", tags: ["event-type:partnership", "evidence-tier:primary"] },
    { source_type: "clinical_trial", tags: [] },
  ]);
  assert.equal(summary.total, 3);
  assert.equal(summary.explicitlyTagged, 2);
  assert.equal(summary.categories.financing, 1);
  assert.equal(summary.categories.partnership, 1);
  assert.equal(summary.categories.clinical_trial_record, 1);
  assert.equal(summary.statuses.reported, 1);
  assert.equal(summary.statuses.primary_source_record, 1);
  assert.equal(summary.statuses.needs_review, 1);
  assert.match(summary.caveat, /do not independently verify deals/);
});


import { companyEvidenceShare } from "../lib/company-intelligence-utils.mjs";

test("calculates evidence mix as a percentage of the company's indexed records", () => {
  assert.equal(companyEvidenceShare(25, 100), 25);
  assert.equal(companyEvidenceShare(1, 3), 33.3);
  assert.equal(companyEvidenceShare(0, 100), 0);
});

test("returns no evidence share when the denominator or counts are invalid", () => {
  assert.equal(companyEvidenceShare(1, 0), null);
  assert.equal(companyEvidenceShare(1, -2), null);
  assert.equal(companyEvidenceShare(-1, 10), null);
  assert.equal(companyEvidenceShare(Number.NaN, 10), null);
  assert.equal(companyEvidenceShare(1, Number.POSITIVE_INFINITY), null);
});


import {
  classifyTherapyTechnology,
  summarizeTherapyTechnology,
} from "../lib/company-intelligence-utils.mjs";

test("detects explicit technology tags separately from text-only mentions", () => {
  const tagged = classifyTherapyTechnology({
    tags: ["technology:car-t"],
    title_en: "Cell therapy update",
  });
  assert.equal(tagged.matches[0].technology, "CAR-T");
  assert.equal(tagged.matches[0].evidence, "explicit_tag");
  assert.equal(tagged.matches[0].reviewRequired, false);

  const mention = classifyTherapyTechnology({
    title_en: "Study of chimeric antigen receptor T cells",
  });
  assert.equal(mention.matches[0].technology, "CAR-T");
  assert.equal(mention.matches[0].evidence, "text_mention");
  assert.equal(mention.matches[0].reviewRequired, true);
});

test("detects the supported therapy modalities only from recorded terms", () => {
  const result = classifyTherapyTechnology({
    title_en: "Natural killer cell and mesenchymal stromal cell study",
    interventions: ["Induced pluripotent stem cell-derived product"],
    summary_en: "Engineered T-cell receptor therapy",
  });
  assert.deepEqual(result.matches.map((item) => item.technology).sort(), ["MSC", "NK", "TCR-T", "iPSC"]);
  assert.equal(result.classification, "multiple_technology_mentions");
  assert.ok(result.matches.every((item) => item.reviewRequired));
});

test("does not infer a modality from generic cell-therapy wording", () => {
  const result = classifyTherapyTechnology({
    title_en: "Cell therapy clinical study",
    summary_en: "A study of immune cells",
  });
  assert.equal(result.matches.length, 0);
  assert.equal(result.classification, "no_detected_mention");
});

test("summarizes technology mentions as record counts with explicit caveats", () => {
  const summary = summarizeTherapyTechnology([
    { tags: ["technology:car-t"] },
    { title_en: "CAR-T and NK cell study" },
    { title_en: "MSC study" },
  ]);
  assert.equal(summary.totalRecords, 3);
  assert.equal(summary.recordsWithMentions, 3);
  assert.equal(summary.technologies["CAR-T"].records, 2);
  assert.equal(summary.technologies["CAR-T"].explicitTagRecords, 1);
  assert.equal(summary.technologies["CAR-T"].textMentionRecords, 1);
  assert.equal(summary.technologies.NK.records, 1);
  assert.equal(summary.recordsNeedingReview, 2);
  assert.match(summary.caveat, /not unique products/);
});


test("recognizes the existing tech taxonomy as explicit modality evidence", () => {
  const result = classifyTherapyTechnology({ tags: ["tech:car-t", "tech:nk"] });
  assert.deepEqual(result.matches.map((item) => item.technology), ["CAR-T", "NK"]);
  assert.ok(result.matches.every((item) => item.evidence === "explicit_tag" && !item.reviewRequired));
});


import { groupTrialChangeFields } from "../lib/company-intelligence-utils.mjs";

test("groups trial change fields into explainable clinical intelligence categories", () => {
  const groups = groupTrialChangeFields([
    "status", "enrollment_count", "completion_date", "primary_outcomes",
    "collaborators", "interventions", "countries", "results_available",
    "phase", "sponsor", "unexpected_field",
  ]);
  assert.deepEqual(groups, {
    status: ["status"],
    enrollment: ["enrollment_count"],
    timeline: ["completion_date"],
    outcomes: ["primary_outcomes"],
    collaboration: ["collaborators"],
    interventions: ["interventions"],
    geography: ["countries"],
    results_availability: ["results_available"],
    trial_design: ["phase"],
    record_metadata: ["sponsor"],
    other: ["unexpected_field"],
  });
});

test("groups raw date fields and ignores empty or malformed field names", () => {
  const groups = groupTrialChangeFields(["start_date_raw", "", null, "primary_completion_date_raw"]);
  assert.deepEqual(groups, { timeline: ["start_date_raw", "primary_completion_date_raw"] });
});


import { isMissingEntitySchemaError } from "../lib/company-intelligence-utils.mjs";

test("uses legacy company query only when the entity schema is missing", () => {
  assert.equal(isMissingEntitySchemaError({ code: "42P01" }), true);
  assert.equal(isMissingEntitySchemaError({ code: "42703" }), true);
  assert.equal(isMissingEntitySchemaError({ message: 'relation "intelligence_entities" does not exist' }), true);
  assert.equal(isMissingEntitySchemaError({ message: 'column "entity_key" does not exist' }), true);
});

test("does not classify quota, connectivity or unrelated errors as missing schema", () => {
  assert.equal(isMissingEntitySchemaError({ status: 402, message: "quota exceeded" }), false);
  assert.equal(isMissingEntitySchemaError({ code: "ECONNRESET", message: "connection reset" }), false);
  assert.equal(isMissingEntitySchemaError(new Error("permission denied")), false);
  assert.equal(isMissingEntitySchemaError(null), false);
});
