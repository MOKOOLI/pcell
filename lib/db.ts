import { neon } from "@neondatabase/serverless";
import { isCgtRelevantEvent } from "@/lib/cgt-relevance.mjs";

export type Item = {
  id: number; title_en: string; title_fa: string | null;
  summary_en: string | null; summary_fa: string | null;
  original_url: string; source_name: string | null; source_type: string;
  published_at: string | null; fetched_at: string | null; trial_phase: string | null; company: string | null; tags?: string[] | null;
};

export type IndexMetrics = { total: number; byType: Record<string, number> };

/** Count the complete published CGT-relevant index, not the bounded homepage feed. */
export async function getIndexMetrics(): Promise<IndexMetrics | null> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("[PCELL] DATABASE_URL is not configured; full-index metrics are unavailable.");
    return null;
  }
  try {
    const q = neon(databaseUrl);
    const rows = await q`SELECT id, title_en, title_fa, summary_en, summary_fa, source_type, tags
      FROM news_items
      WHERE status='published'
        AND (published_at IS NULL OR published_at <= now() + interval '1 day')
      ORDER BY fetched_at DESC NULLS LAST, id DESC
      LIMIT 10000`;
    const relevant = (rows as any[]).filter(isCgtRelevantEvent);
    const byType: Record<string, number> = {};
    for (const row of relevant) {
      const key = String(row.source_type || "unknown");
      byType[key] = (byType[key] || 0) + 1;
    }
    return { total: relevant.length, byType };
  } catch (error) {
    console.error("[PCELL] Failed to load full-index metrics.", error instanceof Error ? error.name : "UnknownError");
    return null;
  }
}

export async function getItems(type?: string, limit = 60): Promise<Item[]> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("[PCELL] DATABASE_URL is not configured; rendering the index without database records.");
    return [];
  }

  try {
    const q = neon(databaseUrl);
    const rows = type
      ? await q`SELECT * FROM news_items WHERE status='published' AND source_type=${type} AND (published_at IS NULL OR published_at <= now() + interval '1 day') ORDER BY fetched_at DESC NULLS LAST, id DESC LIMIT ${Math.min(10000, Math.max(limit * 4, limit))}`
      : await q`SELECT * FROM news_items WHERE status='published' AND (published_at IS NULL OR published_at <= now() + interval '1 day') ORDER BY fetched_at DESC NULLS LAST, id DESC LIMIT ${Math.min(10000, Math.max(limit * 4, limit))}`;
    return (rows as Item[]).filter(isCgtRelevantEvent).slice(0, limit);
  } catch (error) {
    console.error("[PCELL] Failed to load indexed records; continuing with an empty feed.", error instanceof Error ? error.name : "UnknownError");
    return [];
  }
}
