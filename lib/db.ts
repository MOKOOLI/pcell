import { decodeHtmlEntities } from "@/lib/html-entities.mjs";
import { neon } from "@neondatabase/serverless";
import { unstable_cache } from "next/cache";
import { isCgtRelevantEvent } from "@/lib/cgt-relevance.mjs";

export type Item = {
  id: number; title_en: string; title_fa: string | null;
  summary_en: string | null; summary_fa: string | null;
  original_url: string; source_name: string | null; source_type: string;
  published_at: string | null; fetched_at: string | null; trial_phase: string | null; company: string | null; tags?: string[] | null;
  conditions?: string[] | null; interventions?: string[] | null;
};

export type IndexMetrics = { total: number; byType: Record<string, number>; recent: number; sampled: boolean };

/** Fetch a broad SQL candidate superset, then apply the canonical JS relevance classifier. The SQL gate reduces egress without making final inclusion decisions. */
async function loadIndexMetrics(): Promise<IndexMetrics | null> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("[PCELL] DATABASE_URL is not configured; full-index metrics are unavailable.");
    return null;
  }
  try {
    const q = neon(databaseUrl);
    const rows = await q`SELECT id, title_en, title_fa, summary_en, summary_fa, source_type, tags, conditions, interventions, published_at
      FROM news_items
      WHERE status='published'
        AND (published_at IS NULL OR published_at <= now() + interval '1 day')
        AND (
        COALESCE(tags, ARRAY[]::text[]) && ARRAY[
          'tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc',
          'tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell',
          'tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy',
          'tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector',
          'tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr',
          'tech:base-editing','tech:prime-editing','tech:genome-editing',
          'tech:gene-replacement','tech:gene-silencing'
        ]::text[]
        OR concat_ws(' ',
          title_en, title_fa, summary_en, summary_fa,
          array_to_string(conditions, ' '),
          array_to_string(interventions, ' '),
          array_to_string(tags, ' ')
        ) ~* '(cell[- ]based therap|cellular therap|cell therap|car[- ]?t|chimeric antigen receptor|tcr[- ]?t|t cell receptor|tumou?r infiltrating lymphocyte|natural killer|mesenchymal|msc.{0,45}(therap|transplant|clinical|patient|trial|treatment)|hematopoietic|haematopoietic|hsct|hspc|induced pluripotent|ipsc|regulatory t cell|tregs?|dendritic cell vaccin|gamma[- ]delta|gene[- ]therap|genetic medicine|crispr|base editing|prime editing|aav|adeno[- ]associated virus|lentiviral|retroviral|adenoviral vector|gene[- ]modified|engineered immune cell|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|zinc finger nuclease|talens?|non[- ]viral gene|cell therapy manufacturing|gmp.{0,35}cell therap|سلول[[:space:]‌-]*درمانی|سلول[[:space:]‌-]*بنیادی|ژن[[:space:]‌-]*درمانی|ویرایش ژن|درمان ژنی|کار[[:space:]‌-]*تی)'
      )
      ORDER BY fetched_at DESC NULLS LAST, id DESC
      LIMIT 10000`;
    const relevant = (rows as any[]).filter(isCgtRelevantEvent);
    const byType: Record<string, number> = {};
    for (const row of relevant) {
      const key = String(row.source_type || "unknown");
      byType[key] = (byType[key] || 0) + 1;
    }
    const recent = relevant.filter((row) => row.published_at && new Date(row.published_at).getTime() >= Date.now() - 30 * 24 * 60 * 60 * 1000).length;
    return { total: relevant.length, byType, recent, sampled: rows.length === 10000 };
  } catch (error) {
    console.error("[PCELL] Failed to load full-index metrics.", error instanceof Error ? error.name : "UnknownError");
    return null;
  }
}

