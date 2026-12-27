import { decodeHtmlEntities } from "@/lib/html-entities.mjs";
import { neon } from "@neondatabase/serverless";
import { isCgtRelevantText } from "@/lib/cgt-relevance.mjs";
import { buildPotentialPatentTrialCandidates } from "@/lib/patent-trial-linking.mjs";
import { isMissingEntitySchemaError } from "@/lib/company-intelligence-utils.mjs";
import { unstable_cache } from "next/cache";
import { searchClinicalTrialsRegistryFallback } from "@/lib/trial-intelligence";

const sql = () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
};

export type CompanyProfile = {
  company: string; entity_key: string | null; total_signals: number; trials: number; patents: number; regulatory: number;
  news: number; latest_at: string | null; latest_title: string | null;
  source_attributed_signals?: number; dated_signals?: number; source_category_count?: number;
};
export type PipelineStudy = {
  id: number; title_en: string; summary_en: string | null; original_url: string;
  company: string | null; trial_phase: string | null; published_at: string | null;
  source_type?: string | null; source_name?: string | null; tags?: string[] | null;
  evidence_field?: string | null; evidence_value?: string | null; link_confidence?: string | null;
  external_id?: string | null; trial_status?: string | null; study_type?: string | null;
  enrollment_count?: number | null; start_date?: string | null; completion_date?: string | null;
  conditions?: string[] | null; interventions?: string[] | null; countries?: string[] | null;
  results_available?: boolean | null; source_confidence?: string | null;
};
export type ProductRecord = {
  id: number; title_en: string; summary_en: string | null; original_url: string;
  company: string | null; source_name: string | null; published_at: string | null; tags?: string[] | null;
};
export type EvidenceCompany = {
  company: string; record_count: number; evidence_types: string[]; latest_at: string | null;
};

async function loadGetCompanyProfiles(): Promise<CompanyProfile[]> {
  // Prefer source-linked organization entities when the entity schema is available.
  try {
    const linked = await sql()`
      SELECT e.canonical_name AS company, e.entity_key,
        COUNT(DISTINCT ni.id)::int AS total_signals,
        COUNT(DISTINCT ni.id) FILTER (WHERE ni.source_type='clinical_trial')::int AS trials,
        COUNT(DISTINCT ni.id) FILTER (WHERE ni.source_type='patent')::int AS patents,
        COUNT(DISTINCT ni.id) FILTER (WHERE ni.tags && ARRAY['regulatory','fda','licensed-product'])::int AS regulatory,
        COUNT(DISTINCT ni.id) FILTER (WHERE ni.source_type IN ('company','news','industry_news'))::int AS news,
        MAX(ni.published_at) AS latest_at,
        (ARRAY_AGG(ni.title_en ORDER BY ni.published_at DESC NULLS LAST, ni.id DESC)
          FILTER (WHERE ni.id IS NOT NULL))[1] AS latest_title,
        COUNT(DISTINCT ni.id) FILTER (WHERE NULLIF(BTRIM(ni.source_name), '') IS NOT NULL)::int AS source_attributed_signals,
        COUNT(DISTINCT ni.id) FILTER (WHERE ni.published_at IS NOT NULL)::int AS dated_signals,
        COUNT(DISTINCT ni.source_type) FILTER (WHERE ni.source_type IS NOT NULL)::int AS source_category_count
      FROM intelligence_entities e
      JOIN story_entity_links l ON l.entity_key=e.entity_key
      JOIN news_items ni ON ni.id=l.news_item_id AND ni.status='published'
      WHERE e.entity_type='organization' AND (
  COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', ni.title_en, ni.summary_en,
      array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
      GROUP BY e.entity_key, e.canonical_name
      ORDER BY COUNT(DISTINCT ni.id) DESC, MAX(ni.published_at) DESC NULLS LAST
      LIMIT 100
    `;
    if (linked.length > 0) return linked as CompanyProfile[];
  } catch (error) {
    // Only a not-yet-applied entity migration should use the legacy query.
    // Quota, connectivity and other transient failures must not trigger a second DB request.
    if (!isMissingEntitySchemaError(error)) throw error;
  }

  try {
    const rows = await sql()`
      SELECT company, NULL::text AS entity_key, COUNT(*)::int AS total_signals,
        COUNT(*) FILTER (WHERE source_type='clinical_trial')::int AS trials,
        0::int AS patents,
        COUNT(*) FILTER (WHERE tags && ARRAY['regulatory','fda','licensed-product'])::int AS regulatory,
        COUNT(*) FILTER (WHERE source_type IN ('company','news'))::int AS news,
        MAX(published_at) AS latest_at,
        (ARRAY_AGG(title_en ORDER BY published_at DESC NULLS LAST))[1] AS latest_title,
        COUNT(*) FILTER (WHERE NULLIF(BTRIM(source_name), '') IS NOT NULL)::int AS source_attributed_signals,
        COUNT(*) FILTER (WHERE published_at IS NOT NULL)::int AS dated_signals,
        COUNT(DISTINCT source_type) FILTER (WHERE source_type IS NOT NULL)::int AS source_category_count
      FROM news_items ni
      WHERE ni.status='published' AND ni.company IS NOT NULL AND btrim(ni.company) <> '' AND (
  COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', ni.title_en, ni.summary_en,
      array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
      GROUP BY company ORDER BY COUNT(*) DESC, MAX(published_at) DESC NULLS LAST LIMIT 100
    `;
    return rows as CompanyProfile[];
  } catch { throw new Error("PCELL_GETCOMPANYPROFILES_UNAVAILABLE"); }
}



