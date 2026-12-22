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
  } else if (sourceType === "clinical_trial" && /collaborator/.test(evidenceField)) {
    relationship = "registry_collaborator_attribution";
    interpretation = "The registry lists the organization as a collaborator; this does not establish sponsorship, product ownership, licensing, or commercial rights.";
  } else if (sourceType === "clinical_trial" && /investigator|overall.?official/.test(evidenceField)) {
    relationship = "trial_investigator_attribution";
    interpretation = "The registry identifies an organization-linked investigator or official; this does not establish sponsor status, product ownership, or commercial rights.";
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


const MILESTONE_TYPES = {
  financing: { label: "financing", tags: ["event-type:financing"] },
  partnership: { label: "partnership", tags: ["event-type:partnership"] },
  merger_acquisition: { label: "merger_acquisition", tags: ["event-type:merger_acquisition"] },
  regulatory: { label: "regulatory", tags: ["event-type:regulatory"] },
  clinical_milestone: { label: "clinical_milestone", tags: ["event-type:clinical_milestone", "event:clinical-readout"] },
  manufacturing: { label: "manufacturing", tags: ["event-type:manufacturing"] },
  patent: { label: "patent", tags: ["event-type:patent"] },
};

export function classifyCompanyMilestone(record = {}) {
  const tags = Array.isArray(record.tags)
    ? record.tags.filter((tag) => typeof tag === "string").map((tag) => tag.trim().toLowerCase())
    : [];
  const sourceType = clean(record.source_type).toLowerCase();
  const evidenceTier = tags.find((tag) => tag.startsWith("evidence-tier:"))?.slice("evidence-tier:".length) || "unknown";
  const confidence = clean(record.source_confidence).toLowerCase() || "unknown";

  const matches = Object.entries(MILESTONE_TYPES)
    .filter(([, config]) => config.tags.some((tag) => tags.includes(tag)))
    .map(([key]) => key);

  let category = matches.length === 1 ? matches[0] : "unclassified";
  if (matches.length > 1) category = "multiple_event_tags";
  if (matches.length === 0 && sourceType === "patent") category = "patent_record";
  if (matches.length === 0 && sourceType === "clinical_trial") category = "clinical_trial_record";

  // A primary-source label means the indexed source is classified as primary;
  // it is not a claim that the event or every statement has been independently verified.
  const primarySourceRecord = evidenceTier === "primary";
  const status = primarySourceRecord
    ? "primary_source_record"
    : evidenceTier === "unknown" || category === "unclassified" || category === "multiple_event_tags"
      ? "needs_review"
      : "reported";

  return {
    category,
    status,
    evidenceTier,
    sourceConfidence: confidence,
    explicitEventTag: matches.length === 1,
    needsReview: status === "needs_review" || matches.length > 1,
    caveat: "Classification describes indexed tags and source metadata; it does not independently verify the event, deal, regulatory decision, clinical outcome, or legal relationship.",
  };
}


const TRIAL_CHANGE_ATTENTION = {
  high: new Set(["status", "results_available", "sponsor"]),
  review: new Set(["phase", "enrollment_count", "completion_date", "start_date"]),
};

export function classifyTrialChangeEvent(event = {}) {
  const fields = typeof event.change_type === "string"
    ? event.change_type.split(",").map((field) => field.trim().toLowerCase()).filter(Boolean)
    : [];
  const highFields = fields.filter((field) => TRIAL_CHANGE_ATTENTION.high.has(field));
  const reviewFields = fields.filter((field) => TRIAL_CHANGE_ATTENTION.review.has(field));
  const attention = highFields.length ? "high" : reviewFields.length ? "review" : "routine";

  return {
    attention,
    fields,
    attentionFields: attention === "high" ? highFields : attention === "review" ? reviewFields : fields,
    label: attention === "high"
      ? "High-attention registry change"
      : attention === "review"
        ? "Review-worthy registry change"
        : "Routine registry metadata change",
    caveat: "Attention level is a monitoring triage aid based on changed registry fields, not a clinical-impact, safety, efficacy, or investment assessment.",
  };
}


export function summarizeCompanyMilestones(records = []) {
  const categories = {};
  const statuses = { primary_source_record: 0, reported: 0, needs_review: 0 };
  let explicitlyTagged = 0;
  for (const record of records) {
    const milestone = classifyCompanyMilestone(record);
    categories[milestone.category] = (categories[milestone.category] ?? 0) + 1;
    statuses[milestone.status] = (statuses[milestone.status] ?? 0) + 1;
    if (milestone.explicitEventTag) explicitlyTagged += 1;
  }
  return {
    total: records.length,
    categories,
    statuses,
    explicitlyTagged,
    caveat: "Counts summarize indexed tags and source metadata; they do not independently verify deals, partnerships, regulatory decisions, clinical outcomes, or legal relationships.",
  };
}


export function companyEvidenceShare(count, total) {
  const numerator = Number(count);
  const denominator = Number(total);
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0 || numerator < 0) return null;
  return Math.round((numerator / denominator) * 1000) / 10;
}


