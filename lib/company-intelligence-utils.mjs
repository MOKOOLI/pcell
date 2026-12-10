const CONFIDENCE_LEVELS = new Set(["high", "medium", "low"]);

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function classifyCompanyEvidenceLink(record = {}) {
  const sourceType = clean(record.source_type).toLowerCase();
  const evidenceField = clean(record.evidence_field).toLowerCase();
  const confidenceRaw = clean(record.link_confidence).toLowerCase();
  const confidence = CONFIDENCE_LEVELS.has(confidenceRaw) ? confidenceRaw : "unknown";

  let relationship = "record_association";
  let interpretation = "The record is associated with this organization in the indexed dataset; the nature of the relationship is not established.";

  if (sourceType === "clinical_trial" && /lead.?sponsor|sponsor/.test(evidenceField)) {
    relationship = "registry_sponsor_attribution";
    interpretation = "The registry attributes the organization as sponsor; this does not establish product ownership, licensing, or commercial rights.";
  } else if (sourceType === "patent" && /applicant/.test(evidenceField)) {
    relationship = "patent_applicant_attribution";
    interpretation = "The patent record names the organization as applicant; current ownership, assignment, legal status, and product rights require separate verification.";
  } else if (sourceType === "clinical_trial") {
    relationship = "clinical_trial_record_association";
    interpretation = "A clinical-trial record is linked to the organization, but sponsor or collaborator status is not established by the available link field.";
  } else if (sourceType === "patent") {
    relationship = "patent_record_association";
    interpretation = "A patent record is linked to the organization, but applicant identity or current ownership is not established by the available link field.";
  } else if (sourceType === "company" || sourceType === "news") {
    relationship = "company_news_attribution";
    interpretation = "A company/news record is attributed to the organization; this does not independently verify the claims in the record.";
  }

  const needsReview = confidence === "low" || confidence === "unknown" || !evidenceField;
  return {
    relationship,
    confidence,
    evidenceField: evidenceField || null,
    evidenceValue: clean(record.evidence_value) || null,
    needsReview,
    interpretation,
  };
}

export function summarizeCompanyEvidenceLinks(records = []) {
  const relationships = {};
  const confidence = { high: 0, medium: 0, low: 0, unknown: 0 };
  let needsReview = 0;

  for (const record of records) {
    const link = classifyCompanyEvidenceLink(record);
    relationships[link.relationship] = (relationships[link.relationship] ?? 0) + 1;
    confidence[link.confidence] += 1;
    if (link.needsReview) needsReview += 1;
  }

  return {
    total: records.length,
    relationships,
    confidence,
    needsReview,
    caveat: "Evidence-link classification is not proof of ownership, licensing, partnership, clinical success, or current legal status.",
  };
}
