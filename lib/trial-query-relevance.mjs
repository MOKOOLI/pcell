import { isCgtRelevantEvent, isCgtRelevantText } from "./cgt-relevance.mjs";

const CAR_T_PATTERN = /\\bcar[\\s-]?t\\b|chimeric antigen receptor/i;
const TCR_T_PATTERN = /\\btcr[\\s-]?t\\b|t cell receptor[- ]engineer/i;
const GENE_PATTERN = /gene[- ]therap|\\baav\\b|lentiviral|retroviral|gene transfer|gene editing|crispr|base editing|prime editing/i;

function values(value) {
  return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
}

function hasExplicitCondition(conditions, pattern) {
  return values(conditions).some((condition) =>
    pattern.test(condition) && /therapy|therapies|treatment|treated|cell therapy/i.test(condition)
  );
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
    // The title alone can describe prior exposure or a background treatment.
    // Prefer the actual intervention; allow a condition only when the registry
    // explicitly classifies it as CAR-T therapy.
    return CAR_T_PATTERN.test(interventions) || hasExplicitCondition(conditions, CAR_T_PATTERN);
  }
  if (TCR_T_PATTERN.test(normalizedQuery)) {
    return TCR_T_PATTERN.test(interventions) || hasExplicitCondition(conditions, TCR_T_PATTERN);
  }
  if (GENE_PATTERN.test(normalizedQuery)) {
    return GENE_PATTERN.test(interventions) || hasExplicitCondition(conditions, GENE_PATTERN);
  }
  if (/cell[ -]therap|stem[ -]cell|nk[ -]cell|til|msc|hsct/i.test(normalizedQuery)) {
    return isCgtRelevantText(structured);
  }
  return isCgtRelevantEvent(trial);
}