const THERAPY_TECHNOLOGIES = [
  { key: "CAR-T", aliases: ["car-t", "car t", "chimeric antigen receptor"] },
  { key: "TCR-T", aliases: ["tcr-t", "tcr t", "t-cell receptor engineered", "engineered t-cell receptor"] },
  { key: "NK", aliases: ["nk cell", "nk-cell", "natural killer cell", "natural killer cells"] },
  { key: "MSC", aliases: ["msc", "mesenchymal stromal cell", "mesenchymal stem cell"] },
  { key: "iPSC", aliases: ["ipsc", "induced pluripotent stem cell"] },
];

function containsTechnologyTerm(text, term) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
  return new RegExp("(^|[^a-z0-9])" + escaped + "([^a-z0-9]|$)", "i").test(text);
}

export function classifyTherapyTechnology(record = {}) {
  const tags = Array.isArray(record.tags)
    ? record.tags.filter((tag) => typeof tag === "string").map((tag) => tag.trim().toLowerCase())
    : [];
  const textFields = [
    ["title", record.title_en ?? record.title],
    ["summary", record.summary_en ?? record.summary],
    ["interventions", Array.isArray(record.interventions) ? record.interventions.join(" ") : ""],
  ].filter(([, value]) => typeof value === "string" && value.trim());
  const searchableText = textFields.map(([, value]) => value).join(" ").toLowerCase();
  const matches = [];
  for (const technology of THERAPY_TECHNOLOGIES) {
    const explicitTag = tags.includes("technology:" + technology.key.toLowerCase()) || tags.includes("tech:" + technology.key.toLowerCase());
    const matchedFields = textFields
      .filter(([, value]) => technology.aliases.some((alias) => containsTechnologyTerm(value, alias)))
      .map(([field]) => field);
    if (explicitTag || matchedFields.length) {
      matches.push({
        technology: technology.key,
        evidence: explicitTag ? "explicit_tag" : "text_mention",
        matchedFields,
        reviewRequired: !explicitTag,
      });
    }
  }
  return {
    matches,
    classification: matches.length === 0 ? "no_detected_mention" : matches.length === 1 ? "single_technology_mention" : "multiple_technology_mentions",
    caveat: "Technology labels are detected from explicit tags or text mentions in indexed fields; they do not establish the investigational product's identity, mechanism, clinical validation, or company ownership.",
  };
}

export function summarizeTherapyTechnology(records = []) {
  const technologies = Object.fromEntries(THERAPY_TECHNOLOGIES.map(({ key }) => [key, { records: 0, explicitTagRecords: 0, textMentionRecords: 0, reviewRequired: 0 }]));
  let recordsWithMentions = 0;
  let recordsNeedingReview = 0;
  for (const record of records) {
    const result = classifyTherapyTechnology(record);
    if (result.matches.length) recordsWithMentions += 1;
    if (result.matches.some((match) => match.reviewRequired)) recordsNeedingReview += 1;
    for (const match of result.matches) {
      const bucket = technologies[match.technology];
      bucket.records += 1;
      if (match.evidence === "explicit_tag") bucket.explicitTagRecords += 1;
      if (match.evidence === "text_mention") bucket.textMentionRecords += 1;
      if (match.reviewRequired) bucket.reviewRequired += 1;
    }
  }
  return {
    totalRecords: records.length,
    recordsWithMentions,
    recordsNeedingReview,
    technologies,
    caveat: "Counts are record-level technology mentions, not unique products, validated pipelines, clinical outcomes, or market share.",
  };
}


const TRIAL_CHANGE_CATEGORIES = {
  status: new Set(["status"]),
  enrollment: new Set(["enrollment_count", "enrollment_type"]),
  timeline: new Set(["start_date", "start_date_raw", "completion_date", "completion_date_raw", "primary_completion_date", "primary_completion_date_raw"]),
  outcomes: new Set(["primary_outcomes", "secondary_outcomes"]),
  collaboration: new Set(["collaborators"]),
  interventions: new Set(["interventions"]),
  geography: new Set(["countries"]),
  results_availability: new Set(["results_available"]),
  trial_design: new Set(["phase", "study_type", "conditions"]),
  record_metadata: new Set(["title", "summary", "sponsor"]),
};

export function groupTrialChangeFields(fields = []) {
  const groups = {};
  for (const rawField of fields) {
    const field = typeof rawField === "string" ? rawField.trim().toLowerCase() : "";
    if (!field) continue;
    const entry = Object.entries(TRIAL_CHANGE_CATEGORIES).find(([, members]) => members.has(field));
    const category = entry ? entry[0] : "other";
    if (!groups[category]) groups[category] = [];
    groups[category].push(field);
  }
  return groups;
}


/** Return true only when the organization-entity schema is absent, not for quota or network failures. */
export function isMissingEntitySchemaError(error) {
  if (!error || typeof error !== "object") return false;
  const code = typeof error.code === "string" ? error.code : "";
  if (code === "42P01" || code === "42703") return true;
  const message = typeof error.message === "string" ? error.message : "";
  return /relation\s+["']?(?:intelligence_entities|story_entity_links)["']?\s+does not exist/i.test(message)
    || /column\s+["']?[^"']+["']?\s+does not exist/i.test(message);
}