const cachedGetCompanyProfiles = unstable_cache(
  async () => loadGetCompanyProfiles(),
  ["pcell-get-company-profiles-v1"],
  { revalidate: 300 },
);

export async function getCompanyProfiles(): Promise<CompanyProfile[]> {
  try {
    return await cachedGetCompanyProfiles();
  } catch {
    return [];
  }
}

export type CompanyProfilesFeed = { companies: CompanyProfile[]; available: boolean };

/** Preserve the distinction between a successful empty directory and a database failure. */
export async function getCompanyProfilesWithStatus(): Promise<CompanyProfilesFeed> {
  try {
    return { companies: await cachedGetCompanyProfiles(), available: true };
  } catch {
    return { companies: [], available: false };
  }
}

async function loadGetCompanySignals(company: string, entityKey?: string | null): Promise<PipelineStudy[]> {
  if (entityKey) {
    try {
      const linked = await sql()`
        SELECT DISTINCT ni.id, ni.title_en, ni.summary_en, ni.original_url, ni.company,
          ni.trial_phase, ni.published_at, ni.source_type, ni.source_name, ni.tags,
          l.evidence_field, l.evidence_value, l.confidence AS link_confidence,
          ni.external_id, ni.trial_status, ni.study_type, ni.enrollment_count,
          ni.start_date, ni.completion_date, ni.conditions, ni.interventions,
          ni.countries, ni.results_available, ni.source_confidence
        FROM story_entity_links l
        JOIN news_items ni ON ni.id=l.news_item_id
        WHERE l.entity_key=${entityKey} AND ni.status='published' AND (
  COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', ni.title_en, ni.summary_en,
      array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
        ORDER BY ni.published_at DESC NULLS LAST, ni.id DESC LIMIT 100
      `;
      if (linked.length > 0) return linked as PipelineStudy[];
    } catch {
      // Keep existing company profiles readable before entity migration is deployed.
    }
  }
  try {
    const rows = await sql()`
      SELECT id, title_en, summary_en, original_url, company, trial_phase, published_at,
        source_type, source_name, tags, NULL::text AS evidence_field,
        NULL::text AS evidence_value, NULL::text AS link_confidence,
        external_id, trial_status, study_type, enrollment_count, start_date,
        completion_date, conditions, interventions, countries, results_available,
        source_confidence
      FROM news_items ni WHERE ni.status='published' AND lower(ni.company)=lower(${company}) AND (
  COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', ni.title_en, ni.summary_en,
      array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
      ORDER BY published_at DESC NULLS LAST LIMIT 100
    `;
    return rows as PipelineStudy[];
  } catch { throw new Error("PCELL_GETCOMPANYSIGNALS_UNAVAILABLE"); }
}



const cachedGetCompanySignals = unstable_cache(
  async (company: string, entityKey?: string | null) => loadGetCompanySignals(company, entityKey),
  ["pcell-get-company-signals-v1"],
  { revalidate: 300 },
);

export type CompanyRecordsFeed = { records: PipelineStudy[]; available: boolean };

export async function getCompanySignalsWithStatus(company: string, entityKey?: string | null): Promise<CompanyRecordsFeed> {
  try {
    return { records: await cachedGetCompanySignals(company, entityKey), available: true };
  } catch {
    return { records: [], available: false };
  }
}

export async function getCompanySignals(company: string, entityKey?: string | null): Promise<PipelineStudy[]> {
  const result = await getCompanySignalsWithStatus(company, entityKey);
  return result.records;
}

