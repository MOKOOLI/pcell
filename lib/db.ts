import { neon } from "@neondatabase/serverless";

export type Item = {
  id: number; title_en: string; title_fa: string | null;
  summary_en: string | null; summary_fa: string | null;
  original_url: string; source_name: string | null; source_type: string;
  published_at: string | null; trial_phase: string | null; company: string | null;
};

const sql = () => neon(process.env.DATABASE_URL!);

export async function getItems(type?: string, limit = 60, search = ""): Promise<Item[]> {
  const client = sql();
  const term = `%${search.replace(/[%_\\]/g, "\\$&")}%`;
  if (type && search) {
    const rows = await client`SELECT * FROM news_items WHERE status='published' AND source_type=${type}
      AND (title_en ILIKE ${term} OR title_fa ILIKE ${term} OR summary_en ILIKE ${term}
      OR summary_fa ILIKE ${term} OR company ILIKE ${term} OR source_name ILIKE ${term})
      ORDER BY published_at DESC NULLS LAST LIMIT ${limit}`;
    return rows as Item[];
  }
  if (type) {
    const rows = await client`SELECT * FROM news_items WHERE status='published' AND source_type=${type}
      ORDER BY published_at DESC NULLS LAST LIMIT ${limit}`;
    return rows as Item[];
  }
  if (search) {
    const rows = await client`SELECT * FROM news_items WHERE status='published'
      AND (title_en ILIKE ${term} OR title_fa ILIKE ${term} OR summary_en ILIKE ${term}
      OR summary_fa ILIKE ${term} OR company ILIKE ${term} OR source_name ILIKE ${term})
      ORDER BY published_at DESC NULLS LAST LIMIT ${limit}`;
    return rows as Item[];
  }
  const rows = await client`SELECT * FROM news_items WHERE status='published'
    ORDER BY published_at DESC NULLS LAST LIMIT ${limit}`;
  return rows as Item[];
}
