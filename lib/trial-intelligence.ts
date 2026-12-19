import { decodeHtmlEntities } from "@/lib/html-entities.mjs";
import { neon } from "@neondatabase/serverless";
import { unstable_cache } from "next/cache";

const databaseUrl = () => process.env.DATABASE_URL;

export type TrialOutcome = { measure: string; type?: string; description?: string; timeFrame?: string; population?: string };
export type TrialCollaborator = { name: string; class?: string };
export type TrialRecord = {
  id: number; external_id: string; title_en: string; summary_en: string | null;
  original_url: string; company: string | null; trial_phase: string | null;
  trial_status: string | null; study_type: string | null; enrollment_count: number | null;
  enrollment_type: string | null; start_date_raw: string | null; completion_date_raw: string | null;
  primary_completion_date_raw: string | null; primary_outcomes: TrialOutcome[];
  secondary_outcomes: TrialOutcome[]; collaborators: TrialCollaborator[];
  published_at: string | null;
  registry_fallback?: boolean;
};
export type TrialChange = { field_name: string; old_value: unknown; new_value: unknown; detected_at: string };

function decodeTrialRecord(row: TrialRecord): TrialRecord {
  const decodeOutcome = (outcome: TrialOutcome): TrialOutcome => ({
    ...outcome,
    measure: decodeHtmlEntities(outcome.measure),
    description: outcome.description ? decodeHtmlEntities(outcome.description) : undefined,
    timeFrame: outcome.timeFrame ? decodeHtmlEntities(outcome.timeFrame) : undefined,
  });
  return {
    ...row,
    title_en: decodeHtmlEntities(row.title_en),
    summary_en: row.summary_en ? decodeHtmlEntities(row.summary_en) : null,
    company: row.company ? decodeHtmlEntities(row.company) : null,
    primary_outcomes: (row.primary_outcomes || []).map(decodeOutcome),
    secondary_outcomes: (row.secondary_outcomes || []).map(decodeOutcome),
    collaborators: (row.collaborators || []).map((collaborator) => ({
      ...collaborator,
      name: decodeHtmlEntities(collaborator.name),
      class: collaborator.class ? decodeHtmlEntities(collaborator.class) : undefined,
    })),
  };
}

async function loadTrialSearch(query: string, limit: number, outcomeTerm: string, scope: "all" | "primary" | "secondary") {
  if (!databaseUrl()) throw new Error("PCELL_TRIAL_DATABASE_NOT_CONFIGURED");
  const sql = neon(databaseUrl()!);
  const term = `%${query}%`;
  const outcomeLike = `%${outcomeTerm}%`;
  const trials = await sql`SELECT id, external_id, title_en, summary_en, original_url, company, trial_phase, trial_status, study_type, enrollment_count, enrollment_type, start_date_raw, completion_date_raw, primary_completion_date_raw, primary_outcomes, secondary_outcomes, collaborators, published_at
    FROM news_items
    WHERE source_type='clinical_trial' AND status='published'
      AND (published_at IS NULL OR published_at <= now() + interval '1 day')
      AND (${query === ""} OR title_en ILIKE ${term} OR company ILIKE ${term} OR external_id ILIKE ${term})
      AND (${outcomeTerm === ""} OR CASE
        WHEN ${scope} = 'primary' THEN EXISTS (
          SELECT 1 FROM jsonb_array_elements(COALESCE(primary_outcomes, '[]'::jsonb)) AS outcome
          WHERE outcome->>'measure' ILIKE ${outcomeLike}
        )
        WHEN ${scope} = 'secondary' THEN EXISTS (
          SELECT 1 FROM jsonb_array_elements(COALESCE(secondary_outcomes, '[]'::jsonb)) AS outcome
          WHERE outcome->>'measure' ILIKE ${outcomeLike}
        )
        ELSE (
          EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(primary_outcomes, '[]'::jsonb)) AS outcome WHERE outcome->>'measure' ILIKE ${outcomeLike})
          OR EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(secondary_outcomes, '[]'::jsonb)) AS outcome WHERE outcome->>'measure' ILIKE ${outcomeLike})
        )
      END)
    ORDER BY published_at DESC NULLS LAST LIMIT ${limit}`;
  return (trials as unknown as TrialRecord[]).map(decodeTrialRecord);
}

type RegistryStudy = { protocolSection?: Record<string, any> };

