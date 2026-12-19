export const OPPORTUNITY_MODALITIES = [
  "CAR-T", "TCR-T", "TIL", "NK", "MSC", "HSC", "iPSC", "Treg",
  "Dendritic cell", "Gene therapy", "AAV", "Lentiviral vector",
  "CRISPR", "Exosome/EV",
];

export function normalizeOpportunityModality(value) {
  if (typeof value !== "string") return "";
  const requested = value.trim().toLocaleLowerCase("en");
  if (!requested || requested.length > 80) return "";
  return OPPORTUNITY_MODALITIES.find((modality) =>
    modality.toLocaleLowerCase("en") === requested
  ) || "";
}
