import { neon } from "@neondatabase/serverless";
import { unstable_cache } from "next/cache";
import { isCgtRelevantText } from "@/lib/cgt-relevance.mjs";
import { classifySourceHealthError } from "@/lib/source-health-errors.mjs";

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

type GrantQueryResult = {
  available: true;
  errorCode: null;
  message: null;
  grants: GrantOpportunity[];
};

async function loadGrantOpportunities(query: string, status: string, limit: number): Promise<GrantQueryResult> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("PCELL_GRANTS_DATABASE_NOT_CONFIGURED");

  const sql = neon(databaseUrl);
  const term = `%${query.slice(0, 120)}%`;
  const tag = status === "posted" || status === "forecasted" ? `opportunity-status:${status}` : null;
  const grants = tag
    ? await sql`SELECT id, external_id, title_en, summary_en, original_url, source_name, published_at, tags, source_confidence FROM news_items WHERE status='published' AND source_name='Grants.gov' AND source_type='industry_news' AND tags @> ARRAY[${tag}]::text[] AND (title_en ILIKE ${term} OR COALESCE(summary_en,'') ILIKE ${term}) ORDER BY published_at DESC NULLS LAST, id DESC LIMIT ${Math.min(500, limit * 4)}`
    : await sql`SELECT id, external_id, title_en, summary_en, original_url, source_name, published_at, tags, source_confidence FROM news_items WHERE status='published' AND source_name='Grants.gov' AND source_type='industry_news' AND (title_en ILIKE ${term} OR COALESCE(summary_en,'') ILIKE ${term}) ORDER BY published_at DESC NULLS LAST, id DESC LIMIT ${Math.min(500, limit * 4)}`;
  const relevant = (grants as unknown as GrantOpportunity[]).filter((grant) =>
    isCgtRelevantText([grant.title_en, grant.summary_en || "", ...(grant.tags || [])].join(" ")),
  );
  return { available: true, errorCode: null, message: null, grants: relevant.slice(0, limit) };
}

// Query arguments participate in the cache key. Throwing inside the callback ensures
// database outages and missing configuration are never persisted as empty results.
const cachedGrantOpportunities = unstable_cache(
  async (query: string, status: string, limit: number) => loadGrantOpportunities(query, status, limit),
  ["pcell-grants-opportunities-v1"],
  { revalidate: 300 },
);

export async function getGrantOpportunities(query = "", status = "all", limit = 100) {
  if (!process.env.DATABASE_URL) {
    return { available: false, errorCode: "database_not_configured", message: "Database is not configured.", grants: [] as GrantOpportunity[] };
  }
  try {
    return await cachedGrantOpportunities(query.slice(0, 120), status, Math.min(500, Math.max(1, Math.floor(limit))));
  } catch (error) {
    const diagnostic = classifySourceHealthError(error);
    console.error("[PCELL] Grants.gov query failed:", diagnostic.code);
    return { available: false, errorCode: diagnostic.code, message: diagnostic.message, grants: [] as GrantOpportunity[] };
  }
}
