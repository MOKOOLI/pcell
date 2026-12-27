import { NextRequest, NextResponse } from "next/server";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";
import { neon } from "@neondatabase/serverless";
import { getMemberSession } from "@/lib/auth/server";

export const dynamic = "force-dynamic";
type Member = { id: string; email: string };
async function currentMember(): Promise<Member | null> {
  const session = await getMemberSession();
  const user = session?.user as ({ id?: string; email?: string; emailVerified?: boolean } | undefined);
  return user?.id && user.email && user.emailVerified === true ? { id: user.id, email: user.email } : null;
}
function validOrigin(req: NextRequest) {
  return Boolean(req.headers.get("origin")) && req.headers.get("origin") === req.nextUrl.origin;
}
function list(value: unknown, maxItems: number, maxLength: number): string[] | null {
  if (!Array.isArray(value) || value.length > maxItems || value.some(x => typeof x !== "string")) return null;
  const items = value.map(x => (x as string).trim()).filter(Boolean);
  if (items.some(x => x.length > maxLength)) return null;
  return items;
}
function httpsUrl(value: unknown): string | null | undefined {
  if (value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  try { const url = new URL(value.trim()); return url.protocol === "https:" && !url.username && !url.password ? url.toString() : undefined; }
  catch { return undefined; }
}
export async function GET() {
  const user = await currentMember();
  if (!user) return NextResponse.json({ error: "Verified member sign-in required." }, { status: 401 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Profile management is not configured." }, { status: 503 });
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`SELECT id, display_name, headline, institution, country, bio, expertise, orcid, researcher_id, lab_skills, career_history, publication_links, collaboration_interests, website_url, scholar_url, linkedin_url, visibility, verification_status
      FROM pcell_scientist_profiles WHERE auth_user_id=${user.id} LIMIT 1`;
    if (!rows.length) return NextResponse.json({ error: "No verified scientist profile is linked to this account yet." }, { status: 404 });
    return NextResponse.json({ profile: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[PCELL] Member profile load failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Profile is temporarily unavailable." }, { status: 503 });
  }
}
export async function PATCH(req: NextRequest) {
  const user = await currentMember();
  if (!user) return NextResponse.json({ error: "Verified member sign-in required." }, { status: 401 });
  if (!validOrigin(req)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  if (Number(req.headers.get("content-length") || "0") > 24000) return NextResponse.json({ error: "Request too large." }, { status: 413 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Profile management is not configured." }, { status: 503 });
  try {
    const body: unknown = await readLimitedJsonBody(req, 24000);
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid profile." }, { status: 400 });
    const v = body as Record<string, unknown>;
    const displayName = typeof v.display_name === "string" ? v.display_name.trim() : "";
    const headline = typeof v.headline === "string" ? v.headline.trim() : "";
    const institution = typeof v.institution === "string" ? v.institution.trim() : "";
    const country = typeof v.country === "string" ? v.country.trim() : "";
    const bio = typeof v.bio === "string" ? v.bio.trim() : "";
    const expertise = list(v.expertise, 12, 60);
    const labSkills = list(v.lab_skills, 30, 100);
    const careerHistory = list(v.career_history, 20, 240);
    const publicationLinks = list(v.publication_links, 20, 500);
    const collaborationInterests = list(v.collaboration_interests, 20, 120);
    const orcid = typeof v.orcid === "string" ? v.orcid.trim() : "";
    const researcherId = typeof v.researcher_id === "string" ? v.researcher_id.trim() : "";
    const websiteUrl = httpsUrl(v.website_url), scholarUrl = httpsUrl(v.scholar_url), linkedinUrl = httpsUrl(v.linkedin_url);
    if (displayName.length < 2 || displayName.length > 160 || headline.length > 200 || institution.length > 200 || country.length > 120 || bio.length < 30 || bio.length > 3000 || researcherId.length > 120 || (orcid && !/^\d{4}-\d{4}-\d{4}-[\dX]{4}$/i.test(orcid))) return NextResponse.json({ error: "Please check the name, biography, ORCID and field lengths." }, { status: 400 });
    if (!expertise || !labSkills || !careerHistory || !publicationLinks || !collaborationInterests || websiteUrl === undefined || scholarUrl === undefined || linkedinUrl === undefined || publicationLinks.some(x => !httpsUrl(x))) return NextResponse.json({ error: "Lists or links are invalid. All profile links must use HTTPS." }, { status: 400 });
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`UPDATE pcell_scientist_profiles SET
      display_name=${displayName}, headline=${headline || null}, institution=${institution || null}, country=${country || null}, bio=${bio},
      expertise=${expertise}, orcid=${orcid || null}, researcher_id=${researcherId || null}, lab_skills=${labSkills}, career_history=${careerHistory},
      publication_links=${publicationLinks}, collaboration_interests=${collaborationInterests}, website_url=${websiteUrl}, scholar_url=${scholarUrl}, linkedin_url=${linkedinUrl}, updated_at=now()
      WHERE auth_user_id=${user.id} AND verification_status='verified' RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: "Only an editorially verified profile linked to your account can be edited." }, { status: 404 });
    return NextResponse.json({ updated: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && "code" in error) {
      const code = error.code;
      if (code === "REQUEST_TOO_LARGE") return NextResponse.json({ error: "Request too large." }, { status: 413 });
      if (code === "INVALID_JSON") return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }
    console.error("[PCELL] Member profile update failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Profile update failed. Please try again later." }, { status: 503 });
  }
}
