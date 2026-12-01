import { neon } from "@neondatabase/serverless";

export type Item = {
  id: number; title_en: string; title_fa: string | null;
  summary_en: string | null; summary_fa: string | null;
  original_url: string; source_name: string | null; source_type: string;
  published_at: string | null; trial_phase: string | null; company: string | null;
};

const sql = () => neon(process.env.DATABASE_URL!);

export async function getItems(type?: string, limit = 60): Promise<Item[]> {
  const q = sql();
  const rows = type
    ? await q`SELECT * FROM news_items WHERE status='published' AND source_type=${type} AND (published_at IS NULL OR published_at <= now() + interval '1 day') ORDER BY published_at DESC NULLS LAST LIMIT ${limit}`
    : await q`SELECT * FROM news_items WHERE status='published' AND (published_at IS NULL OR published_at <= now() + interval '1 day') ORDER BY published_at DESC NULLS LAST LIMIT ${limit}`;
  return rows as Item[];
}

export async function getStats(): Promise<Record<string, number>> {
  const q = sql();
  const rows = await q`SELECT source_type, COUNT(*)::int AS count
    FROM news_items
    WHERE status='published'
      AND (published_at IS NULL OR published_at <= now() + interval '1 day')
    GROUP BY source_type`;
  return Object.fromEntries(rows.map((row: any) => [row.source_type, Number(row.count)]));
}
