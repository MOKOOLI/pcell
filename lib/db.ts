import { neon } from "@neondatabase/serverless";

export type Item = {
  id: number; title_en: string; title_fa: string | null;
  summary_en: string | null; summary_fa: string | null;
  original_url: string; source_name: string | null; source_type: string;
  published_at: string | null; fetched_at: string | null; trial_phase: string | null; company: string | null;
};

export async function getItems(type?: string, limit = 60): Promise<Item[]> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("[PCELL] DATABASE_URL is not configured; rendering the index without database records.");
    return [];
  }

  try {
    const q = neon(databaseUrl);
    const rows = type
      ? await q`SELECT * FROM news_items WHERE status='published' AND source_type=${type} AND (published_at IS NULL OR published_at <= now() + interval '1 day') ORDER BY fetched_at DESC NULLS LAST, id DESC LIMIT ${limit}`
      : await q`SELECT * FROM news_items WHERE status='published' AND (published_at IS NULL OR published_at <= now() + interval '1 day') ORDER BY fetched_at DESC NULLS LAST, id DESC LIMIT ${limit}`;
    return rows as Item[];
  } catch (error) {
    console.error("[PCELL] Failed to load indexed records; continuing with an empty feed.", error instanceof Error ? error.name : "UnknownError");
    return [];
  }
}
