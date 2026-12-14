import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { authenticateApiRequest, recordApiUsage } from "@/lib/api-auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const resources = new Set(["companies", "clinical-trials", "patents", "funding", "events", "news", "therapies"]);
const responseHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(request: NextRequest, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  if (!resources.has(resource)) return NextResponse.json({ error: "Unknown API resource.", available_resources: [...resources] }, { status: 404, headers: responseHeaders });
  const auth = await authenticateApiRequest(request, resource);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: responseHeaders });

  const params = request.nextUrl.searchParams;
  const q = (params.get("q") || "").trim().slice(0, 120);
  const limit = Math.min(100, Math.max(1, Number.parseInt(params.get("limit") || "25", 10) || 25));
  const offset = Math.min(10000, Math.max(0, Number.parseInt(params.get("offset") || "0", 10) || 0));
  const phase = (params.get("phase") || "").trim().slice(0, 40);
  const company = (params.get("company") || "").trim().slice(0, 120);

  try {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
    const sql = neon(process.env.DATABASE_URL);
    let rows: any[] = [];
    let total = 0;

    if (resource === "companies") {
      const result = await sql`
        SELECT company, COUNT(*)::int AS records,
          COUNT(*) FILTER (WHERE source_type='clinical_trial')::int AS clinical_trials,
          COUNT(*) FILTER (WHERE source_type='patent')::int AS patents,
          MAX(published_at) AS latest_record
        FROM news_items
        WHERE status='published' AND company IS NOT NULL AND btrim(company)<>''
          AND (${q}='' OR company ILIKE ${"%" + q + "%"})
        GROUP BY company ORDER BY COUNT(*) DESC, MAX(published_at) DESC NULLS LAST
        LIMIT ${limit + 1} OFFSET ${offset}
      `;
      rows = result;
      total = Number((await sql`SELECT COUNT(DISTINCT company)::int AS total FROM news_items WHERE status='published' AND company IS NOT NULL AND btrim(company)<>'' AND (${q}='' OR company ILIKE ${"%" + q + "%"})`)[0]?.total || 0);
    } else {
      const sourceType = resource === "clinical-trials" ? "clinical_trial" : resource === "patents" ? "patent" : resource === "news" ? "news" : null;
      const tag = resource === "funding" ? "event-type:financing" : resource === "events" ? "event:official-event-calendar" : null;
      const techTag = resource === "therapies" ? "tech:%" : null;
      const filter = q ? "%" + q + "%" : "";
      const result = await sql`
        SELECT id, title_en, summary_en, original_url, source_name, source_type,
          published_at, company, trial_phase, external_id, tags, source_confidence,
          trial_status, study_type, enrollment_count, conditions, interventions, countries,
          patent_number, patent_application_number, patent_publication_number,
          patent_filing_date, patent_publication_date, patent_grant_date
        FROM news_items
        WHERE status='published'
          AND (${sourceType}::text IS NULL OR source_type=${sourceType})
          AND (${tag}::text IS NULL OR ${tag}=ANY(COALESCE(tags, ARRAY[]::text[])))
          AND (${techTag}::text IS NULL OR EXISTS (SELECT 1 FROM unnest(COALESCE(tags, ARRAY[]::text[])) t WHERE t LIKE ${techTag}))
          AND (${phase}='' OR COALESCE(trial_phase,'') ILIKE ${"%" + phase + "%"})
          AND (${company}='' OR COALESCE(company,'') ILIKE ${"%" + company + "%"})
          AND (${filter}='' OR title_en ILIKE ${filter} OR COALESCE(summary_en,'') ILIKE ${filter} OR COALESCE(company,'') ILIKE ${filter})
        ORDER BY published_at DESC NULLS LAST, id DESC
        LIMIT ${limit + 1} OFFSET ${offset}
      `;
      rows = result;
      const countRows = await sql`
        SELECT COUNT(*)::int AS total FROM news_items
        WHERE status='published'
          AND (${sourceType}::text IS NULL OR source_type=${sourceType})
          AND (${tag}::text IS NULL OR ${tag}=ANY(COALESCE(tags, ARRAY[]::text[])))
          AND (${techTag}::text IS NULL OR EXISTS (SELECT 1 FROM unnest(COALESCE(tags, ARRAY[]::text[])) t WHERE t LIKE ${techTag}))
          AND (${phase}='' OR COALESCE(trial_phase,'') ILIKE ${"%" + phase + "%"})
          AND (${company}='' OR COALESCE(company,'') ILIKE ${"%" + company + "%"})
          AND (${filter}='' OR title_en ILIKE ${filter} OR COALESCE(summary_en,'') ILIKE ${filter} OR COALESCE(company,'') ILIKE ${filter})
      `;
      total = Number(countRows[0]?.total || 0);
    }

    const hasMore = rows.length > limit;
    const data = rows.slice(0, limit);
    await recordApiUsage(auth.principal.keyPrefix, request.nextUrl.pathname, 200);
    return NextResponse.json({
      data,
      pagination: { limit, offset, total, has_more: hasMore, next_offset: hasMore ? offset + limit : null },
      meta: { api_version: "v1", resource, plan: auth.principal.plan, source_note: "PCELL indexed public-source records; provenance and source confidence are included when available." },
    }, { headers: responseHeaders });
  } catch (error) {
    console.error("[PCELL API] Query failed:", error instanceof Error ? error.name : "UnknownError");
    await recordApiUsage(auth.principal.keyPrefix, request.nextUrl.pathname, 503);
    return NextResponse.json({ error: "The data service is temporarily unavailable." }, { status: 503, headers: responseHeaders });
  }
}
