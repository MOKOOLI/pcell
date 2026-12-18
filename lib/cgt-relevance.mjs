const CGT_PATTERNS = [
  /\bcell[\s-]*therap(?:y|ies)\b/i,
  /cell[- ]based therap(?:y|ies)|cellular therap(?:y|ies)/i,
  /\bcar[\s-]?t\b|\bchimeric antigen receptor\b/i,
  /\btcr[\s-]?t\b|t cell receptor[- ]engineer/i,
  /tumou?r[- ]infiltrating lymphocytes?|\btils?\b.{0,30}\b(?:cell )?therap(?:y|ies)\b/i,
  /\b(?:nk|natural killer) cells? (?:cell )?therap(?:y|ies)\b|car[- ]nk|\bnkt cells? therap(?:y|ies)\b|natural killer T cell therap(?:y|ies)/i,
  /mesenchymal (?:stem|stromal) cells?|\\bmscs?\\s+therap(?:y|ies)\\b/i,
  /hematopoietic stem cell transplant|haematopoietic stem cell transplant|hematopoietic stem and progenitor cells? (?:transplant|therap)|\bhsc transplant\b|\bhsct\b|\bhspcs?\b.{0,30}\b(?:transplant|therap(?:y|ies))\b/i,
  /\bipscs?\b|induced pluripotent stem cell[- ]derived (?:therapy|product|cells?)/i,
  /\btregs?\b.{0,30}\b(?:cell )?therap(?:y|ies)\b|regulatory t cell therap/i,
  /dendritic cell vaccin|gamma[- ]delta T cells? therap(?:y|ies)|γδ T cells? therap(?:y|ies)/i,
  /gene[- ]therap(?:y|ies)|genetic medicine/i,
  /\baav\b.{0,30}vector|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector/i,
  /gene[- ]modified cells?|engineered immune cells?|gene transfer|gene replacement|gene augmentation|gene silencing/i,
  /genome editing|gene editing|crispr(?:[- ]cas[0-9]+)?|base editing|prime editing|zinc finger nucleases?|talens?/i,
  /non[- ]viral (?:gene )?(?:delivery|transfection)|gene delivery/i,
  /cell therap(?:y|ies) manufacturing|gmp.{0,35}cell therap/i,
  /سلول[\s‌-]*درمانی|ژن[\s‌-]*درمانی|ویرایش ژن(?:وم)?|درمان ژنی|کار[\s‌-]*تی/u,
  /سلول[\s‌-]*بنیادی.{0,20}(?:درمانی|پیوند)|پیوند سلول[\s‌-]*بنیادی/u,
];

const TECH_TAG_PHRASES = {
  "cell-manufacturing": "cell therapy manufacturing",
  "til": "tumor-infiltrating lymphocyte therapy",
  "msc": "mesenchymal stromal cell therapy",
  "nkt": "NKT cell therapy",
  "ipsc": "induced pluripotent stem cell-derived therapy",
  "dendritic-cell": "dendritic cell vaccine",
  "hsc": "hematopoietic stem cell transplant",
  "hspc": "hematopoietic stem and progenitor cell transplant",
  "nk": "NK cell therapy",
  "nkt": "NKT cell therapy",
  "gamma-delta-t": "gamma-delta T cell therapy",
};

export function isCgtRelevantText(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  const normalized = value.replace(/[-_]+/g, " ");
  const tagEvidence = [...value.matchAll(/(?:^|\s)tech:([a-z0-9-]+)/gi)]
    .map((match) => TECH_TAG_PHRASES[match[1]] || match[1].replace(/[-_]+/g, " "))
    .join(" ");
  return CGT_PATTERNS.some((pattern) => pattern.test(value) || pattern.test(normalized) || pattern.test(tagEvidence));
}

export function isCgtRelevantProfile(profile) {
  if (!profile || typeof profile !== "object") return false;
  const expertise = Array.isArray(profile.expertise) ? profile.expertise.join(" ") : "";
  return isCgtRelevantText([profile.headline, profile.bio, expertise].filter(Boolean).join(" "));
}

export function isCgtRelevantEvent(event) {
  if (!event || typeof event !== "object") return false;
  const modalities = Array.isArray(event.modalities) ? event.modalities.join(" ") : "";
  const tags = Array.isArray(event.tags) ? event.tags.join(" ") : "";
  return isCgtRelevantText([event.title, event.description, event.title_en, event.summary_en, event.title_fa, event.summary_fa, modalities, tags].filter(Boolean).join(" "));
}

export function isCgtRelevantLiteratureWork(work) {
  if (!work || typeof work !== "object") return false;
  return isCgtRelevantText([work.title, work.abstract].filter(Boolean).join(" "));
}
