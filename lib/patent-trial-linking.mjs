/**
 * Conservative patent-to-trial linking based only on explicit ClinicalTrials.gov IDs.
 * A shared company name, disease term, or technology label is never sufficient.
 */

const NCT_PATTERN = /\bNCT\s*[-:]?\s*(\d{8})\b/gi;

export function extractNctIds(values = []) {
  const found = new Set();
  for (const value of values) {
    if (typeof value !== "string" || !value) continue;
    NCT_PATTERN.lastIndex = 0;
    for (const match of value.matchAll(NCT_PATTERN)) {
      found.add(`NCT${match[1]}`);
    }
  }
  return [...found].sort();
}

/**
 * Input records use source_type plus external_id and optional text fields.
 * Returns links only when a patent record explicitly contains a trial's NCT ID.
 */
export function buildExplicitPatentTrialLinks(records = []) {
  const trialsByNct = new Map();
  for (const record of records) {
    if (record?.source_type !== "clinical_trial") continue;
    const ids = typeof record.external_id === "string" && /^NCT\d{8}$/i.test(record.external_id.trim())
      ? [record.external_id.trim().toUpperCase()]
      : [];
    for (const nctId of ids) {
      if (!trialsByNct.has(nctId)) trialsByNct.set(nctId, []);
      trialsByNct.get(nctId).push(record);
    }
  }

  const links = [];
  const seen = new Set();
  for (const record of records) {
    if (record?.source_type !== "patent") continue;
    const patentText = [
      record.title_en,
      record.summary_en,
      record.original_url,
      record.external_id,
    ];
    for (const nctId of extractNctIds(patentText)) {
      for (const trial of trialsByNct.get(nctId) || []) {
        const patentKey = record.external_id || record.original_url || record.title_en || "patent";
        const trialKey = trial.external_id || trial.original_url || "trial";
        const key = `${patentKey}::${trialKey}::${nctId}`;
        if (seen.has(key)) continue;
        seen.add(key);
        links.push({
          patent_external_id: record.external_id || null,
          patent_url: record.original_url || null,
          trial_external_id: nctId,
          trial_url: trial.original_url || null,
          evidence_field: "explicit_nct_reference",
          evidence_value: nctId,
          confidence: "high",
        });
      }
    }
  }
  return links;
}


// A separate, explicitly non-authoritative candidate layer. A candidate requires
// both an exact molecular-target overlap and a shared CGT modality.
const TARGETS = [
  ["CD19", [/\bCD[\s-]?19\b/i]],
  ["BCMA", [/\bBCMA\b/i, /\bTNFRSF17\b/i]],
  ["CD22", [/\bCD[\s-]?22\b/i]],
  ["CD33", [/\bCD[\s-]?33\b/i]],
  ["CD30", [/\bCD[\s-]?30\b/i]],
  ["CD38", [/\bCD[\s-]?38\b/i]],
  ["CD70", [/\bCD[\s-]?70\b/i]],
  ["CD123", [/\bCD[\s-]?123\b/i, /\bIL3RA\b/i]],
  ["GPRC5D", [/\bGPRC5D\b/i]],
  ["CLDN18.2", [/\bCLDN18[.]?2\b/i, /\bclaudin[- ]?18[.]?2\b/i]],
  ["MSLN", [/\bMSLN\b/i, /\bmesothelin\b/i]],
  ["MUC1", [/\bMUC1\b/i, /\bmucin[- ]?1\b/i]],
  ["HER2", [/\bHER2\b/i, /\bERBB2\b/i]],
  ["EGFRvIII", [/\bEGFRvIII\b/i]],
  ["EGFR", [/\bEGFR\b/i, /\bepidermal growth factor receptor\b/i]],
  ["GD2", [/\bGD2\b/i, /\bdisialoganglioside\b/i]],
  ["GPC3", [/\bGPC3\b/i, /\bglypican[- ]?3\b/i]],
  ["PSMA", [/\bPSMA\b/i, /\bFOLH1\b/i, /\bprostate[- ]specific membrane antigen\b/i]],
  ["DLL3", [/\bDLL3\b/i]],
  ["B7-H3", [/\bB7[- ]?H3\b/i, /\bCD276\b/i]],
  ["FOLR1", [/\bFOLR1\b/i, /\bFR[ -]?alpha\b/i, /\bfolate receptor alpha\b/i]],
  ["IL13RA2", [/\bIL13RA2\b/i, /\bIL13R[αa]2\b/i]],
  ["ROR1", [/\bROR1\b/i]],
  ["CD5", [/\bCD[\s-]?5\b/i]],
  ["CD7", [/\bCD[\s-]?7\b/i]],
  ["CD20", [/\bCD[\s-]?20\b/i]],
  ["CD79B", [/\bCD79B\b/i]],
  ["FLT3", [/\bFLT3\b/i]],
  ["TROP2", [/\bTROP2\b/i, /\bTACSTD2\b/i]],
];