async function loadGetCompanyTrialStudies(company: string, entityKey?: string | null): Promise<PipelineStudy[]> {
  if (entityKey) {
    try {
      const linked = await sql()`
        SELECT DISTINCT ni.id, ni.title_en, ni.summary_en, ni.original_url, ni.company,
          ni.trial_phase, ni.published_at, ni.source_type, ni.source_name, ni.tags,
          l.evidence_field, l.evidence_value, l.confidence AS link_confidence,
          ni.external_id, ni.trial_status, ni.study_type, ni.enrollment_count,
          ni.start_date, ni.completion_date, ni.conditions, ni.interventions,
          ni.countries, ni.results_available, ni.source_confidence
        FROM story_entity_links l
        JOIN news_items ni ON ni.id=l.news_item_id
        WHERE l.entity_key=${entityKey} AND ni.status='published'
          AND ni.source_type='clinical_trial' AND (
  COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', ni.title_en, ni.summary_en,
      array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
        ORDER BY ni.published_at DESC NULLS LAST, ni.id DESC LIMIT 200
      `;
      if (linked.length > 0) return linked as PipelineStudy[];
    } catch {
      // Fall back to the legacy company-name link while entity data is unavailable.
    }
  }
  try {
    const rows = await sql()`
      SELECT id, title_en, summary_en, original_url, company, trial_phase, published_at,
        source_type, source_name, tags, NULL::text AS evidence_field,
        NULL::text AS evidence_value, NULL::text AS link_confidence,
        external_id, trial_status, study_type, enrollment_count, start_date,
        completion_date, conditions, interventions, countries, results_available,
        source_confidence
      FROM news_items ni
      WHERE ni.status='published' AND ni.source_type='clinical_trial'
        AND lower(ni.company)=lower(${company}) AND (
  COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', ni.title_en, ni.summary_en,
      array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
      ORDER BY published_at DESC NULLS LAST, id DESC LIMIT 200
    `;
    return rows as PipelineStudy[];
  } catch { throw new Error("PCELL_GETCOMPANYTRIALSTUDIES_UNAVAILABLE"); }
}



const cachedGetCompanyTrialStudies = unstable_cache(
  async (company: string, entityKey?: string | null) => loadGetCompanyTrialStudies(company, entityKey),
  ["pcell-get-company-trial-studies-v1"],
  { revalidate: 300 },
);

export async function getCompanyTrialStudiesWithStatus(company: string, entityKey?: string | null): Promise<CompanyRecordsFeed> {
  try {
    return { records: await cachedGetCompanyTrialStudies(company, entityKey), available: true };
  } catch {
    return { records: [], available: false };
  }
}

export async function getCompanyTrialStudies(company: string, entityKey?: string | null): Promise<PipelineStudy[]> {
  const result = await getCompanyTrialStudiesWithStatus(company, entityKey);
  return result.records;
}

async function loadGetPipelineStudies(): Promise<PipelineStudy[]> {
  try {
    const rows = await sql()`
      SELECT id, title_en, summary_en, original_url, company, trial_phase, published_at,
        tags, external_id, trial_status, study_type, enrollment_count, start_date,
        completion_date, conditions, interventions, countries, results_available, source_confidence
      FROM news_items ni WHERE ni.status='published' AND ni.source_type='clinical_trial' AND (ni.published_at IS NULL OR ni.published_at <= now() + interval '1 day') AND (
  COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', ni.title_en, ni.summary_en,
      array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
      ORDER BY published_at DESC NULLS LAST, id DESC
    `;
    return (rows as PipelineStudy[]).map((row) => ({ ...row, title_en: decodeHtmlEntities(row.title_en), summary_en: row.summary_en ? decodeHtmlEntities(row.summary_en) : null, company: row.company ? decodeHtmlEntities(row.company) : null }));
  } catch { throw new Error("PCELL_GETPIPELINESTUDIES_UNAVAILABLE"); }
}



const cachedGetPipelineStudies = unstable_cache(
  async () => loadGetPipelineStudies(),
  ["pcell-get-pipeline-studies-v1"],
  { revalidate: 120 },
);

export async function getPipelineStudies(): Promise<PipelineStudy[]> {
  try {
    return await cachedGetPipelineStudies();
  } catch {
    return [];
  }
}

export type PipelineStudiesResult = {
  studies: PipelineStudy[];
  available: boolean;
  registryFallback: boolean;
};

export async function getPipelineStudiesWithStatus(): Promise<PipelineStudiesResult> {
  try {
    return { studies: await cachedGetPipelineStudies(), available: true, registryFallback: false };
  } catch {
    try {
      const trials = await searchClinicalTrialsRegistryFallback("", 100);
      const studies: PipelineStudy[] = trials.map((trial) => ({
        id: trial.id,
        title_en: trial.title_en,
        summary_en: trial.summary_en,
        original_url: trial.original_url,
        company: trial.company,
        trial_phase: trial.trial_phase,
        published_at: trial.published_at,
        source_type: "clinical_trial",
        source_name: "ClinicalTrials.gov",
        tags: [],
        external_id: trial.external_id,
        trial_status: trial.trial_status,
        study_type: trial.study_type,
        enrollment_count: trial.enrollment_count,
        start_date: trial.start_date_raw,
        completion_date: trial.completion_date_raw,
        source_confidence: "registry_record",
      }));
      return { studies, available: true, registryFallback: true };
    } catch (error) {
      console.error("[PCELL] Pipeline registry fallback unavailable.", error instanceof Error ? error.name : "UnknownError");
      return { studies: [], available: false, registryFallback: false };
    }
  }
}

