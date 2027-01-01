const DIRECT_CGT = /\\b(car[ -]?t|tcr[ -]?t|tils?|tumou?r infiltrating lymphocytes?|nk cells?|natural killer cells?|nkt cells?|mesenchymal (stem|stromal) cells?|mscs?|adoptive cell therap(y|ies)|engineered (t|immune) cells?|cell therap(y|ies)|cell[- ]based therap(y|ies)|cellular therap(y|ies)|gene[- ]modified cells?|gene[- ]therap(y|ies)|genetic medicine|crispr(?:[- ]cas[0-9]+)?|base editing|prime editing|genome editing|gene editing|aav(?: vector)?|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|gene transfer|gene replacement|gene augmentation|gene silencing)\\b/i;
const TRANSPLANT_ASSOCIATED = /\\b(hsct|hematopoietic stem (cell )?transplant|haematopoietic stem (cell )?transplant|bone marrow transplant|hematopoietic stem and progenitor|graft[- ]versus[- ]host|gvhd|allogeneic stem cell transplant|autologous stem cell transplant|stem cell transplant)\\b/i;

export function classifyPipelineRelevance(study) {
  if (!study || typeof study !== "object") return "peripheral";
  const values = [
    study.title_en,
    study.summary_en,
    study.conditions,
    study.interventions,
    study.tags,
  ];
  const text = values.map((value) => Array.isArray(value) ? value.join(" ") : typeof value === "string" ? value : "")
    .filter(Boolean).join(" ").replace(/[_-]+/g, " ");
  if (DIRECT_CGT.test(text)) return "direct";
  if (TRANSPLANT_ASSOCIATED.test(text)) return "associated";
  return "peripheral";
}
