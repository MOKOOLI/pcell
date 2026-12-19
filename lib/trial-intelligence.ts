import { decodeHtmlEntities } from "@/lib/html-entities.mjs";
import { neon } from "@neondatabase/serverless";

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

export async function searchTrialIntelligence(
  query = "",
  nctId = "",
  limit = 40,
  outcomeQuery = "",
  outcomeScope: "all" | "primary" | "secondary" = "all",
) {
  if (!databaseUrl()) return { available: false, changesAvailable: false, trials: [] as TrialRecord[], changes: [] as TrialChange[] };
  const safeLimit = Math.min(100, Math.max(1, Number.isFinite(limit) ? Math.floor(limit) : 40));
  const normalizedNct = /^NCT\\d{8}$/.test(nctId) ? nctId : "";
  const outcomeTerm = outcomeQuery.trim().slice(0, 120);
  const scope = outcomeScope === "primary" || outcomeScope === "secondary" ? outcomeScope : "all";
  try {
    const sql = neon(databaseUrl()!);
    if (normalizedNct) {
      const trials = await sql`SELECT id, external_id, title_en, summary_en, original_url, company, trial_phase, trial_status, study_type, enrollment_count, enrollment_type, start_date_raw, completion_date_raw, primary_completion_date_raw, primary_outcomes, secondary_outcomes, collaborators, published_at FROM news_items WHERE source_type='clinical_trial' AND status='published' AND external_id=${normalizedNct} AND (published_at IS NULL OR published_at <= now() + interval '1 day') LIMIT 1`;
      if (!trials.length) return { available: true, changesAvailable: true, trials: [] as TrialRecord[], changes: [] as TrialChange[] };
      let changes: TrialChange[] = [];
      let changesAvailable = true;
      try {
        const rows = await sql`SELECT field_name, old_value, new_value, detected_at FROM trial_field_change_events WHERE external_id=${normalizedNct} ORDER BY detected_at DESC LIMIT 100`;
        changes = rows as unknown as TrialChange[];
      } catch (changeError) {
        changesAvailable = false;
        console.error("[PCELL] Trial change history query failed:", changeError instanceof Error ? changeError.name : "UnknownError");
      }
      const records = trials as unknown as TrialRecord[];
      return { available: true, changesAvailable, trials: records.map(decodeTrialRecord), changes: changes.map((row) => ({ ...row, field_name: decodeHtmlEntities(row.field_name) })) };
    }

    const term = `%${query.slice(0, 120)}%`;
    const outcomeLike = `%${outcomeTerm}%`;
    const outcomePredicate = scope === "primary"
      ? sql`EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(primary_outcomes, '[]'::jsonb)) AS outcome WHERE outcome->>'measure' ILIKE ${outcomeLike})`
      : scope === "secondary"
        ? sql`EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(secondary_outcomes, '[]'::jsonb)) AS outcome WHERE outcome->>'measure' ILIKE ${outcomeLike})`
        : sql`(EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(primary_outcomes, '[]'::jsonb)) AS outcome WHERE outcome->>'measure' ILIKE ${outcomeLike}) OR EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(secondary_outcomes, '[]'::jsonb)) AS outcome WHERE outcome->>'measure' ILIKE ${outcomeLike}))`;
    const base = sql`SELECT id, external_id, title_en, summary_en, original_url, company, trial_phase, trial_status, study_type, enrollment_count, enrollment_type, start_date_raw, completion_date_raw, primary_completion_date_raw, primary_outcomes, secondary_outcomes, collaborators, published_at FROM news_items WHERE source_type='clinical_trial' AND status='published' AND (published_at IS NULL OR published_at <= now() + interval '1 day')`;
    const trials = query && outcomeTerm
      ? await sql`${base} AND (title_en ILIKE ${term} OR company ILIKE ${term} OR external_id ILIKE ${term}) AND ${outcomePredicate} ORDER BY published_at DESC NULLS LAST LIMIT ${safeLimit}`
      : query
        ? await sql`${base} AND (title_en ILIKE ${term} OR company ILIKE ${term} OR external_id ILIKE ${term}) ORDER BY published_at DESC NULLS LAST LIMIT ${safeLimit}`
        : outcomeTerm
          ? await sql`${base} AND ${outcomePredicate} ORDER BY published_at DESC NULLS LAST LIMIT ${safeLimit}`
          : await sql`${base} ORDER BY published_at DESC NULLS LAST LIMIT ${safeLimit}`;
    return { available: true, changesAvailable: true, trials: (trials as unknown as TrialRecord[]).map(decodeTrialRecord), changes: [] as TrialChange[] };
  } catch (error) {
    console.error("[PCELL] Trial intelligence query failed:", error instanceof Error ? error.name : "UnknownError");
    return { available: false, changesAvailable: false, trials: [] as TrialRecord[], changes: [] as TrialChange[] };
  }
}