async function loadGetIranPipelineStudies(): Promise<PipelineStudy[]> {
  try {
    const rows = await sql()`
      SELECT id, title_en, summary_en, original_url, company, trial_phase, published_at,
        tags, external_id, trial_status, study_type, enrollment_count, start_date,
        completion_date, conditions, interventions, countries, results_available, source_confidence
      FROM news_items ni
      WHERE ni.status='published' AND ni.source_type='clinical_trial' AND (
  COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', ni.title_en, ni.summary_en,
      array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
        AND ni.countries IS NOT NULL
        AND EXISTS (SELECT 1 FROM unnest(countries) AS country WHERE lower(btrim(country))='iran')
      ORDER BY published_at DESC NULLS LAST, title_en ASC
      LIMIT 1000
    `;
    return rows as PipelineStudy[];
  } catch { throw new Error("PCELL_GETIRANPIPELINESTUDIES_UNAVAILABLE"); }
}



const cachedGetIranPipelineStudies = unstable_cache(
  async () => loadGetIranPipelineStudies(),
  ["pcell-get-iran-pipeline-studies-v1"],
  { revalidate: 300 },
);

export type IranPipelineStudiesResult = { studies: PipelineStudy[]; available: boolean; registryFallback: boolean };

export async function getIranPipelineStudiesWithStatus(): Promise<IranPipelineStudiesResult> {
  try {
    return { studies: await cachedGetIranPipelineStudies(), available: true, registryFallback: false };
  } catch {
    try {
      const trials = await searchClinicalTrialsRegistryFallback("", 100, "Iran");
      const studies: PipelineStudy[] = trials
        .filter((trial) => (trial.countries || []).some((country) => country.trim().toLocaleLowerCase() === "iran"))
        .map((trial) => ({
          id: trial.id, title_en: trial.title_en, summary_en: trial.summary_en,
          original_url: trial.original_url, company: trial.company, trial_phase: trial.trial_phase,
          published_at: trial.published_at, source_type: "clinical_trial", source_name: "ClinicalTrials.gov",
          tags: [], external_id: trial.external_id, trial_status: trial.trial_status,
          study_type: trial.study_type, enrollment_count: trial.enrollment_count,
          start_date: trial.start_date_raw, completion_date: trial.completion_date_raw,
          conditions: trial.conditions || [], interventions: trial.interventions || [],
          countries: trial.countries || [], source_confidence: "registry_record",
        }));
      return { studies, available: true, registryFallback: true };
    } catch (error) {
      console.error("[PCELL] Iran pipeline registry fallback unavailable.", error instanceof Error ? error.name : "UnknownError");
      return { studies: [], available: false, registryFallback: false };
    }
  }
}

export type TrialChangeEvent = {
  id: number; external_id: string; original_url: string; company: string | null;
  source_name: string | null; field_name: string; old_value: unknown; new_value: unknown;
  detected_at: string;
};

export type TrialChangeFeed = { events: TrialChangeEvent[]; available: boolean };

export type CompanyTrialChangeEvent = {
  id: number;
  nct_id: string;
  title: string;
  source_url: string;
  change_type: string;
  previous_data: Record<string, unknown> | null;
  current_data: Record<string, unknown> | null;
  detected_at: string;
};

export type CompanyTrialChangeFeed = { events: CompanyTrialChangeEvent[]; available: boolean };

export async function getCompanyTrialChanges(company: string, entityKey?: string | null): Promise<CompanyTrialChangeFeed> {
  try {
    const rows = await sql()`
      SELECT DISTINCT ev.id, ev.nct_id, ev.title, ev.source_url, ev.change_type,
        ev.previous_data, ev.current_data, ev.detected_at
      FROM trial_change_events ev
      JOIN news_items ni
        ON upper(COALESCE(ni.external_id, '')) = upper(ev.nct_id)
        AND ni.source_type = 'clinical_trial'
        AND ni.status = 'published' AND (
  COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', ni.title_en, ni.summary_en,
      array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
      WHERE (
        lower(COALESCE(ni.company, '')) = lower(${company})
        OR (
          ${entityKey ?? null}::text IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM story_entity_links l
            WHERE l.news_item_id = ni.id
              AND l.entity_key = ${entityKey ?? null}
              AND l.confidence IN ('high', 'medium')
          )
        )
      )
      ORDER BY ev.detected_at DESC, ev.id DESC
      LIMIT 100
    `;
    return { events: rows as CompanyTrialChangeEvent[], available: true };
  } catch (error) {
    console.error("[PCELL] Failed to load company trial change history", error);
    return { events: [], available: false };
  }
}

