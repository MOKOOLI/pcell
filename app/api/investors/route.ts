import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const dynamic = "force-dynamic";

type InvestorRecord = {
  investor_name: string;
  mention_count: number;
  company_count: number;
  companies: string[];
  evidence: Array<{
    title: string;
    url: string;
    company: string | null;
    source: string | null;
    published_at: string | null;
  }>;
};

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = (params.get("q") || "").trim().slice(0, 120);
  const limitValue = Number(params.get("limit") || 50);
  const limit = Number.isFinite(limitValue)
    ? Math.min(100, Math.max(1, Math.floor(limitValue)))
    : 50;
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    return NextResponse.json(
      { available: false, investors: [], error: "Database is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const sql = neon(databaseUrl);
    const needle = `%${query}%`;
    const rows = await sql`
      WITH mentions AS (
        SELECT
          substring(tag FROM length('investor-mention:') + 1) AS investor_name,
          n.id,
          n.title_en,
          n.original_url,
          n.company,
          n.source_name,
          n.published_at
        FROM news_items n
        CROSS JOIN LATERAL unnest(COALESCE(n.tags, ARRAY[]::text[])) AS tag
        WHERE n.status = 'published'
          AND tag LIKE 'investor-mention:%'
          AND length(substring(tag FROM length('investor-mention:') + 1)) > 1
          AND (
            ${query} = ''
            OR substring(tag FROM length('investor-mention:') + 1) ILIKE ${needle}
            OR n.title_en ILIKE ${needle}
            OR COALESCE(n.company, '') ILIKE ${needle}
          )
      )
      SELECT
        investor_name,
        COUNT(DISTINCT id)::int AS mention_count,
        COUNT(DISTINCT company)::int AS company_count,
        COALESCE(
          ARRAY_AGG(DISTINCT company) FILTER (WHERE company IS NOT NULL),
          ARRAY[]::text[]
        ) AS companies,
        COALESCE(
          JSONB_AGG(DISTINCT JSONB_BUILD_OBJECT(
            'title', title_en,
            'url', original_url,
            'company', company,
            'source', source_name,
            'published_at', published_at
          )) FILTER (WHERE original_url IS NOT NULL),
          '[]'::jsonb
        ) AS evidence
      FROM mentions
      GROUP BY investor_name
      ORDER BY COUNT(DISTINCT id) DESC, investor_name ASC
      LIMIT ${limit}
    `;

    const investors = rows as unknown as InvestorRecord[];
    const fundingDataCredentialConfigured = Boolean(process.env.FUNDINGDATA_API_KEY?.trim());
    const dataStatus = investors.length > 0
      ? "indexed"
      : fundingDataCredentialConfigured
        ? "awaiting_collector_sync"
        : "fundingdata_credential_required";
    return NextResponse.json(
      {
        available: true,
        dataStatus,
        fundingDataCredentialConfigured,
        source: "PCELL indexed financing and capital-event records",
        provenance: "Investor names are extracted from cited public funding records. They are discovery leads, not independently verified investment mandates or endorsements.",
        query,
        count: investors.length,
        investors,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      },
    );
  } catch {
    return NextResponse.json(
      { available: false, investors: [], error: "Investor intelligence query failed." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
