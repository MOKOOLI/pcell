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

export async function searchTrialIntelligence(query = "", nctId = "", limit = 40) {
  if (!databaseUrl()) return { available: false, trials: [] as TrialRecord[], changes: [] as TrialChange[] };
  try {
    const sql = neon(databaseUrl()!);
    if (nctId) {
      const trials = await sql`SELECT id, external_id, title_en, summary_en, original_url, company, trial_phase, trial_status, study_type, enrollment_count, enrollment_type, start_date_raw, completion_date_raw, primary_completion_date_raw, primary_outcomes, secondary_outcomes, collaborators, published_at FROM news_items WHERE source_type='clinical_trial' AND status='published' AND external_id=${nctId} LIMIT 1`;
      if (!trials.length) return { available: true, trials: [] as TrialRecord[], changes: [] as TrialChange[] };
      const changes = await sql`SELECT field_name, old_value, new_value, detected_at FROM trial_field_change_events WHERE external_id=${nctId} ORDER BY detected_at DESC LIMIT 100`;
      return { available: true, trials: trials as unknown as TrialRecord[], changes: changes as unknown as TrialChange[] };
    }
    const term = `%${query.slice(0, 120)}%`;
    const trials = query
      ? await sql`SELECT id, external_id, title_en, summary_en, original_url, company, trial_phase, trial_status, study_type, enrollment_count, enrollment_type, start_date_raw, completion_date_raw, primary_completion_date_raw, primary_outcomes, secondary_outcomes, collaborators, published_at FROM news_items WHERE source_type='clinical_trial' AND status='published' AND (title_en ILIKE ${term} OR company ILIKE ${term} OR external_id ILIKE ${term}) ORDER BY published_at DESC NULLS LAST LIMIT ${limit}`
      : await sql`SELECT id, external_id, title_en, summary_en, original_url, company, trial_phase, trial_status, study_type, enrollment_count, enrollment_type, start_date_raw, completion_date_raw, primary_completion_date_raw, primary_outcomes, secondary_outcomes, collaborators, published_at FROM news_items WHERE source_type='clinical_trial' AND status='published' ORDER BY published_at DESC NULLS LAST LIMIT ${limit}`;
    return { available: true, trials: trials as unknown as TrialRecord[], changes: [] as TrialChange[] };
  } catch (error) {
    console.error("[PCELL] Trial intelligence query failed:", error instanceof Error ? error.name : "UnknownError");
    return { available: false, trials: [] as TrialRecord[], changes: [] as TrialChange[] };
  }
}
