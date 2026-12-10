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
    const ids = typeof record.external_id === "string" && /^NCT\\d{8}$/i.test(record.external_id.trim())\n      ? [record.external_id.trim().toUpperCase()]\n      : [];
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
