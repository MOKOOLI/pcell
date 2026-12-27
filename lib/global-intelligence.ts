import { getIndexMetrics } from "@/lib/db";
import { decodeHtmlEntities } from "@/lib/html-entities.mjs";
import { neon } from "@neondatabase/serverless";
import { isCgtRelevantEvent } from "@/lib/cgt-relevance.mjs";
import { unstable_cache } from "next/cache";
const sql=()=>{if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL is not configured");return neon(process.env.DATABASE_URL)};
export type IntelResult={id:number;external_id?:string|null;title_en:string;summary_en:string|null;original_url:string;source_name:string|null;source_type:string;company:string|null;trial_phase:string|null;published_at:string|null;tags:string[];source_confidence?:string|null;patent_application_number?:string|null;patent_publication_number?:string|null;patent_number?:string|null;patent_filing_date?:string|null;patent_grant_date?:string|null;patent_publication_date?:string|null;patent_family_id?:string|null;patent_family_source?:string|null;patent_family_type?:string|null;application_country?:string|null;publication_country?:string|null;patent_country?:string|null};
export type Competitor={company:string;records:number;trials:number;patents:number;research:number;latest:string|null;};
async function loadSearchIntelligence(term:string,type:string,phase:string,limit=100):Promise<IntelResult[]>{
 try{
  const q=sql();const needle=`%${term.trim()}%`;
  const rows=await q`
   SELECT id,to_jsonb(news_items)->>'external_id' AS external_id,title_en,summary_en,original_url,source_name,source_type,company,trial_phase,published_at,tags,
    to_jsonb(news_items)->>'patent_application_number' AS patent_application_number,
    to_jsonb(news_items)->>'patent_publication_number' AS patent_publication_number,
    to_jsonb(news_items)->>'patent_number' AS patent_number,
    to_jsonb(news_items)->>'patent_filing_date' AS patent_filing_date,
    to_jsonb(news_items)->>'patent_grant_date' AS patent_grant_date,
    to_jsonb(news_items)->>'patent_publication_date' AS patent_publication_date,
    to_jsonb(news_items)->>'patent_family_id' AS patent_family_id,
    to_jsonb(news_items)->>'patent_family_source' AS patent_family_source,
    to_jsonb(news_items)->>'application_country' AS application_country,
    to_jsonb(news_items)->>'publication_country' AS publication_country,
    to_jsonb(news_items)->>'patent_country' AS patent_country,
    COALESCE(
     NULLIF(to_jsonb(news_items)->>'patent_family_type', ''),
     CASE
      WHEN NULLIF(to_jsonb(news_items)->>'patent_family_id', '') IS NOT NULL
       AND UPPER(COALESCE(to_jsonb(news_items)->>'patent_family_source', '')) LIKE '%EPO OPS%'
      THEN 'DOCDB_SIMPLE'
      WHEN NULLIF(to_jsonb(news_items)->>'patent_family_id', '') IS NOT NULL
      THEN 'SOURCE_REPORTED_UNSPECIFIED'
      ELSE NULL
     END
    ) AS patent_family_type
   FROM news_items WHERE status='published' AND (published_at IS NULL OR published_at <= now() + interval '1 day')
   AND (${term.trim()}='' OR title_en ILIKE ${needle} OR COALESCE(summary_en,'') ILIKE ${needle} OR COALESCE(company,'') ILIKE ${needle} OR COALESCE(patent_number,'') ILIKE ${needle} OR COALESCE(to_jsonb(news_items)->>'patent_application_number','') ILIKE ${needle} OR COALESCE(to_jsonb(news_items)->>'patent_publication_number','') ILIKE ${needle} OR EXISTS(SELECT 1 FROM unnest(tags) tag WHERE tag ILIKE ${needle}))
   AND (${type}='all' OR source_type=${type})
   AND (${phase}='all' OR COALESCE(trial_phase,'Not specified')=${phase})
   ORDER BY published_at DESC NULLS LAST LIMIT ${Math.min(500, limit * 4)}
  `;return (rows as IntelResult[]).filter(isCgtRelevantEvent).slice(0,limit).map((row) => ({ ...row, title_en: decodeHtmlEntities(row.title_en), summary_en: row.summary_en ? decodeHtmlEntities(row.summary_en) : null, company: row.company ? decodeHtmlEntities(row.company) : null }));
 }catch{throw new Error("PCELL_SEARCH_INTELLIGENCE_UNAVAILABLE")}
}
const cachedSearchIntelligence=unstable_cache(
 async(term:string,type:string,phase:string,limit:number)=>loadSearchIntelligence(term,type,phase,limit),
 ["pcell-search-intelligence-v1"],
 {revalidate:60},
);
export async function searchIntelligence(term:string,type:string,phase:string,limit=100):Promise<IntelResult[]>{
 const normalizedTerm=term.trim().slice(0,160);
 const normalizedType=type.trim().slice(0,40)||"all";
 const normalizedPhase=phase.trim().slice(0,40)||"all";
 const safeLimit=Math.min(500,Math.max(1,Number.isFinite(limit)?Math.floor(limit):100));
 try{return await cachedSearchIntelligence(normalizedTerm,normalizedType,normalizedPhase,safeLimit)}
 catch{return []}
}
async function loadCompetitorLandscape():Promise<Competitor[]>{
 try{
  const rows=await sql()`
   SELECT company,COUNT(*)::int records,
    COUNT(*) FILTER(WHERE source_type='clinical_trial')::int trials,
    COUNT(*) FILTER(WHERE source_type='patent')::int patents,
    COUNT(*) FILTER(WHERE source_type IN ('journal','research','preprint'))::int research,
    MAX(published_at) latest
   FROM news_items WHERE status='published' AND (published_at IS NULL OR published_at <= now() + interval '1 day') AND company IS NOT NULL AND btrim(company)<>'' AND (
    COALESCE(news_items.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
    OR concat_ws(' ', news_items.title_en, news_items.summary_en,
      array_to_string(news_items.conditions, ' '), array_to_string(news_items.interventions, ' ')) ~*
      '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell|mesenchymal (stem|stromal) cell|hematopoietic stem cell|haematopoietic stem cell|induced pluripotent stem cell|regulatory t cell|dendritic cell vaccin|exosome therap|extracellular vesicle therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|crispr|aav|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral gene delivery|base editing|prime editing|zinc finger nucleases?|talens?|سلول[\\s‌-]*درمانی|ژن[\\s‌-]*درمانی|ویرایش ژن|درمان ژنی)'
  )
   GROUP BY company ORDER BY COUNT(*) DESC,MAX(published_at) DESC NULLS LAST LIMIT 30
  `;return rows as Competitor[];
 }catch{throw new Error("PCELL_COMPETITOR_LANDSCAPE_UNAVAILABLE")}
}
const cachedCompetitorLandscape = unstable_cache(
 async () => loadCompetitorLandscape(),
 ["pcell-competitor-landscape-v1"],
 { revalidate: 900 },
);
export async function getCompetitorLandscape(): Promise<Competitor[]> {
 try { return await cachedCompetitorLandscape(); } catch { return []; }
}
export async function getIntelOverview(){
 const metrics = await getIndexMetrics();
 if (!metrics) return { total: "—", trials: "—", patents: "—", research: "—", companies: "—", recent: "—", available: false };
 return {
  total: metrics.total,
  trials: metrics.byType.clinical_trial || 0,
  patents: metrics.byType.patent || 0,
  research: (metrics.byType.journal || 0) + (metrics.byType.research || 0) + (metrics.byType.preprint || 0),
  companies: metrics.byType.company || 0,
  recent: metrics.recent,
  available: true,
 };
}

export type SourceHealthSummary = {
 total: number;
 connected: number;
 reachable: number;
 catalogued: number;
 unreachable: number;
 stale: number;
 latestCheck: string | null;
 available: boolean;
};
async function loadSourceHealthSummary(): Promise<SourceHealthSummary> {
 const empty: SourceHealthSummary = {
  total: 0, connected: 0, reachable: 0, catalogued: 0,
  unreachable: 0, stale: 0, latestCheck: null, available: false,
 };
 try {
  const rows = await sql()`
   SELECT COUNT(*)::int AS total,
    COUNT(*) FILTER (WHERE connection_status='connected')::int AS connected,
    COUNT(*) FILTER (WHERE connection_status IN ('reachable','reachable_empty'))::int AS reachable,
    COUNT(*) FILTER (WHERE connection_status='catalogued')::int AS catalogued,
    COUNT(*) FILTER (WHERE connection_status='unreachable')::int AS unreachable,
    COUNT(*) FILTER (WHERE last_checked_at IS NULL OR last_checked_at < now()-interval '7 days')::int AS stale,
    MAX(last_checked_at) AS latest_check
   FROM intelligence_sources
  `;
  const row = rows[0] as {
   total: number; connected: number; reachable: number; catalogued: number;
   unreachable: number; stale: number; latest_check: string | null;
  };
  return {
   total: row.total, connected: row.connected, reachable: row.reachable,
   catalogued: row.catalogued, unreachable: row.unreachable, stale: row.stale,
   latestCheck: row.latest_check, available: true,
  };
 } catch {
  return empty;
 }
}


// Cache successful source-health reads for 15 minutes. Never cache an outage as an all-zero result.
const cachedSourceHealthSummary = unstable_cache(
 async () => {
  const result = await loadSourceHealthSummary();
  if (!result.available) throw new Error("PCELL_SOURCE_HEALTH_UNAVAILABLE");
  return result;
 },
 ["pcell-source-health-v1"],
 { revalidate: 900 },
);



export async function getSourceHealthSummary(): Promise<SourceHealthSummary> {
 try {
  return await cachedSourceHealthSummary();
 } catch {
  return { total: 0, connected: 0, reachable: 0, catalogued: 0, unreachable: 0, stale: 0, latestCheck: null, available: false };
 }
}


export type TechnologyFreshness = {
 technology: string;
 records: number;
 last7Days: number;
 last30Days: number;
 latestRecord: string | null;
 available: boolean;
};
async function loadTechnologyFreshness(): Promise<TechnologyFreshness[]> {
 const technologies = [
  ["CAR-T", "tech:car-t"],
  ["TCR-T", "tech:tcr-t"],
  ["TIL", "tech:til"],
  ["NK", "tech:nk"],
  ["MSC", "tech:msc"],
  ["HSC / HSCT", "tech:hsc"],
  ["iPSC", "tech:ipsc"],
  ["Treg", "tech:treg"],
  ["Gene therapy", "tech:gene-therapy"],
  ["AAV vectors", "tech:aav-vector"],
  ["Lentiviral vectors", "tech:lentiviral-vector"],
  ["Genome editing", "tech:genome-editing"],
  ["CRISPR", "tech:crispr"],
  ["Base editing", "tech:base-editing"],
  ["Prime editing", "tech:prime-editing"],
 ] as const;
 const empty = technologies.map(([technology]) => ({
  technology, records: 0, last7Days: 0, last30Days: 0, latestRecord: null, available: false,
 }));
 try {
  const rows = await sql()`
   WITH technology_tags(technology, tag) AS (
    VALUES
     ('CAR-T','tech:car-t'),
     ('TCR-T','tech:tcr-t'),
     ('TIL','tech:til'),
     ('NK','tech:nk'),
     ('MSC','tech:msc'),
     ('HSC / HSCT','tech:hsc'),
     ('iPSC','tech:ipsc'),
     ('Treg','tech:treg'),
     ('Gene therapy','tech:gene-therapy'),
     ('AAV vectors','tech:aav-vector'),
     ('Lentiviral vectors','tech:lentiviral-vector'),
     ('Genome editing','tech:genome-editing'),
     ('CRISPR','tech:crispr'),
     ('Base editing','tech:base-editing'),
     ('Prime editing','tech:prime-editing')
   )
   SELECT t.technology,
    COUNT(DISTINCT n.id)::int AS records,
    COUNT(DISTINCT n.id) FILTER (
      WHERE n.published_at >= now() - interval '7 days'
    )::int AS last_7_days,
    COUNT(DISTINCT n.id) FILTER (
      WHERE n.published_at >= now() - interval '30 days'
    )::int AS last_30_days,
    MAX(n.published_at) AS latest_record
   FROM technology_tags t
   LEFT JOIN news_items n
    ON n.status='published' AND (n.published_at IS NULL OR n.published_at <= now() + interval '1 day') AND t.tag = ANY(COALESCE(n.tags, ARRAY[]::text[]))
   GROUP BY t.technology
  `;
  const byName = new Map((rows as any[]).map(row => [row.technology, row]));
  return technologies.map(([technology]) => {
   const row = byName.get(technology);
   return row ? {
    technology, records: Number(row.records || 0),
    last7Days: Number(row.last_7_days || 0),
    last30Days: Number(row.last_30_days || 0),
    latestRecord: row.latest_record ? String(row.latest_record) : null,
    available: true,
   } : empty.find(item => item.technology === technology)!;
  });
 } catch {
  return empty;
 }
}


// Keep the technology matrix warm without caching a database outage as zero activity.
const cachedTechnologyFreshness = unstable_cache(
 async () => {
  const result = await loadTechnologyFreshness();
  if (!result.some((item) => item.available)) throw new Error("PCELL_TECHNOLOGY_FRESHNESS_UNAVAILABLE");
  return result;
 },
 ["pcell-technology-freshness-v1"],
 { revalidate: 900 },
);



export async function getTechnologyFreshness(): Promise<TechnologyFreshness[]> {
 try {
  return await cachedTechnologyFreshness();
 } catch {
  return [
   "CAR-T","TCR-T","TIL","NK","MSC","HSC / HSCT","iPSC","Treg","Gene therapy",
   "AAV vectors","Lentiviral vectors","Genome editing","CRISPR","Base editing","Prime editing",
  ].map((technology) => ({ technology, records: 0, last7Days: 0, last30Days: 0, latestRecord: null, available: false }));
 }
}


export type OpportunitySignal = {
 category: string;
 records: number;
 last30Days: number;
 latestRecord: string | null;
 available: boolean;
};
async function loadOpportunitySignals(): Promise<OpportunitySignal[]> {
 const categories = [
  ["Financing & investment", "financing"],
  ["Investors named in rounds", "investors"],
  ["Partnership & licensing", "partnership"],
  ["Mergers & acquisitions", "merger_acquisition"],
  ["Regulatory developments", "regulatory"],
  ["Clinical milestones", "clinical_milestone"],
  ["Manufacturing & scale-up", "manufacturing"],
  ["Patent activity", "patent"],
  ["Conferences & events", "conference"],
 ] as const;
 const empty = categories.map(([category]) => ({
  category, records: 0, last30Days: 0, latestRecord: null, available: false,
 }));
 try {
  const rows = await sql()`
   WITH categories(category, event_key) AS (
    VALUES
     ('Financing & investment','financing'),
     ('Investors named in rounds','investors'),
     ('Conferences & events','conference'),
     ('Partnership & licensing','partnership'),
     ('Mergers & acquisitions','merger_acquisition'),
     ('Regulatory developments','regulatory'),
     ('Clinical milestones','clinical_milestone'),
     ('Manufacturing & scale-up','manufacturing'),
     ('Patent activity','patent')
   ), tagged AS (
    SELECT n.id, n.published_at, c.category
    FROM news_items n
    CROSS JOIN LATERAL unnest(COALESCE(n.tags, ARRAY[]::text[])) tag
    JOIN categories c ON tag = 'event-type:' || c.event_key
    WHERE n.status='published' AND (n.published_at IS NULL OR n.published_at <= now() + interval '1 day') AND (
    COALESCE(n.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
    OR concat_ws(' ', n.title_en, n.summary_en,
      array_to_string(n.conditions, ' '), array_to_string(n.interventions, ' ')) ~*
      '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell|mesenchymal (stem|stromal) cell|hematopoietic stem cell|haematopoietic stem cell|induced pluripotent stem cell|regulatory t cell|dendritic cell vaccin|exosome therap|extracellular vesicle therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|crispr|aav|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral gene delivery|base editing|prime editing|zinc finger nucleases?|talens?|سلول[\\s‌-]*درمانی|ژن[\\s‌-]*درمانی|ویرایش ژن|درمان ژنی)'
  )
    UNION
    SELECT n.id, n.published_at, c.category
    FROM news_items n
    CROSS JOIN LATERAL unnest(COALESCE(n.tags, ARRAY[]::text[])) tag
    JOIN categories c ON tag = 'event:' || CASE c.event_key
      WHEN 'financing' THEN NULL
      WHEN 'partnership' THEN NULL
      WHEN 'merger_acquisition' THEN NULL
      WHEN 'regulatory' THEN 'regulatory-decision'
      WHEN 'clinical_milestone' THEN 'clinical-readout'
      WHEN 'manufacturing' THEN 'manufacturing'
      WHEN 'patent' THEN 'patent'
    END
    WHERE n.status='published' AND (n.published_at IS NULL OR n.published_at <= now() + interval '1 day') AND (
    COALESCE(n.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
    OR concat_ws(' ', n.title_en, n.summary_en,
      array_to_string(n.conditions, ' '), array_to_string(n.interventions, ' ')) ~*
      '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell|mesenchymal (stem|stromal) cell|hematopoietic stem cell|haematopoietic stem cell|induced pluripotent stem cell|regulatory t cell|dendritic cell vaccin|exosome therap|extracellular vesicle therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|crispr|aav|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral gene delivery|base editing|prime editing|zinc finger nucleases?|talens?|سلول[\\s‌-]*درمانی|ژن[\\s‌-]*درمانی|ویرایش ژن|درمان ژنی)'
  )
    UNION
    SELECT n.id, n.published_at, 'Investors named in rounds' AS category
    FROM news_items n
    CROSS JOIN LATERAL unnest(COALESCE(n.tags, ARRAY[]::text[])) tag
    WHERE n.status='published' AND (n.published_at IS NULL OR n.published_at <= now() + interval '1 day') AND (
    COALESCE(n.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
    OR concat_ws(' ', n.title_en, n.summary_en,
      array_to_string(n.conditions, ' '), array_to_string(n.interventions, ' ')) ~*
      '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell|mesenchymal (stem|stromal) cell|hematopoietic stem cell|haematopoietic stem cell|induced pluripotent stem cell|regulatory t cell|dendritic cell vaccin|exosome therap|extracellular vesicle therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|crispr|aav|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral gene delivery|base editing|prime editing|zinc finger nucleases?|talens?|سلول[\\s‌-]*درمانی|ژن[\\s‌-]*درمانی|ویرایش ژن|درمان ژنی)'
  ) AND tag LIKE 'investor-mention:%'
   )
   SELECT c.category, COUNT(DISTINCT t.id)::int AS records,
    COUNT(DISTINCT t.id) FILTER (
      WHERE t.published_at >= now() - interval '30 days'
    )::int AS last_30_days,
    MAX(t.published_at) AS latest_record
   FROM categories c
   LEFT JOIN tagged t ON t.category=c.category
   GROUP BY c.category
  `;
  const byName = new Map((rows as any[]).map(row => [row.category, row]));
  return categories.map(([category]) => {
   const row = byName.get(category);
   return row ? {
    category, records: Number(row.records || 0),
    last30Days: Number(row.last_30_days || 0),
    latestRecord: row.latest_record ? String(row.latest_record) : null,
    available: true,
   } : empty.find(item => item.category === category)!;
  });
 } catch {
  return empty;
 }
}



// Cache only successful opportunity-signal aggregates; unavailable states must remain retryable.
const cachedOpportunitySignals = unstable_cache(
 async () => {
  const result = await loadOpportunitySignals();
  if (!result.some((item) => item.available)) throw new Error("PCELL_OPPORTUNITY_SIGNALS_UNAVAILABLE");
  return result;
 },
 ["pcell-opportunity-signals-v1"],
 { revalidate: 900 },
);



export async function getOpportunitySignals(): Promise<OpportunitySignal[]> {
 try {
  return await cachedOpportunitySignals();
 } catch {
  return [
   "Financing & investment","Investors named in rounds","Partnership & licensing",
   "Mergers & acquisitions","Regulatory developments","Clinical milestones",
   "Manufacturing & scale-up","Patent activity","Conferences & events",
  ].map((category) => ({ category, records: 0, last30Days: 0, latestRecord: null, available: false }));
 }
}


async function loadOpportunitySignalRecords(eventKey: string): Promise<IntelResult[]> {
 const allowed = new Set(["financing","investors","conference","partnership","merger_acquisition","regulatory","clinical_milestone","manufacturing","patent"]);
 if (!allowed.has(eventKey)) return [];
 const explicitEventTag = ({
  conference: "event:official-event-calendar",
  regulatory: "event:regulatory-decision",
  clinical_milestone: "event:clinical-readout",
  manufacturing: "event:manufacturing",
  patent: "event:patent",
 } as Record<string,string>)[eventKey] || null;
 try {
  const rows = await sql()`
   SELECT id,title_en,summary_en,original_url,source_name,source_type,company,trial_phase,published_at,tags,source_confidence
   FROM news_items n
   WHERE n.status='published' AND (n.published_at IS NULL OR n.published_at <= now() + interval '1 day') AND (
    COALESCE(n.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
    OR concat_ws(' ', n.title_en, n.summary_en,
      array_to_string(n.conditions, ' '), array_to_string(n.interventions, ' ')) ~*
      '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell|mesenchymal (stem|stromal) cell|hematopoietic stem cell|haematopoietic stem cell|induced pluripotent stem cell|regulatory t cell|dendritic cell vaccin|exosome therap|extracellular vesicle therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|crispr|aav|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral gene delivery|base editing|prime editing|zinc finger nucleases?|talens?|سلول[\\s‌-]*درمانی|ژن[\\s‌-]*درمانی|ویرایش ژن|درمان ژنی)'
  )
    AND (
     (${eventKey}='investors' AND EXISTS (
       SELECT 1 FROM unnest(COALESCE(n.tags, ARRAY[]::text[])) tag
       WHERE tag LIKE 'investor-mention:%'
     ))
     OR ('event-type:' || ${eventKey}) = ANY(COALESCE(n.tags, ARRAY[]::text[]))
     OR (${explicitEventTag} IS NOT NULL AND ${explicitEventTag} = ANY(COALESCE(n.tags, ARRAY[]::text[])))
    )
   ORDER BY n.published_at DESC NULLS LAST
   LIMIT 50
  `;
  return (rows as IntelResult[]).filter(isCgtRelevantEvent).map((row) => ({ ...row, title_en: decodeHtmlEntities(row.title_en), summary_en: row.summary_en ? decodeHtmlEntities(row.summary_en) : null, company: row.company ? decodeHtmlEntities(row.company) : null }));
 } catch {
  throw new Error("PCELL_OPPORTUNITY_SIGNAL_RECORDS_UNAVAILABLE");
 }
}

const cachedOpportunitySignalRecords = unstable_cache(
 async (eventKey: string) => loadOpportunitySignalRecords(eventKey),
 ["pcell-opportunity-signal-records-v1"],
 { revalidate: 900 },
);

export type OpportunitySignalFeed = { records: IntelResult[]; available: boolean };

/** Preserve unknown database state instead of converting quota/connectivity failures into zero signals. */
export async function getOpportunitySignalRecordsWithStatus(eventKey: string): Promise<OpportunitySignalFeed> {
 try {
  return { records: await cachedOpportunitySignalRecords(eventKey), available: true };
 } catch {
  return { records: [], available: false };
 }
}

export async function getOpportunitySignalRecords(eventKey: string): Promise<IntelResult[]> {
 const result = await getOpportunitySignalRecordsWithStatus(eventKey);
 return result.records;
}
