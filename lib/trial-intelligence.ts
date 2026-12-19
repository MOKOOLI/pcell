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

async function loadTrialByNct(nctId: string) {
  if (!databaseUrl()) throw new Error("PCELL_TRIAL_DATABASE_NOT_CONFIGURED");
  const sql = neon(databaseUrl()!);
  const trials = await sql`SELECT id, external_id, title_en, summary_en, original_url, company, trial_phase, trial_status, study_type, enrollment_count, enrollment_type, start_date_raw, completion_date_raw, primary_completion_date_raw, primary_outcomes, secondary_outcomes, collaborators, published_at FROM news_items WHERE source_type='clinical_trial' AND status='published' AND external_id=${nctId} AND (published_at IS NULL OR published_at <= now() + interval '1 day') LIMIT 1`;
  const changes = trials.length
    ? await sql`SELECT field_name, old_value, new_value, detected_at FROM trial_field_change_events WHERE external_id=${nctId} ORDER BY detected_at DESC LIMIT 100`
    : [];
  return {
    trials: (trials as unknown as TrialRecord[]).map(decodeTrialRecord),
    changes: (changes as unknown as TrialChange[]).map((row) => ({ ...row, field_name: decodeHtmlEntities(row.field_name) })),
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
  if (!databaseUrl()) return { available: false, changesAvailable: false, trials: [] as TrialRecord[], changes: [] as TrialChange[] };
  const safeLimit = Math.min(100, Math.max(1, Number.isFinite(limit) ? Math.floor(limit) : 40));
  const normalizedNct = /^NCT\d{8}$/.test(nctId) ? nctId : "";
  const normalizedQuery = query.trim().slice(0, 120);
  const outcomeTerm = outcomeQuery.trim().slice(0, 120);
  const scope = outcomeScope === "primary" || outcomeScope === "secondary" ? outcomeScope : "all";
  try {
    if (normalizedNct) {
      try {
        const result = await cachedTrialByNct(normalizedNct);
        return { available: true, changesAvailable: true, trials: result.trials, changes: result.changes };
      } catch (cacheError) {
        // A failed history read must not be cached as a successful empty history.
        console.error("[PCELL] Cached trial history unavailable; retrying trial-only read:", cacheError instanceof Error ? cacheError.name : "UnknownError");
        const sql = neon(databaseUrl()!);
        const trials = await sql`SELECT id, external_id, title_en, summary_en, original_url, company, trial_phase, trial_status, study_type, enrollment_count, enrollment_type, start_date_raw, completion_date_raw, primary_completion_date_raw, primary_outcomes, secondary_outcomes, collaborators, published_at FROM news_items WHERE source_type='clinical_trial' AND status='published' AND external_id=${normalizedNct} AND (published_at IS NULL OR published_at <= now() + interval '1 day') LIMIT 1`;
        return {
          available: true,
          changesAvailable: false,
          trials: (trials as unknown as TrialRecord[]).map(decodeTrialRecord),
          changes: [] as TrialChange[],
        };
      }
    }

    const trials = await cachedTrialSearch(normalizedQuery, safeLimit, outcomeTerm, scope);
    return { available: true, changesAvailable: true, trials, changes: [] as TrialChange[] };
  } catch (error) {
    console.error("[PCELL] Trial intelligence query failed:", error instanceof Error ? error.name : "UnknownError");
    return { available: false, changesAvailable: false, trials: [] as TrialRecord[], changes: [] as TrialChange[] };
  }
}
