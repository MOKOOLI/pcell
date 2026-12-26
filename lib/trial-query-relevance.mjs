import { isCgtRelevantEvent, isCgtRelevantText } from "./cgt-relevance.mjs";

const CAR_T_PATTERN = /\\bcar[\\s-]?t\\b|chimeric antigen receptor/i;
const TCR_T_PATTERN = /\\btcr[\\s-]?t\\b|t cell receptor[- ]engineer/i;
const GENE_PATTERN = /gene[- ]therap|aav|lentiviral|retroviral|gene transfer|gene editing|crispr|base editing|prime editing/i;

function values(value) {
  return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
}

export function matchesTrialSearchIntent(trial, query = "") {
  if (!trial || typeof trial !== "object") return false;
  const structured = [
    trial.title_en,
    ...values(trial.interventions),
    ...values(trial.conditions),
  ].filter((value) => typeof value === "string").join(" ");

  const normalizedQuery = String(query).trim();
  if (CAR_T_PATTERN.test(normalizedQuery)) return CAR_T_PATTERN.test(structured);
  if (TCR_T_PATTERN.test(normalizedQuery)) return TCR_T_PATTERN.test(structured);
  if (GENE_PATTERN.test(normalizedQuery)) return GENE_PATTERN.test(structured);
  if (/cell[ -]therap|stem[ -]cell|nk[ -]cell|til|msc|hsct/i.test(normalizedQuery)) {
    return isCgtRelevantText(structured);
  }
  return isCgtRelevantEvent(trial);
}