export async function getRecentTrialChanges(): Promise<TrialChangeFeed> {
  try {
    const rows = await sql()`
      SELECT DISTINCT ev.id, ev.external_id, ev.original_url, ev.company, ev.source_name,
        ev.field_name, ev.old_value, ev.new_value, ev.detected_at
      FROM trial_field_change_events ev
      JOIN news_items ni ON ni.original_url=ev.original_url
        AND ni.status='published' AND ni.source_type='clinical_trial'
        AND (
  COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', ni.title_en, ni.summary_en,
      array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
      ORDER BY ev.detected_at DESC, ev.id DESC
      LIMIT 100
    `;
    return { events: rows as TrialChangeEvent[], available: true };
  } catch (error) {
    console.error("[PCELL] Failed to load trial field-change history", error);
    return { events: [], available: false };
  }
}

async function loadRegulatoryProducts(): Promise<ProductRecord[]> {
  const rows = await sql()`
    SELECT id, title_en, summary_en, original_url, company, source_name, published_at, tags
    FROM news_items ni
    WHERE ni.status='published' AND ni.tags && ARRAY['fda','licensed-product','ema','article-57'] AND (
      COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
      OR concat_ws(' ', ni.title_en, ni.summary_en,
        array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
        '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
    )
    ORDER BY published_at DESC NULLS LAST, title_en ASC LIMIT 250
  `;
  return rows as ProductRecord[];
}

const cachedRegulatoryProducts = unstable_cache(
  async () => loadRegulatoryProducts(),
  ["pcell-regulatory-products-v2"],
  { revalidate: 900 },
);

export type RegulatoryProductsFeed = { products: ProductRecord[]; available: boolean };

/** Distinguish a successfully queried empty registry from a database outage or quota failure. */
export async function getRegulatoryProductsWithStatus(): Promise<RegulatoryProductsFeed> {
  try {
    return { products: await cachedRegulatoryProducts(), available: true };
  } catch {
    return { products: [], available: false };
  }
}

/** Backwards-compatible list helper for existing consumers. */
export async function getRegulatoryProducts(): Promise<ProductRecord[]> {
  const result = await getRegulatoryProductsWithStatus();
  return result.products;
}

export async function getProductEvidence(productTitle: string, manufacturer: string | null, productId?: number): Promise<PipelineStudy[]> {
  // Product names are matched as complete text tokens, not loose substrings.
  const safeProduct = productTitle.trim().replace(/[^\p{L}\p{N} -]/gu, "");
  if (safeProduct.length < 3) return [];
  const productPattern = "(^|[^[:alnum:]])" + safeProduct + "([^[:alnum:]]|$)";
  try {
    const rows = await sql()`
      WITH product_source AS (
        SELECT ni.id FROM news_items ni
        WHERE ni.status='published' AND ni.title_en=${productTitle} AND (
  COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', ni.title_en, ni.summary_en,
      array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
          AND tags && ARRAY['fda','licensed-product','ema','article-57']
          AND (${productId ?? null}::bigint IS NULL OR id=${productId ?? null})
        ORDER BY id DESC LIMIT 1
      )
      SELECT ni.id, ni.title_en, ni.summary_en, ni.original_url, ni.company,
        ni.trial_phase, ni.published_at, ni.source_type, ni.source_name,
        ni.external_id, ni.trial_status,
        CASE
          WHEN coalesce(ni.title_en, '') ~* ${productPattern} THEN 'title_en'
          WHEN coalesce(ni.summary_en, '') ~* ${productPattern} THEN 'summary_en'
          WHEN array_to_string(coalesce(ni.interventions, '{}'::text[]), ' ') ~* ${productPattern} THEN 'interventions'
          ELSE 'company'
        END AS evidence_field,
        ${productTitle}::text AS evidence_value,
        CASE WHEN
          coalesce(ni.title_en, '') ~* ${productPattern}
          OR coalesce(ni.summary_en, '') ~* ${productPattern}
          OR array_to_string(coalesce(ni.interventions, '{}'::text[]), ' ') ~* ${productPattern}
          THEN 'exact-product-name-text-match' ELSE 'manufacturer-name-only' END AS link_confidence
      FROM news_items ni
      WHERE ni.status='published' AND (
  COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', ni.title_en, ni.summary_en,
      array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
        AND ni.id <> coalesce((SELECT id FROM product_source), -1)
        AND (
          coalesce(ni.title_en, '') ~* ${productPattern}
          OR coalesce(ni.summary_en, '') ~* ${productPattern}
          OR array_to_string(coalesce(ni.interventions, '{}'::text[]), ' ') ~* ${productPattern}
          OR (${manufacturer}::text IS NOT NULL AND lower(coalesce(ni.company, ''))=lower(${manufacturer}))
        )
      ORDER BY CASE WHEN
        coalesce(ni.title_en, '') ~* ${productPattern}
        OR coalesce(ni.summary_en, '') ~* ${productPattern}
        OR array_to_string(coalesce(ni.interventions, '{}'::text[]), ' ') ~* ${productPattern}
        THEN 0 ELSE 1 END,
        ni.published_at DESC NULLS LAST, ni.id DESC
      LIMIT 100
    `;
    return rows as PipelineStudy[];
  } catch { return []; }
}