async function loadClinicalTrialsRegistryRecord(nctId: string): Promise<TrialRecord | null> {
  const response = await fetch(`https://clinicaltrials.gov/api/v2/studies/${nctId}`, {
    headers: { Accept: "application/json", "User-Agent": "PCELL-Research-Index/2.0" },
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(12000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`ClinicalTrials.gov HTTP ${response.status}`);
  const payload = await response.json() as RegistryStudy;
  const protocol = payload.protocolSection || {};
  const identification = protocol.identificationModule || {};
  const description = protocol.descriptionModule || {};
  const status = protocol.statusModule || {};
  const design = protocol.designModule || {};
  const enrollment = design.enrollmentInfo || {};
  const sponsor = protocol.sponsorCollaboratorsModule || {};
  const outcomes = protocol.outcomesModule || {};
  if (identification.nctId !== nctId || typeof identification.briefTitle !== "string") return null;
  const mapOutcomes = (items: any[] | undefined): TrialOutcome[] => (Array.isArray(items) ? items : []).map((item) => ({
    measure: typeof item.measure === "string" ? item.measure : "Not reported",
    description: typeof item.description === "string" ? item.description : undefined,
    timeFrame: typeof item.timeFrame === "string" ? item.timeFrame : undefined,
  }));
  const collaborators = Array.isArray(sponsor.collaborators)
    ? sponsor.collaborators.flatMap((item: any) => typeof item.name === "string" ? [{ name: item.name, class: item.class }] : [])
    : [];
  return decodeTrialRecord({
    id: 0,
    external_id: nctId,
    title_en: identification.briefTitle,
    summary_en: typeof description.briefSummary === "string" ? description.briefSummary : null,
    original_url: `https://clinicaltrials.gov/study/${nctId}`,
    company: typeof sponsor.leadSponsor?.name === "string" ? sponsor.leadSponsor.name : null,
    trial_phase: Array.isArray(design.phases) ? design.phases.join(", ") : null,
    trial_status: typeof status.overallStatus === "string" ? status.overallStatus : null,
    study_type: typeof design.studyType === "string" ? design.studyType : null,
    enrollment_count: typeof enrollment.count === "number" ? enrollment.count : null,
    enrollment_type: typeof enrollment.type === "string" ? enrollment.type : null,
    start_date_raw: status.startDateStruct?.date || null,
    completion_date_raw: status.completionDateStruct?.date || null,
    primary_completion_date_raw: status.primaryCompletionDateStruct?.date || null,
    primary_outcomes: mapOutcomes(outcomes.primaryOutcomes),
    secondary_outcomes: mapOutcomes(outcomes.secondaryOutcomes),
    collaborators,
    published_at: status.lastUpdatePostDateStruct?.date || status.studyFirstPostDateStruct?.date || null,
    registry_fallback: true,
  });
}

async function loadTrialByNct(nctId: string) {
  if (!databaseUrl()) throw new Error("PCELL_TRIAL_DATABASE_NOT_CONFIGURED");
  const sql = neon(databaseUrl()!);
  const trials = await sql`SELECT id, external_id, title_en, summary_en, original_url, company, trial_phase, trial_status, study_type, enrollment_count, enrollment_type, start_date_raw, completion_date_raw, primary_completion_date_raw, primary_outcomes, secondary_outcomes, collaborators, published_at FROM news_items WHERE source_type='clinical_trial' AND status='published' AND external_id=${nctId} AND (published_at IS NULL OR published_at <= now() + interval '1 day') LIMIT 1`;

  // Trial details and change history are independent capabilities. If the history
  // table is temporarily unavailable, preserve the successfully loaded trial and
  // report history as unavailable rather than discarding the detail page.
  let changes: unknown[] = [];
  let changesAvailable = true;
  if (trials.length) {
    try {
      changes = await sql`SELECT field_name, old_value, new_value, detected_at FROM trial_field_change_events WHERE external_id=${nctId} ORDER BY detected_at DESC LIMIT 100`;
    } catch (error) {
      changesAvailable = false;
      console.error("[PCELL] Trial change history unavailable.", error instanceof Error ? error.name : "UnknownError");
    }
  }

  return {
    trials: (trials as unknown as TrialRecord[]).map(decodeTrialRecord),
    changes: (changes as unknown as TrialChange[]).map((row) => ({ ...row, field_name: decodeHtmlEntities(row.field_name) })),
    changesAvailable,
  };
}

const cachedTrialSearch = unstable_cache(
  async (query: string, limit: number, outcomeTerm: string, scope: "all" | "primary" | "secondary") =>
    loadTrialSearch(query, limit, outcomeTerm, scope),
  ["pcell-trial-intelligence-search-v1"],
  { revalidate: 60 },
);

const cachedTrialByNct = unstable_cache(
  async (nctId: string) => loadTrialByNct(nctId),
  ["pcell-trial-intelligence-nct-v1"],
  { revalidate: 120 },
);

export async function searchTrialIntelligence(
  query = "",
  nctId = "",
  limit = 40,
  outcomeQuery = "",
  outcomeScope: "all" | "primary" | "secondary" = "all",
) {
  const safeLimit = Math.min(100, Math.max(1, Number.isFinite(limit) ? Math.floor(limit) : 40));
  const normalizedNct = /^NCT\\d{8}$/.test(nctId) ? nctId : "";
  const normalizedQuery = query.trim().slice(0, 120);
  const outcomeTerm = outcomeQuery.trim().slice(0, 120);
  const scope = outcomeScope === "primary" || outcomeScope === "secondary" ? outcomeScope : "all";

  if (normalizedNct) {
    if (databaseUrl()) {
      try {
        const result = await cachedTrialByNct(normalizedNct);
        if (result.trials[0]) {
          return { available: true, changesAvailable: result.changesAvailable, trials: result.trials, changes: result.changes };
        }
      } catch (error) {
        console.error("[PCELL] Cached trial detail unavailable; trying the public registry.", error instanceof Error ? error.name : "UnknownError");
      }
    }
    try {
      const registryTrial = await loadClinicalTrialsRegistryRecord(normalizedNct);
      return {
        available: Boolean(registryTrial),
        changesAvailable: false,
        trials: registryTrial ? [registryTrial] : [] as TrialRecord[],
        changes: [] as TrialChange[],
      };
    } catch (error) {
      console.error("[PCELL] ClinicalTrials.gov fallback unavailable.", error instanceof Error ? error.name : "UnknownError");
      return { available: false, changesAvailable: false, trials: [] as TrialRecord[], changes: [] as TrialChange[] };
    }
  }

  if (!databaseUrl()) return { available: false, changesAvailable: false, trials: [] as TrialRecord[], changes: [] as TrialChange[] };
  try {
    const trials = await cachedTrialSearch(normalizedQuery, safeLimit, outcomeTerm, scope);
    return { available: true, changesAvailable: true, trials, changes: [] as TrialChange[] };
  } catch (error) {
    console.error("[PCELL] Trial intelligence query failed:", error instanceof Error ? error.name : "UnknownError");
    return { available: false, changesAvailable: false, trials: [] as TrialRecord[], changes: [] as TrialChange[] };
  }
}
