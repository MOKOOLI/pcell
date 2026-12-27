import { NextRequest, NextResponse } from "next/server";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";
import { hashPublicSubmissionRequester } from "@/lib/public-submission-rate-limit.mjs";
import { neon } from "@neondatabase/serverless";
import { isCgtRelevantText } from "@/lib/cgt-relevance.mjs";
import { normalizeOpportunityModality, normalizeSubmittedOpportunityModalities } from "@/lib/opportunity-filter-utils.mjs";

export const dynamic = "force-dynamic";
const TYPES = new Set(["job","internship","phd","postdoc","scholarship","grant","investment_project","partnership","collaboration","training"]);

function safeHttps(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : null;
  } catch { return null; }
}

export async function GET(req: NextRequest) {
  if (!process.env.DATABASE_URL) return NextResponse.json({ opportunities: [], databaseConfigured: false });
  try {
    const sql = neon(process.env.DATABASE_URL);
    const params = req.nextUrl.searchParams;
    const requestedType = params.get("type") || "";
    const type = requestedType === "all" || TYPES.has(requestedType) ? requestedType : "";
    const q = (params.get("q") || "").trim().slice(0, 120);
    const country = (params.get("country") || "").trim().slice(0, 120);
    const modality = normalizeOpportunityModality(params.get("modality"));
    const remote = ["all", "true", "false"].includes(params.get("remote") || "")
      ? (params.get("remote") || "all") : "all";
    const deadline = params.get("deadline") === "all" ? "all" : "active";
    const needle = `%${q}%`;
    const countryNeedle = `%${country}%`;
    const remoteValue = remote === "true";
    const rows = await sql`SELECT id,opportunity_type,title,title_fa,summary,summary_fa,modalities,organization,country,remote,project_stage,funding_amount,funding_currency,deadline,source_url,application_url,contact_email,source_attribution,featured,created_at
      FROM pcell_opportunities
      WHERE status='published'
        AND (${type}='' OR ${type}='all' OR opportunity_type=${type})
        AND (${deadline}='all' OR deadline IS NULL OR deadline >= now() - interval '30 days')
        AND (${q}='' OR title ILIKE ${needle} OR COALESCE(summary,'') ILIKE ${needle}
          OR COALESCE(organization,'') ILIKE ${needle}
          OR EXISTS (SELECT 1 FROM unnest(COALESCE(modalities,ARRAY[]::text[])) search_modality WHERE search_modality ILIKE ${needle}))
        AND (${country}='' OR COALESCE(country,'') ILIKE ${countryNeedle})
        AND (${remote}='all' OR remote=${remoteValue})
        AND (${modality}='' OR EXISTS (
          SELECT 1 FROM unnest(COALESCE(modalities,ARRAY[]::text[])) listed_modality
          WHERE lower(listed_modality)=lower(${modality})
        ))
      ORDER BY featured DESC, deadline ASC NULLS LAST, created_at DESC LIMIT 100`;
    const opportunities = rows.filter((row) => isCgtRelevantText([
      row.title, row.title_fa, row.summary, row.summary_fa,
      Array.isArray(row.modalities) ? row.modalities.join(" ") : "",
    ].filter(Boolean).join(" ")));
    return NextResponse.json({ opportunities, databaseConfigured: true }, {
      headers: { "Cache-Control": "public, s-maxage=180, stale-while-revalidate=300" },
    });
  } catch {
    return NextResponse.json({ error: "Opportunity records are temporarily unavailable. Apply the latest database migration if this is a new installation." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!req.headers.get("origin") || req.headers.get("origin") !== req.nextUrl.origin)
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  if (!process.env.DATABASE_URL)
    return NextResponse.json({ error: "Opportunity submissions are not available until the database is configured." }, { status: 503 });
  try {
    const body: unknown = await readLimitedJsonBody(req, 14000);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return NextResponse.json({ error: "Invalid opportunity submission." }, { status: 400 });
    const v = body as Record<string, unknown>;
    if (v.websiteTrap) return NextResponse.json({ accepted: true }, { status: 202 });
    const type = typeof v.type === "string" ? v.type : "";
    const title = typeof v.title === "string" ? v.title.trim().slice(0,240) : "";
    const summary = typeof v.summary === "string" ? v.summary.trim().slice(0,5000) : "";
    const titleFa = typeof v.titleFa === "string" ? v.titleFa.trim().slice(0,240) : null;
    const summaryFa = typeof v.summaryFa === "string" ? v.summaryFa.trim().slice(0,5000) : null;
    const modalities = normalizeSubmittedOpportunityModalities(v.modalities);
    const organization = typeof v.organization === "string" ? v.organization.trim().slice(0,200) : null;
    const country = typeof v.country === "string" ? v.country.trim().slice(0,120) : null;
    const remote = v.remote === true;
    const projectStage = typeof v.projectStage === "string" ? v.projectStage.trim().slice(0,120) : null;
    const amount = v.fundingAmount === "" || v.fundingAmount == null ? null : Number(v.fundingAmount);
    const currency = typeof v.fundingCurrency === "string" ? v.fundingCurrency.toUpperCase().slice(0,3) : null;
    const deadline = typeof v.deadline === "string" && v.deadline ? new Date(v.deadline) : null;
    const sourceUrl = v.sourceUrl ? safeHttps(v.sourceUrl) : null;
    const applicationUrl = v.applicationUrl ? safeHttps(v.applicationUrl) : null;
    const contactEmail = typeof v.contactEmail === "string" ? v.contactEmail.trim().slice(0,254) : null;
    const submitterName = typeof v.submitterName === "string" ? v.submitterName.trim().slice(0,160) : "";
    const submitterEmail = typeof v.submitterEmail === "string" ? v.submitterEmail.trim().slice(0,254) : "";
    const cgtEvidence = [title,titleFa,summary,summaryFa,modalities.join(" ")].filter(Boolean).join(" ");
    if (!TYPES.has(type) || title.length < 8 || summary.length < 30 ||
      submitterName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submitterEmail) ||
      v.consent !== true || !isCgtRelevantText(cgtEvidence))
      return NextResponse.json({ error: "A valid category, title, description, contact, consent and explicit cell- or gene-therapy relevance are required." }, { status: 400 });
    if ((v.sourceUrl && !sourceUrl) || (v.applicationUrl && !applicationUrl))
      return NextResponse.json({ error: "Source and application links must be valid HTTPS URLs." }, { status: 400 });
    if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))
      return NextResponse.json({ error: "The public contact email is invalid." }, { status: 400 });
    if (amount !== null && (!Number.isFinite(amount) || amount < 0))
      return NextResponse.json({ error: "Funding amount must be a non-negative number." }, { status: 400 });
    if (amount !== null && (!currency || !/^[A-Z]{3}$/.test(currency)))
      return NextResponse.json({ error: "Funding currency must be a three-letter ISO currency code." }, { status: 400 });
    if (deadline && Number.isNaN(deadline.getTime()))
      return NextResponse.json({ error: "Deadline is invalid." }, { status: 400 });
    const sql = neon(process.env.DATABASE_URL);
    const requesterHash = hashPublicSubmissionRequester(
      req,
      process.env.PCELL_RATE_LIMIT_SECRET || process.env.CRON_SECRET || process.env.DATABASE_URL,
    );
    const dailyLimit = await sql`SELECT pcell_consume_public_submission_limit('opportunity_submission', ${requesterHash}, 10) AS count`;
    if (Number(dailyLimit[0]?.count || 0) > 10)
      return NextResponse.json({ error: "Daily submission limit reached. Please try again tomorrow." }, { status: 429, headers: { "Cache-Control": "no-store" } });
    const recent = await sql`SELECT COUNT(*)::int AS count FROM pcell_opportunities
      WHERE lower(submitter_email)=lower(${submitterEmail}) AND created_at > now() - interval '1 hour'`;
    if (Number(recent[0]?.count || 0) >= 5)
      return NextResponse.json({ error: "Submission limit reached. Please try again later." }, { status: 429 });
    await sql`INSERT INTO pcell_opportunities (
      opportunity_type,title,title_fa,summary,summary_fa,modalities,organization,country,remote,project_stage,
      funding_amount,funding_currency,deadline,source_url,application_url,contact_email,
      submitter_name,submitter_email,consent_at,status
    ) VALUES (
      ${type},${title},${titleFa},${summary},${summaryFa},${modalities},${organization},${country},${remote},${projectStage},
      ${amount},${currency},${deadline?.toISOString() || null},${sourceUrl},${applicationUrl},${contactEmail},
      ${submitterName},${submitterEmail},now(),'pending_review'
    )`;
    return NextResponse.json({ accepted: true, status: "pending_review" }, { status: 202 });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "REQUEST_TOO_LARGE") return NextResponse.json({ error: "Submission is too large." }, { status: 413 });
    if (error instanceof Error && "code" in error && error.code === "INVALID_JSON") return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    return NextResponse.json({ error: "Could not save this opportunity. Please retry later." }, { status: 503 });
  }
}