export async function getEvidenceCompanies(): Promise<EvidenceCompany[]> {
  try {
    const rows = await sql()`
      SELECT company, COUNT(*)::int AS record_count,
        ARRAY_AGG(DISTINCT source_type ORDER BY source_type) AS evidence_types,
        MAX(published_at) AS latest_at
      FROM news_items ni
      WHERE ni.status='published' AND ni.company IS NOT NULL AND btrim(ni.company) <> '' AND (
  COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', ni.title_en, ni.summary_en,
      array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
      GROUP BY ni.company HAVING COUNT(DISTINCT source_type) > 1
      ORDER BY COUNT(DISTINCT source_type) DESC, COUNT(*) DESC LIMIT 100
    `;
    return rows as EvidenceCompany[];
  } catch { return []; }
}

// Preserve Unicode letters and digits in generated detail URLs (including Persian names).
const intelligenceSlug = (name: string) =>
  encodeURIComponent(name.toLocaleLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, ""));

export function companySlug(name: string) {
  return intelligenceSlug(name);
}
export function productSlug(name: string) {
  return intelligenceSlug(name);
}

export type StoryEvidence = {
  title: string | null;
  url: string | null;
  publisher_url?: string | null;
  source: string | null;
  publisher_host: string;
  evidence_tier: string;
  published_at: string | null;
};
export type StoryEvidenceGroup = {
  candidate_key: string;
  headline: string;
  evidence_count: number;
  distinct_sources: number;
  primary_count: number;
  research_count: number;
  secondary_count: number;
  verification_status: string;
  evidence: StoryEvidence[];
  conflict_flags: Array<{
    type: string;
    label?: string;
    interpretation: string;
    side_a?: string;
    side_b?: string;
    hosts?: string[];
    sources?: Array<{ host: string; title: string | null; url: string | null }>;
    source_a?: { host: string; title: string | null; url: string | null };
    source_b?: { host: string; title: string | null; url: string | null };

  }>;
  refreshed_at: string;
};
export type StoryEvidenceFeed = { groups: StoryEvidenceGroup[]; available: boolean };

async function loadStoryEvidenceGroups(): Promise<StoryEvidenceFeed> {
  try {
    const rows = await sql()(`
      SELECT candidate_key, headline, evidence_count, distinct_sources,
        primary_count, research_count, secondary_count, verification_status,
        evidence, conflict_flags, refreshed_at
      FROM story_evidence_groups
      ORDER BY refreshed_at DESC, distinct_sources DESC
      LIMIT 30
    `);
    const groups = (rows as StoryEvidenceGroup[]).filter((group) => isCgtRelevantText([group.headline, ...(group.evidence || []).map((item) => item.title || "")].join(" ")));
    return { groups, available: true };
  } catch (error) {
    console.error("[PCELL] Failed to load cross-source evidence groups", error);
    return { groups: [], available: false };
  }
}



const cachedStoryEvidenceGroups = unstable_cache(
  async () => {
    const result = await loadStoryEvidenceGroups();
    if (!result.available) throw new Error("PCELL_STORY_EVIDENCE_UNAVAILABLE");
    return result;
  },
  ["pcell-story-evidence-groups-v1"],
  { revalidate: 900 },
);

export async function getStoryEvidenceGroups(): Promise<StoryEvidenceFeed> {
  try {
    return await cachedStoryEvidenceGroups();
  } catch {
    return { groups: [], available: false };
  }
}


export type EntityGraphEvidenceRecord = {
  title: string;
  url: string;
  source: string | null;
  source_type: string | null;
  evidence_field: string | null;
  evidence_value: string | null;
  confidence: string | null;
  external_id: string | null;
  published_at: string | null;
};

export type EntityGraphRow = {
  entity_key: string;
  entity_type: string;
  canonical_name: string;
  record_count: number;
  records: EntityGraphEvidenceRecord[];
};

export type EntityGraphFeed = { rows: EntityGraphRow[]; available: boolean };

