import { isCgtRelevantEvent, isCgtRelevantText } from "./cgt-relevance.mjs";

const CAR_T_PATTERN = /\bcar[\s-]?t\b|chimeric antigen receptor/i;
const TCR_T_PATTERN = /\btcr[\s-]?t\b|t cell receptor[- ]engineer/i;
const GENE_PATTERN = /gene[- ]therap|\baav\b|lentiviral|retroviral|gene transfer|gene editing|crispr|base editing|prime editing/i;
const PRIOR_OR_BACKGROUND_CAR_T = /(?:treated(?:\s+with)?|previously|prior|history|received|following|after)[^.]*?(?:\bcar[\s-]?t\b|chimeric antigen receptor)/i;

function values(value) {
  return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
}

function hasExplicitCondition(conditions, pattern) {
  return values(conditions).some((condition) =>
    pattern.test(condition) && /therapy|therapies|treatment|treated|cell therapy/i.test(condition)
  );
}

function hasInterventionalTitleEvidence(trial, pattern, titleIsIncidental = () => false) {
  const title = typeof trial.title_en === "string" ? trial.title_en : "";
  return trial.study_type === "INTERVENTIONAL" &&
    values(trial.interventions).length > 0 &&
    pattern.test(title) &&
    !titleIsIncidental(title);
}

export function matchesTrialSearchIntent(trial, query = "") {
  if (!trial || typeof trial !== "object") return false;

  const interventions = values(trial.interventions).join(" ");
  const conditions = values(trial.conditions);
  const structured = [
    trial.title_en,
    interventions,
    ...conditions,
  ].filter((value) => typeof value === "string").join(" ");

  const normalizedQuery = String(query).trim();
  if (CAR_T_PATTERN.test(normalizedQuery)) {
    return CAR_T_PATTERN.test(interventions) ||
      hasExplicitCondition(conditions, CAR_T_PATTERN) ||
      hasInterventionalTitleEvidence(trial, CAR_T_PATTERN, (title) => PRIOR_OR_BACKGROUND_CAR_T.test(title));
  }
  if (TCR_T_PATTERN.test(normalizedQuery)) {
    return TCR_T_PATTERN.test(interventions) ||
      hasExplicitCondition(conditions, TCR_T_PATTERN) ||
      hasInterventionalTitleEvidence(trial, TCR_T_PATTERN);
  }
  if (GENE_PATTERN.test(normalizedQuery)) {
    return GENE_PATTERN.test(interventions) ||
      hasExplicitCondition(conditions, GENE_PATTERN) ||
      hasInterventionalTitleEvidence(trial, GENE_PATTERN, (title) =>
        /\b(follow[- ]?up|long[- ]term follow|previously enrolled|history of)\b/i.test(title)
      );
  }
  if (/cell[ -]therap|stem[ -]cell|nk[ -]cell|til|msc|hsct/i.test(normalizedQuery)) {
    return isCgtRelevantText(structured);
  }
  return isCgtRelevantEvent(trial);
}
