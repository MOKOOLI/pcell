const CGT_PATTERNS = [
  /\bcell[\s-]*therap(?:y|ies)\b/i,
  /cell[- ]based therap(?:y|ies)|cellular therap(?:y|ies)/i,
  /\bcar[\s-]?t\b|\bchimeric antigen receptor\b/i,
  /\btcr[\s-]?t\b|t cell receptor[- ]engineer/i,
  /tumou?r[- ]infiltrating lymphocyte therap|\btils?\b.{0,40}\b(?:cell )?therap(?:y|ies)\b/i,
  /\b(?:nk|natural killer) cells? (?:cell )?therap(?:y|ies)\b|car[- ]nk|\bnkt cells? therap(?:y|ies)\b|natural killer T cell therap(?:y|ies)/i,
  /mesenchymal (?:stem|stromal) cells?.{0,45}\b(?:therap(?:y|ies)|transplant|clinical|patient|trial|treatment)\b|\bmscs?\s+therap(?:y|ies)\b/i,
  /hematopoietic stem cell transplant|haematopoietic stem cell transplant|hematopoietic stem and progenitor cells? (?:transplant|therap)|\bhsc transplant\b|\bhsct\b|\bhspcs?\b.{0,30}\b(?:transplant|therap(?:y|ies))\b/i,
  /stem[- ]cell transplant(?:ation)?|bone marrow transplant(?:ation)?/i,
  /induced pluripotent stem cell[- ]derived (?:therap(?:y|ies)|product|cells? for transplantation)|\bipsc[- ]derived (?:cell )?transplant/i,
  /\btregs?\b.{0,30}\b(?:cell )?therap(?:y|ies)\b|regulatory t cell therap/i,
  /dendritic cell vaccin|gamma[- ]delta T cells? therap(?:y|ies)|γδ T cells? therap(?:y|ies)/i,
  /gene[- ]therap(?:y|ies)|genetic medicine/i,
  /\bcrispr genome editing\b|\bbase editing\b|\bprime editing\b/i,
  /\baav\b.{0,30}vector|adeno[- ]associated virus.{0,30}vector|lentiviral vector|retroviral vector|adenoviral vector/i,
  /gene[- ]modified cells?|engineered immune cells?/i,
  /(?:gene transfer|gene replacement|gene augmentation|gene silencing).{0,120}(?:therap(?:y|ies)|therapeutic|clinical|patient|trial|treatment|transplant|in vivo|ex vivo)|(?:therap(?:y|ies)|therapeutic|clinical|patient|trial|treatment|transplant|in vivo|ex vivo).{0,120}(?:gene transfer|gene replacement|gene augmentation|gene silencing)/i,
  /(?:genome editing|gene editing|crispr(?:[- ]cas[0-9]+)?|base editing|prime editing|zinc finger nucleases?|talens?).{0,120}(?:therap(?:y|ies)|therapeutic|clinical|patient|trial|treatment|transplant|in vivo|ex vivo|sickle cell|thalassemia|haemophilia|hemophilia|retinal disease|cancer treatment)|(?:therap(?:y|ies)|therapeutic|clinical|patient|trial|treatment|transplant|in vivo|ex vivo|sickle cell|thalassemia|haemophilia|hemophilia|retinal disease|cancer treatment).{0,120}(?:genome editing|gene editing|crispr(?:[- ]cas[0-9]+)?|base editing|prime editing|zinc finger nucleases?|talens?)/i,
  /non[- ]viral gene (?:delivery|transfection).{0,100}(?:therap(?:y|ies)|therapeutic|clinical|patient|in vivo|ex vivo)|gene delivery (?:for|to) (?:therap(?:y|ies)|patients?|clinical|cells?)|therapeutic gene delivery/i,
  /cell therap(?:y|ies) manufacturing|gmp.{0,35}cell therap/i,
  /سلول[\s‌-]*درمانی|ژن[\s‌-]*درمانی|ویرایش ژن(?:وم)?.{0,50}(?:درمان|بالینی|بیمار|پیوند)|(?:درمان|بالینی|بیمار|پیوند).{0,50}ویرایش ژن(?:وم)?|درمان ژنی|کار[\s‌-]*تی/u,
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
  const fields = [
    event.title, event.description, event.title_en, event.summary_en,
    event.title_fa, event.summary_fa, event.modalities, event.tags,
    event.conditions, event.interventions, event.lead_sponsor, event.company,
  ];
  const evidence = fields.map((field) => Array.isArray(field) ? field.join(" ") : field)
    .filter((field) => typeof field === "string" && field.trim()).join(" ");
  return isCgtRelevantText(evidence);
}

export function isCgtRelevantLiteratureWork(work) {
  if (!work || typeof work !== "object") return false;
  return isCgtRelevantText([work.title, work.abstract].filter(Boolean).join(" "));
}


const GENERIC_CGT_TITLES = /^(?:cell(?:ular)? therap(?:y|ies)|gene therap(?:y|ies)|cell and gene therap(?:y|ies)|stem cell therap(?:y|ies)|regenerative medicine)[.!?]*$/i;
const MAX_FINDING_AGE_MS = 5 * 365.25 * 24 * 60 * 60 * 1000;

/** Strict quality gate for the public latest-findings stream only. */
export function isHighSignalCgtFinding(record, now = Date.now()) {
  if (!record || typeof record !== "object") return false;
  const title = typeof record.title_en === "string" ? record.title_en.trim()
    : typeof record.title === "string" ? record.title.trim() : "";
  const summary = [record.summary_en, record.abstract].filter((value) => typeof value === "string").join(" ");
  const sourceType = String(record.source_type || "research").toLowerCase();
  const source = String(record.source_name || record.source || "").trim();
  const rawUrl = String(record.original_url || record.url || "").trim();
  const rawDate = record.published_at || record.publicationDate || record.date;

  if (title.length < 14 || GENERIC_CGT_TITLES.test(title)) return false;
  if (!source || !rawDate || !rawUrl) return false;
  if (!["clinical_trial", "journal", "research", "preprint", "regulatory", "industry"].includes(sourceType)) return false;

  let url;
  try { url = new URL(rawUrl); } catch { return false; }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;

  const published = Date.parse(String(rawDate));
  if (!Number.isFinite(published) || published > now + 24 * 60 * 60 * 1000) return false;
  if (published < now - MAX_FINDING_AGE_MS) return false;

  const tags = Array.isArray(record.tags) ? record.tags.join(" ") : "";
  const evidence = [title, summary, tags].filter(Boolean).join(" ");
  // Explicit negation must not be mistaken for evidence of a therapy modality.
  if (/\b(?:no|not|without|unrelated to|does not describe|did not involve)\b.{0,90}\b(?:cell|gene|CAR[- ]?T|AAV|CRISPR).{0,35}\b(?:therap|treatment|modality|product|intervention)?/i.test(evidence)) return false;
  if (!isCgtRelevantText(evidence)) return false;

  const specificSignal = /\b(?:CAR[ -]?T|TCR[ -]?T|CAR[ -]?NK|AAV|lentiviral|retroviral|adenoviral|CRISPR|base editing|prime editing|MSC|mesenchymal|HSC|HSCT|HSPC|iPSC|TIL|dendritic cell|gene[- ]modified|gene editing|gene replacement|gene transfer|gene silencing|gene therapy|cell therapy|cellular therapy|stem cell transplant|hematopoietic|haematopoietic)\b|سلول[\s‌-]*درمانی|ژن[\s‌-]*درمانی|کار[\s‌-]*تی/u;
  return specificSignal.test(evidence) && !/^https?:\/\/[^\s]+$/i.test(title);
}