async function loadEntityGraphSummary(): Promise<EntityGraphFeed> {
  try {
    const rows = await sql()`
      SELECT e.entity_key, e.entity_type, e.canonical_name,
        COUNT(DISTINCT ni.id)::int AS record_count,
        COALESCE(
          json_agg(DISTINCT jsonb_build_object(
            'title', ni.title_en, 'url', ni.original_url,
            'source', ni.source_name, 'source_type', ni.source_type,
            'evidence_field', l.evidence_field, 'evidence_value', l.evidence_value,
            'confidence', l.confidence, 'external_id', ni.external_id,
            'published_at', ni.published_at
          )) FILTER (WHERE ni.id IS NOT NULL),
          '[]'::json
        ) AS records
      FROM intelligence_entities e
      LEFT JOIN story_entity_links l ON l.entity_key=e.entity_key
      LEFT JOIN news_items ni ON ni.id=l.news_item_id AND ni.status='published' AND (
  COALESCE(ni.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', ni.title_en, ni.summary_en,
      array_to_string(ni.conditions, ' '), array_to_string(ni.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
      GROUP BY e.entity_key, e.entity_type, e.canonical_name
      HAVING COUNT(DISTINCT ni.id) > 0
      ORDER BY e.entity_type ASC, COUNT(DISTINCT ni.id) DESC, e.canonical_name ASC
      LIMIT 60
    `;
    return { rows: rows as EntityGraphRow[], available: true };
  } catch (error) {
    console.error("[PCELL] Failed to load entity graph summary", error);
    return { rows: [], available: false };
  }
}



const cachedEntityGraphSummary = unstable_cache(
  async () => {
    const result = await loadEntityGraphSummary();
    if (!result.available) throw new Error("PCELL_ENTITY_GRAPH_UNAVAILABLE");
    return result;
  },
  ["pcell-entity-graph-summary-v1"],
  { revalidate: 900 },
);

export async function getEntityGraphSummary(): Promise<EntityGraphFeed> {
  try {
    return await cachedEntityGraphSummary();
  } catch {
    return { rows: [], available: false };
  }
}


export type PatentTrialEvidenceLink = {
  patent_id: number;
  patent_title: string;
  patent_url: string;
  patent_source: string | null;
  patent_external_id: string | null;
  trial_id: number;
  trial_title: string;
  trial_url: string;
  trial_external_id: string;
  trial_status: string | null;
  trial_phase: string | null;
  evidence_value: string;
  evidence_field: string;
};

export type PatentTrialEvidenceFeed = {
  links: PatentTrialEvidenceLink[];
  available: boolean;
};

/**
 * Only joins a patent to a trial when the patent record itself explicitly
 * contains the exact ClinicalTrials.gov NCT identifier.
 */
async function loadPatentTrialEvidenceLinks(): Promise<PatentTrialEvidenceFeed> {
  try {
    const rows = await sql()`
      WITH patent_references AS (
        SELECT
          p.id AS patent_id,
          p.title_en AS patent_title,
          p.original_url AS patent_url,
          p.source_name AS patent_source,
          p.external_id AS patent_external_id,
          regexp_replace(m.parts[2], '[^A-Z0-9]', '', 'g') AS nct_id,
          string_agg(DISTINCT evidence.field_name, ', ' ORDER BY evidence.field_name) AS evidence_field
        FROM news_items p
        CROSS JOIN LATERAL (
          VALUES
            ('title_en', p.title_en),
            ('summary_en', p.summary_en),
            ('original_url', p.original_url),
            ('external_id', p.external_id)
        ) AS evidence(field_name, field_value)
        CROSS JOIN LATERAL regexp_matches(
          upper(coalesce(evidence.field_value, '')),
          '(^|[^A-Z0-9])(NCT[[:space:]:-]?[0-9]{8})([^A-Z0-9]|$)',
          'g'
        ) AS m(parts)
        WHERE p.status='published' AND p.source_type='patent'
          AND (
  COALESCE(p.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', p.title_en, p.summary_en,
      array_to_string(p.conditions, ' '), array_to_string(p.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
        GROUP BY p.id, p.title_en, p.original_url, p.source_name, p.external_id, m.parts[2]
      )
      SELECT DISTINCT ON (
        COALESCE(NULLIF(p.patent_external_id, ''), NULLIF(p.patent_url, ''), p.patent_title),
        p.nct_id
      )
        p.patent_id, p.patent_title, p.patent_url, p.patent_source,
        p.patent_external_id,
        t.id AS trial_id, t.title_en AS trial_title, t.original_url AS trial_url,
        t.external_id AS trial_external_id, t.trial_status, t.trial_phase,
        p.nct_id AS evidence_value, p.evidence_field
      FROM patent_references p
      JOIN news_items t
        ON t.source_type='clinical_trial'
       AND t.status='published'
       AND upper(t.external_id)=p.nct_id
       AND (
  COALESCE(t.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
  OR concat_ws(' ', t.title_en, t.summary_en,
      array_to_string(t.conditions, ' '), array_to_string(t.interventions, ' ')) ~*
    '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cells?|stem cell transplant|hematopoietic stem cell transplant|haematopoietic stem cell transplant|induced pluripotent stem cell therap|regulatory t cell therap|dendritic cell vaccin|extracellular vesicle therap|exosome therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|\\mcrispr(?:[- ]cas[0-9]+)?\\M|\\maav\\M|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|base editing|prime editing|zinc finger nucleases?|\\mtalens?\\M)'
)
      ORDER BY
        COALESCE(NULLIF(p.patent_external_id, ''), NULLIF(p.patent_url, ''), p.patent_title),
        p.nct_id,
        t.published_at DESC NULLS LAST,
        t.id DESC,
        p.patent_id DESC
      LIMIT 200
    `;
    return { links: rows as PatentTrialEvidenceLink[], available: true };
  } catch (error) {
    console.error("[PCELL] Failed to load explicit patent-trial references", error);
    return { links: [], available: false };
  }
}



