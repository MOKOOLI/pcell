import { neon } from "@neondatabase/serverless";

export type GrantOpportunity = {
  id: number;
  external_id: string;
  title_en: string;
  summary_en: string | null;
  original_url: string;
  source_name: string | null;
  published_at: string | null;
  tags: string[] | null;
  source_confidence: string | null;
};

export async function getGrantOpportunities(query = "", status = "all", limit = 100) {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return { available: false, grants: [] as GrantOpportunity[] };
  try {
    const sql = neon(databaseUrl);
    const term = `%${query.slice(0, 120)}%`;
    const tag = status === "posted" || status === "forecasted" ? `opportunity-status:${status}` : null;
    const grants = tag
      ? await sql`SELECT id, external_id, title_en, summary_en, original_url, source_name, published_at, tags, source_confidence FROM news_items WHERE status='published' AND source_name='Grants.gov' AND source_type='industry_news' AND tags @> ARRAY[${tag}]::text[] AND (title_en ILIKE ${term} OR COALESCE(summary_en,'') ILIKE ${term}) ORDER BY published_at DESC NULLS LAST, id DESC LIMIT ${limit}`
      : await sql`SELECT id, external_id, title_en, summary_en, original_url, source_name, published_at, tags, source_confidence FROM news_items WHERE status='published' AND source_name='Grants.gov' AND source_type='industry_news' AND (title_en ILIKE ${term} OR COALESCE(summary_en,'') ILIKE ${term}) ORDER BY published_at DESC NULLS LAST, id DESC LIMIT ${limit}`;
    return { available: true, grants: grants as unknown as GrantOpportunity[] };
  } catch (error) {
    console.error("[PCELL] Grants.gov query failed:", error instanceof Error ? error.name : "UnknownError");
    return { available: false, grants: [] as GrantOpportunity[] };
  }
}
