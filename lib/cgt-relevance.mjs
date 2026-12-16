const CGT_PATTERNS = [
  /\bcell[\s-]*therap(?:y|ies)\b/i,
  /cell[- ]based therap(?:y|ies)|cellular therap(?:y|ies)/i,
  /\bcar[\s-]?t\b|\bchimeric antigen receptor\b/i,
  /\btcr[\s-]?t\b|t cell receptor[- ]engineer/i,
  /tumou?r[- ]infiltrating lymphocyte|\btils? therapy\b/i,
  /\b(?:nk|natural killer) cells? (?:cell )?therap(?:y|ies)\b|car[- ]nk/i,
  /\bmscs?\b|mesenchymal (?:stem|stromal) cells?/i,
  /hematopoietic stem cell transplant|haematopoietic stem cell transplant|\bhsc transplant\b|\bhsct\b/i,
  /\bipscs?\b|induced pluripotent stem cell[- ]derived (?:therapy|product|cells?)/i,
  /\btregs?\b|regulatory t cell therap/i,
  /dendritic cell vaccin|gamma[- ]delta t cell therap|\\bgamma[- ]delta t cells?\\b|\\bγδ t cells?\\b/i,
  /gene[- ]therap(?:y|ies)|genetic medicine/i,
  /\baav\b.{0,30}vector|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector/i,
  /gene[- ]modified cells?|engineered immune cells?|gene transfer|gene replacement|gene augmentation|gene silencing/i,
  /genome editing|gene editing|crispr(?:[- ]cas[0-9]+)?|base editing|prime editing|zinc finger nucleases?|talens?/i,
  /non[- ]viral (?:gene )?(?:delivery|transfection)|gene delivery/i,
  /exosome therap(?:y|ies)|extracellular vesicle therap(?:y|ies)/i,
  /cell therap(?:y|ies) manufacturing|gmp.{0,35}cell therap/i,
  /سلول[\s‌-]*درمانی|ژن[\s‌-]*درمانی|ویرایش ژن(?:وم)?|درمان ژنی|کار[\s‌-]*تی/u,
  /سلول[\s‌-]*بنیادی.{0,20}(?:درمانی|پیوند)|پیوند سلول[\s‌-]*بنیادی/u,
];

export function isCgtRelevantText(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  return CGT_PATTERNS.some((pattern) => pattern.test(value));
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