export type PatentTrialCandidate = {
  patent_id: number | null;
  patent_title: string;
  patent_url: string | null;
  patent_source: string | null;
  patent_external_id: string | null;
  trial_id: number | null;
  trial_title: string;
  trial_url: string | null;
  trial_external_id: string | null;
  trial_status: string | null;
  trial_phase: string | null;
  shared_targets: string[];
  shared_modalities: string[];
  link_type: "candidate_shared_target_and_modality";
  confidence: "candidate";
};

export type PatentTrialCandidateFeed = {
  links: PatentTrialCandidate[];
  available: boolean;
  truncated: boolean;
};

/**
 * Candidate matches are separate from explicit NCT references. They require
 * both a shared curated molecular target and a shared CGT modality.
 */
async function loadPatentTrialCandidates(): Promise<PatentTrialCandidateFeed> {
  try {
    const rows = await sql()`SELECT
        id, source_type, status, external_id, original_url, source_name,
        title_en, summary_en, tags, conditions, interventions,
        trial_status, trial_phase
      FROM news_items
      WHERE status='published'
        AND source_type IN ('patent','clinical_trial')
        AND concat_ws(' ', title_en, summary_en,
              array_to_string(COALESCE(tags, ARRAY[]::text[]), ' '),
              array_to_string(COALESCE(conditions, ARRAY[]::text[]), ' '),
              array_to_string(COALESCE(interventions, ARRAY[]::text[]), ' '))
          ~* '(^|[^A-Z0-9])(CD19|BCMA|TNFRSF17|CD22|CD33|CD30|CD38|CD70|CD123|IL3RA|GPRC5D|CLDN18|MSLN|MUC1|HER2|ERBB2|EGFRvIII|EGFR|GD2|GPC3|PSMA|FOLH1|DLL3|B7-H3|CD276|FOLR1|ROR1|IL13RA2|CD5|CD7|CD20|CD79B|FLT3|TROP2|TACSTD2)([^A-Z0-9]|$)'
        AND concat_ws(' ', title_en, summary_en,
              array_to_string(COALESCE(tags, ARRAY[]::text[]), ' '),
              array_to_string(COALESCE(conditions, ARRAY[]::text[]), ' '),
              array_to_string(COALESCE(interventions, ARRAY[]::text[]), ' '))
          ~* '(CAR[- ]?T|T CAR|chimeric antigen receptor|TCR[- ]?T|T cell receptor|TIL|tumou?r[- ]infiltrating lymphocyte|NK cell|natural killer cell|gene therapy|AAV|lentiviral vector|hematopoietic stem|haematopoietic stem|HSCT|HSC|stem cell transplant|mesenchymal stem|mesenchymal stromal|MSC therapy|Treg|regulatory T cell|dendritic cell vaccin|exosome therapy|extracellular vesicle therapy)'
      ORDER BY published_at DESC NULLS LAST, id DESC
      LIMIT 3000`;
    const ranked = buildPotentialPatentTrialCandidates(rows, 201);
    const truncated = ranked.length > 200;
    return { links: ranked.slice(0, 200), available: true, truncated };
  } catch (error) {
    console.error("[PCELL] Failed to load candidate patent-trial relationships", error instanceof Error ? error.name : "UnknownError");
    return { links: [], available: false, truncated: false };
  }
}

const cachedPatentTrialCandidates = unstable_cache(
  async () => {
    const result = await loadPatentTrialCandidates();
    if (!result.available) throw new Error("PCELL_PATENT_TRIAL_CANDIDATES_UNAVAILABLE");
    return result;
  },
  ["pcell-patent-trial-candidates-v1"],
  { revalidate: 900 },
);

export async function getPatentTrialCandidates(): Promise<PatentTrialCandidateFeed> {
  try {
    return await cachedPatentTrialCandidates();
  } catch {
    return { links: [], available: false, truncated: false };
  }
}


const cachedPatentTrialEvidenceLinks = unstable_cache(
  async () => {
    const result = await loadPatentTrialEvidenceLinks();
    if (!result.available) throw new Error("PCELL_PATENT_TRIAL_EVIDENCE_UNAVAILABLE");
    return result;
  },
  ["pcell-patent-trial-evidence-v1"],
  { revalidate: 900 },
);

export async function getPatentTrialEvidenceLinks(): Promise<PatentTrialEvidenceFeed> {
  try {
    return await cachedPatentTrialEvidenceLinks();
  } catch {
    return { links: [], available: false };
  }
}

