import { decodeHtmlEntities } from "@/lib/html-entities.mjs";
import { matchesTrialSearchIntent } from "@/lib/trial-query-relevance.mjs";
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
  countries?: string[];
  conditions?: string[];
  interventions?: string[];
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
  const trials = await sql`SELECT id, external_id, title_en, summary_en, original_url, company, trial_phase, trial_status, study_type, enrollment_count, enrollment_type, start_date_raw, completion_date_raw, primary_completion_date_raw, primary_outcomes, secondary_outcomes, collaborators, published_at, conditions, interventions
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
    ORDER BY published_at DESC NULLS LAST LIMIT ${Math.min(300, limit * 3)}`;
  return (trials as unknown as TrialRecord[])
    .map(decodeTrialRecord)
    .filter((trial) => matchesTrialSearchIntent(trial, query))
    .slice(0, limit);
}

type RegistryStudy = { protocolSection?: unknown };
type RegistryRecord = Record<string, unknown>;
function asRecord(value: unknown): RegistryRecord { return value && typeof value === "object" && !Array.isArray(value) ? value as RegistryRecord : {}; }
function recordAt(source: RegistryRecord, key: string): RegistryRecord { return asRecord(source[key]); }
function stringAt(source: RegistryRecord, key: string): string | null { return typeof source[key] === "string" ? source[key] as string : null; }
function dateAt(source: RegistryRecord, key: string): string | null { return stringAt(recordAt(source, key), "date"); }
function mapRegistryOutcomes(value: unknown): TrialOutcome[] {
  if (!Array.isArray(value)) return [];
  return value.map((entry: unknown) => { const item = asRecord(entry); return { measure: stringAt(item, "measure") || "Not reported", description: stringAt(item, "description") || undefined, timeFrame: stringAt(item, "timeFrame") || undefined }; });
}
function mapRegistryStudy(study: RegistryStudy, expectedNct?: string): TrialRecord | null {
  const protocol = asRecord(study.protocolSection);
  const identification = recordAt(protocol, "identificationModule");
  const description = recordAt(protocol, "descriptionModule");
  const status = recordAt(protocol, "statusModule");
  const design = recordAt(protocol, "designModule");
  const enrollment = recordAt(design, "enrollmentInfo");
  const sponsor = recordAt(protocol, "sponsorCollaboratorsModule");
  const leadSponsor = recordAt(sponsor, "leadSponsor");
  const outcomes = recordAt(protocol, "outcomesModule");
  const locations = recordAt(protocol, "contactsLocationsModule");
  const conditionsModule = recordAt(protocol, "conditionsModule");
  const armsModule = recordAt(protocol, "armsInterventionsModule");
  const nctId = stringAt(identification, "nctId");
  const title = stringAt(identification, "briefTitle");
  if (!nctId || !/^NCT\d{8}$/.test(nctId) || (expectedNct && nctId !== expectedNct) || !title) return null;
  const phases = design.phases;
  const countries = Array.isArray(locations.locations) ? locations.locations.flatMap((entry: unknown) => { const country = stringAt(asRecord(entry), "country"); return country ? [country] : []; }) : [];
  const conditions = Array.isArray(conditionsModule.conditions) ? conditionsModule.conditions.filter((value): value is string => typeof value === "string") : [];
  const interventions = Array.isArray(armsModule.interventions) ? armsModule.interventions.flatMap((entry: unknown) => { const name = stringAt(asRecord(entry), "name"); return name ? [name] : []; }) : [];
  const collaborators = Array.isArray(sponsor.collaborators) ? sponsor.collaborators.flatMap((entry: unknown) => { const item = asRecord(entry); const name = stringAt(item, "name"); return name ? [{ name, class: stringAt(item, "class") || undefined }] : []; }) : [];
  return decodeTrialRecord({
    id: 0, external_id: nctId, title_en: title, summary_en: stringAt(description, "briefSummary"),
    original_url: `https://clinicaltrials.gov/study/${nctId}`, company: stringAt(leadSponsor, "name"),
    trial_phase: Array.isArray(phases) ? phases.filter((phase): phase is string => typeof phase === "string").join(", ") || null : null,
    trial_status: stringAt(status, "overallStatus"), study_type: stringAt(design, "studyType"),
    enrollment_count: typeof enrollment.count === "number" ? enrollment.count : null, enrollment_type: stringAt(enrollment, "type"),
    start_date_raw: dateAt(status, "startDateStruct"), completion_date_raw: dateAt(status, "completionDateStruct"), primary_completion_date_raw: dateAt(status, "primaryCompletionDateStruct"),
    primary_outcomes: mapRegistryOutcomes(outcomes.primaryOutcomes), secondary_outcomes: mapRegistryOutcomes(outcomes.secondaryOutcomes), collaborators,
    countries, conditions, interventions,
    published_at: dateAt(status, "lastUpdatePostDateStruct") || dateAt(status, "studyFirstPostDateStruct"), registry_fallback: true,
  });
}
async function loadClinicalTrialsRegistryRecord(nctId: string): Promise<TrialRecord | null> {
  const response = await fetch(`https://clinicaltrials.gov/api/v2/studies/${nctId}`, { headers: { Accept: "application/json", "User-Agent": "PCELL-Research-Index/2.0" }, next: { revalidate: 3600 }, signal: AbortSignal.timeout(12000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`ClinicalTrials.gov HTTP ${response.status}`);
  return mapRegistryStudy(await response.json() as RegistryStudy, nctId);
}
export async function searchClinicalTrialsRegistryFallback(query = "", limit = 100, location = ""): Promise<TrialRecord[]> {
  const safeLimit = Math.min(100, Math.max(1, Number.isFinite(limit) ? Math.floor(limit) : 100));
  const safeLocation = location.trim().slice(0, 80);
  const params = new URLSearchParams({
    format: "json",
    pageSize: String(safeLimit),
    sort: "LastUpdatePostDate:desc",
    "query.term": query || "cell therapy OR gene therapy OR cell-based therapy OR gene-modified cell",
    // Keep the public-registry fallback lean: full study records include large
    // documents and result sections that this discovery view does not render.
    fields: [
      "NCTId", "BriefTitle", "BriefSummary", "OverallStatus", "StudyType", "Phase",
      "EnrollmentCount", "StartDate", "CompletionDate", "PrimaryCompletionDate",
      "PrimaryOutcomeMeasure", "PrimaryOutcomeDescription", "PrimaryOutcomeTimeFrame",
      "SecondaryOutcomeMeasure", "SecondaryOutcomeDescription", "SecondaryOutcomeTimeFrame",
      "CollaboratorName", "LeadSponsorName", "LocationCountry", "Condition",
      "InterventionName", "LastUpdatePostDate", "StudyFirstPostDate",
    ].join(","),
  });
  if (safeLocation) params.set("query.locn", safeLocation);
  const response = await fetch(`https://clinicaltrials.gov/api/v2/studies?${params.toString()}`, { headers: { Accept: "application/json", "User-Agent": "PCELL-Research-Index/2.0" }, next: { revalidate: 1800 }, signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`ClinicalTrials.gov search HTTP ${response.status}`);
  const payload = await response.json() as { studies?: unknown };
  const studies = Array.isArray(payload.studies) ? payload.studies : [];
  return studies.map((study: unknown) => mapRegistryStudy(asRecord(study))).filter((trial): trial is TrialRecord => Boolean(trial)).slice(0, safeLimit);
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
  const normalizedNct = /^NCT\d{8}$/.test(nctId) ? nctId : "";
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

  if (databaseUrl()) {
    try {
      const trials = await cachedTrialSearch(normalizedQuery, safeLimit, outcomeTerm, scope);
      return { available: true, changesAvailable: true, trials, changes: [] as TrialChange[] };
    } catch (error) {
      console.error("[PCELL] Trial intelligence search unavailable; trying the public registry.", error instanceof Error ? error.name : "UnknownError");
    }
  }
  try {
    const registryTrials = await searchClinicalTrialsRegistryFallback(normalizedQuery, Math.min(100, safeLimit * 3));
    // ClinicalTrials.gov searches across full descriptions, so a CAR-T mention
    // can be incidental (for example, prior therapy in eligibility criteria).
    // Keep only records whose title or structured intervention confirms the
    // requested modality, then apply the outcome filter and requested page size.
    const relevantTrials = registryTrials.filter((trial) => matchesTrialSearchIntent(trial, normalizedQuery));
    const normalizedOutcome = outcomeTerm.toLocaleLowerCase();
    const filteredTrials = normalizedOutcome ? relevantTrials.filter((trial) => {
      const outcomes = scope === "primary" ? trial.primary_outcomes : scope === "secondary" ? trial.secondary_outcomes : [...trial.primary_outcomes, ...trial.secondary_outcomes];
      return outcomes.some((outcome) => outcome.measure.toLocaleLowerCase().includes(normalizedOutcome));
    }) : relevantTrials;
    const trials = filteredTrials.slice(0, safeLimit);
    return { available: true, changesAvailable: false, trials, changes: [] as TrialChange[] };
  } catch (error) {
    console.error("[PCELL] ClinicalTrials.gov search fallback unavailable.", error instanceof Error ? error.name : "UnknownError");
    return { available: false, changesAvailable: false, trials: [] as TrialRecord[], changes: [] as TrialChange[] };
  }
}
