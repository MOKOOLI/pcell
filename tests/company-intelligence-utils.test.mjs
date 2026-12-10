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