const MODALITIES = [
  ["CAR-T", /\b(?:CAR[\s-]?T|T[\s-]?CAR|chimeric antigen receptor)\b/i],
  ["TCR-T", /\b(?:TCR[\s-]?T|T[\s-]?cell receptor)\b/i],
  ["TIL", /\b(?:TILs?|tumou?r[- ]infiltrating lymphocytes?)\b/i],
  ["NK", /\b(?:NK cells?|natural killer cells?)\b/i],
  ["Gene therapy", /\b(?:gene therap(?:y|ies)|AAV[- ](?:vector[- ])?gene|lentiviral vector gene therap|gene replacement therap)\b/i],
  ["HSC", /\b(?:hematopoietic stem cells?|haematopoietic stem cells?|HSCs?|HSCT|stem cell transplant)\b/i],
  ["MSC", /\b(?:mesenchymal (?:stem|stromal) cells?|MSC therap(?:y|ies))\b/i],
  ["Treg", /\b(?:Tregs?|regulatory T cells?)\b/i],
  ["Dendritic cell", /\b(?:dendritic cell vaccin|dendritic cell therap)\b/i],
  ["Exosome / EV", /\b(?:exosome therap|extracellular vesicle therap)\b/i],
];

function recordText(record) {
  const arrays = [record?.conditions, record?.interventions, record?.tags];
  return [
    record?.title_en,
    record?.summary_en,
    ...arrays.flatMap((value) => Array.isArray(value) ? value : []),
  ].filter((value) => typeof value === "string" && value.trim()).join(" ");
}

function extractTargets(text) {
  const found = [];
  for (const [symbol, patterns] of TARGETS) {
    if (patterns.some((pattern) => pattern.test(text))) found.push(symbol);
  }
  return found;
}

function extractModalities(text) {
  const found = [];
  for (const [name, pattern] of MODALITIES) {
    if (pattern.test(text)) found.push(name);
  }
  return found;
}

export function buildPotentialPatentTrialCandidates(records = [], maxLinks = 200) {
  const trialsByEvidence = new Map();
  const patents = [];

  for (const record of records) {
    if (record?.status && record.status !== "published") continue;
    const text = recordText(record);
    const targets = extractTargets(text);
    const modalities = extractModalities(text);
    if (!targets.length || !modalities.length) continue;

    if (record.source_type === "clinical_trial") {
      for (const target of targets) {
        for (const modality of modalities) {
          const key = target + "::" + modality;
          if (!trialsByEvidence.has(key)) trialsByEvidence.set(key, []);
          trialsByEvidence.get(key).push({ record, target, modality });
        }
      }
    } else if (record.source_type === "patent") {
      patents.push({ record, targets, modalities });
    }
  }

  const pairs = new Map();
  for (const patent of patents) {
    for (const target of patent.targets) {
      for (const modality of patent.modalities) {
        const matches = trialsByEvidence.get(target + "::" + modality) || [];
        for (const match of matches) {
          const trial = match.record;
          const patentKey = patent.record.external_id || patent.record.original_url || patent.record.id;
          const trialKey = trial.external_id || trial.original_url || trial.id;
          const key = patentKey + "::" + trialKey;
          if (!pairs.has(key)) {
            pairs.set(key, {
              patent_id: patent.record.id ?? null,
              patent_title: patent.record.title_en || "Patent title not reported",
              patent_url: patent.record.original_url || null,
              patent_source: patent.record.source_name || null,
              patent_external_id: patent.record.external_id || null,
              trial_id: trial.id ?? null,
              trial_title: trial.title_en || "Trial title not reported",
              trial_url: trial.original_url || null,
              trial_external_id: trial.external_id || null,
              trial_status: trial.trial_status || null,
              trial_phase: trial.trial_phase || null,
              shared_targets: new Set(),
              shared_modalities: new Set(),
              link_type: "candidate_shared_target_and_modality",
              confidence: "candidate",
            });
          }
          const pair = pairs.get(key);
          pair.shared_targets.add(target);
          pair.shared_modalities.add(modality);
        }
      }
    }
  }

  return [...pairs.values()]
    .map((pair) => ({
      ...pair,
      shared_targets: [...pair.shared_targets].sort(),
      shared_modalities: [...pair.shared_modalities].sort(),
    }))
    .sort((a, b) =>
      (b.shared_targets.length + b.shared_modalities.length) -
      (a.shared_targets.length + a.shared_modalities.length)
    )
    .slice(0, Math.max(0, maxLinks));
}
