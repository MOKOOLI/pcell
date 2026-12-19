export const OPPORTUNITY_MODALITIES = [
  "CAR-T", "TCR-T", "TIL", "NK", "MSC", "HSC", "iPSC", "Treg",
  "Dendritic cell", "Gene therapy", "AAV", "Lentiviral vector",
  "CRISPR", "Exosome/EV",
];

const ALIASES = {
  "CAR-T": ["car t", "chimeric antigen receptor", "chimeric antigen receptor t cell"],
  "TCR-T": ["tcr t", "t cell receptor engineered"],
  "TIL": ["tumor infiltrating lymphocyte", "tumour infiltrating lymphocyte"],
  "NK": ["natural killer", "nk cell"],
  "MSC": ["mesenchymal stem cell", "mesenchymal stromal cell"],
  "HSC": ["hematopoietic stem cell", "haematopoietic stem cell"],
  "iPSC": ["induced pluripotent stem cell"],
  "Treg": ["regulatory t cell"],
  "Dendritic cell": ["dendritic cells"],
  "Gene therapy": ["gene therapies", "genetic medicine"],
  "AAV": ["adeno associated virus", "adeno-associated virus"],
  "Lentiviral vector": ["lentivirus", "lentiviral vectors"],
  "CRISPR": ["crispr cas", "crispr-cas"],
  "Exosome/EV": ["exosome", "extracellular vesicle", "extracellular vesicles"],
};

function normalized(value) {
  return value.trim().toLocaleLowerCase("en").replace(/[–—]/g, "-").replace(/[_]+/g, " ").replace(/\s+/g, " ");
}

export function normalizeOpportunityModality(value) {
  if (typeof value !== "string") return "";
  const requested = normalized(value);
  if (!requested || requested.length > 80) return "";
  for (const modality of OPPORTUNITY_MODALITIES) {
    if (normalized(modality) === requested) return modality;
    if ((ALIASES[modality] || []).some((alias) => normalized(alias) === requested)) return modality;
  }
  return "";
}

export function normalizeSubmittedOpportunityModalities(values) {
  if (!Array.isArray(values)) return [];
  const normalizedValues = values
    .filter((value) => typeof value === "string")
    .map((value) => value.trim().slice(0, 80))
    .filter(Boolean)
    .map((value) => normalizeOpportunityModality(value) || value)
    .filter(Boolean);
  return [...new Set(normalizedValues)].slice(0, 12);
}