async function loadItemsWithStatus(type?: string, limit = 60): Promise<{ items: Item[]; available: boolean }> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("[PCELL] DATABASE_URL is not configured; rendering the index without database records.");
    return { items: [], available: false };
  }

  try {
    const q = neon(databaseUrl);
    const relevant: Item[] = [];
    const batchSize = 1000;
    const scanLimit = 10000;
    for (let offset = 0; offset < scanLimit && relevant.length < limit; offset += batchSize) {
      const rows = type
        ? await q`SELECT id,title_en,title_fa,summary_en,summary_fa,original_url,source_name,source_type,published_at,fetched_at,trial_phase,company,tags,conditions,interventions
            FROM news_items WHERE status='published' AND source_type=${type}
              AND (published_at IS NULL OR published_at <= now() + interval '1 day')
              AND (
        COALESCE(tags, ARRAY[]::text[]) && ARRAY[
          'tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc',
          'tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell',
          'tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy',
          'tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector',
          'tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr',
          'tech:base-editing','tech:prime-editing','tech:genome-editing',
          'tech:gene-replacement','tech:gene-silencing'
        ]::text[]
        OR concat_ws(' ',
          title_en, title_fa, summary_en, summary_fa,
          array_to_string(conditions, ' '),
          array_to_string(interventions, ' '),
          array_to_string(tags, ' ')
        ) ~* '(cell[- ]based therap|cellular therap|cell therap|car[- ]?t|chimeric antigen receptor|tcr[- ]?t|t cell receptor|tumou?r infiltrating lymphocyte|natural killer|mesenchymal|hematopoietic|haematopoietic|hsct|hspc|induced pluripotent|ipsc|regulatory t cell|tregs?|dendritic cell vaccin|gamma[- ]delta|gene[- ]therap|genetic medicine|crispr|base editing|prime editing|aav|adeno[- ]associated virus|lentiviral|retroviral|adenoviral vector|gene[- ]modified|engineered immune cell|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|zinc finger nuclease|talens?|non[- ]viral gene|cell therapy manufacturing|gmp.{0,35}cell therap|سلول[[:space:]‌-]*درمانی|ژن[[:space:]‌-]*درمانی|ویرایش ژن|درمان ژنی|کار[[:space:]‌-]*تی)'
      )
            ORDER BY fetched_at DESC NULLS LAST, id DESC LIMIT ${batchSize} OFFSET ${offset}`
        : await q`SELECT id,title_en,title_fa,summary_en,summary_fa,original_url,source_name,source_type,published_at,fetched_at,trial_phase,company,tags,conditions,interventions
            FROM news_items WHERE status='published'
              AND (published_at IS NULL OR published_at <= now() + interval '1 day')
              AND (
        COALESCE(tags, ARRAY[]::text[]) && ARRAY[
          'tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc',
          'tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell',
          'tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy',
          'tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector',
          'tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr',
          'tech:base-editing','tech:prime-editing','tech:genome-editing',
          'tech:gene-replacement','tech:gene-silencing'
        ]::text[]
        OR concat_ws(' ',
          title_en, title_fa, summary_en, summary_fa,
          array_to_string(conditions, ' '),
          array_to_string(interventions, ' '),
          array_to_string(tags, ' ')
        ) ~* '(cell[- ]based therap|cellular therap|cell therap|car[- ]?t|chimeric antigen receptor|tcr[- ]?t|t cell receptor|tumou?r infiltrating lymphocyte|natural killer|mesenchymal|hematopoietic|haematopoietic|hsct|hspc|induced pluripotent|ipsc|regulatory t cell|tregs?|dendritic cell vaccin|gamma[- ]delta|gene[- ]therap|genetic medicine|crispr|base editing|prime editing|aav|adeno[- ]associated virus|lentiviral|retroviral|adenoviral vector|gene[- ]modified|engineered immune cell|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|zinc finger nuclease|talens?|non[- ]viral gene|cell therapy manufacturing|gmp.{0,35}cell therap|سلول[[:space:]‌-]*درمانی|ژن[[:space:]‌-]*درمانی|ویرایش ژن|درمان ژنی|کار[[:space:]‌-]*تی)'
      )
            ORDER BY fetched_at DESC NULLS LAST, id DESC LIMIT ${batchSize} OFFSET ${offset}`;
      const batch = rows as Item[];
      relevant.push(...batch.filter(isCgtRelevantEvent));
      if (batch.length < batchSize) break;
    }
    const items = relevant.slice(0, limit).map((row) => ({
      ...row,
      title_en: decodeHtmlEntities(row.title_en),
      title_fa: row.title_fa ? decodeHtmlEntities(row.title_fa) : null,
      summary_en: row.summary_en ? decodeHtmlEntities(row.summary_en) : null,
      summary_fa: row.summary_fa ? decodeHtmlEntities(row.summary_fa) : null,
    }));
    return { items, available: true };
  } catch (error) {
    console.error("[PCELL] Database unavailable; indexed records were not loaded.", error instanceof Error ? error.name : "UnknownError");
    return { items: [], available: false };
  }
}

// Cache successful database reads across requests to keep Neon egress within the Free-plan budget.
// Failed reads throw inside the cache callback, so an outage is never cached as an empty index.
const cachedIndexMetrics = unstable_cache(
  async () => {
    const result = await loadIndexMetrics();
    if (!result) throw new Error("PCELL_INDEX_METRICS_UNAVAILABLE");
    return result;
  },
  ["pcell-index-metrics-v1"],
  { revalidate: 900 },
);

const cachedItems = unstable_cache(
  async (type: string | null, limit: number) => {
    const result = await loadItemsWithStatus(type ?? undefined, limit);
    if (!result.available) throw new Error("PCELL_ITEMS_UNAVAILABLE");
    return result;
  },
  ["pcell-items-v1"],
  { revalidate: 900 },
);

export async function getIndexMetrics(): Promise<IndexMetrics | null> {
  try {
    return await cachedIndexMetrics();
  } catch {
    return null;
  }
}

export async function getItemsWithStatus(type?: string, limit = 60): Promise<{ items: Item[]; available: boolean }> {
  try {
    return await cachedItems(type ?? null, limit);
  } catch {
    return { items: [], available: false };
  }
}

export async function getItems(type?: string, limit = 60): Promise<Item[]> {
  const result = await getItemsWithStatus(type, limit);
  return result.items;
}
