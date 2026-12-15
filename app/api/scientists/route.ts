import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const dynamic = "force-dynamic";

function secureUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try { const u=new URL(value.trim()); return u.protocol==="https:" && !u.username && !u.password ? u.toString() : null; }
  catch { return null; }
}

function requesterHash(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || req.headers.get("x-real-ip")?.trim()
    || "unknown";
  const pepper = process.env.PCELL_RATE_LIMIT_SECRET || process.env.CRON_SECRET || process.env.DATABASE_URL || "pcell-public";
  return createHash("sha256").update(pepper + ":" + forwarded).digest("hex");
}

export async function GET() {
  if (!process.env.DATABASE_URL) return NextResponse.json({ profiles: [] });
  try {
    const sql=neon(process.env.DATABASE_URL);
    const profiles=await sql`SELECT id,display_name,headline,institution,country,bio,expertise,orcid,researcher_id,lab_skills,career_history,publication_links,collaboration_interests,website_url,scholar_url,linkedin_url,public_slug,(auth_user_id IS NOT NULL) AS can_message
      FROM pcell_scientist_profiles WHERE visibility='public' AND verification_status='verified'
      ORDER BY display_name ASC LIMIT 200`;
    return NextResponse.json({profiles},{headers:{"Cache-Control":"public, s-maxage=300, stale-while-revalidate=600"}});
  } catch { return NextResponse.json({error:"Scientist directory is temporarily unavailable."},{status:503}); }
}

export async function POST(req: NextRequest) {
  if (!req.headers.get("origin") || req.headers.get("origin")!==req.nextUrl.origin)
    return NextResponse.json({error:"Invalid request origin."},{status:403});
  try {
    const body: unknown=await req.json();
    if (!body || typeof body!=="object" || Array.isArray(body)) return NextResponse.json({error:"Invalid profile."},{status:400});
    const v=body as Record<string,unknown>;
    if (v.websiteTrap) return NextResponse.json({accepted:true},{status:202});
    const name=typeof v.name==="string"?v.name.trim().slice(0,160):"";
    const email=typeof v.email==="string"?v.email.trim().slice(0,254):"";
    const headline=typeof v.headline==="string"?v.headline.trim().slice(0,200):"";
    const institution=typeof v.institution==="string"?v.institution.trim().slice(0,200):"";
    const country=typeof v.country==="string"?v.country.trim().slice(0,120):"";
    const bio=typeof v.bio==="string"?v.bio.trim().slice(0,3000):"";
    const expertise=Array.isArray(v.expertise)?v.expertise.filter((x):x is string=>typeof x==="string").map(x=>x.trim().slice(0,60)).filter(Boolean).slice(0,12):[];
    const orcid=typeof v.orcid==="string"?v.orcid.trim().slice(0,30):"";
    const researcherId=typeof v.researcherId==="string"?v.researcherId.trim().slice(0,120):"";
    const listField=(value:unknown,maxItems:number,maxLength:number)=>Array.isArray(value)?value.filter((x):x is string=>typeof x==="string").map(x=>x.trim().slice(0,maxLength)).filter(Boolean).slice(0,maxItems):[];
    const labSkills=listField(v.labSkills,30,100);
    const careerHistory=listField(v.careerHistory,20,240);
    const collaborationInterests=listField(v.collaborationInterests,20,120);
    const rawPublications=listField(v.publicationLinks,20,500);
    const publicationLinks=rawPublications.map(secureUrl);
    if(rawPublications.some((url,i)=>!publicationLinks[i])) return NextResponse.json({error:"Publication links must use https."},{status:400});
    const websiteUrl=v.websiteUrl?secureUrl(v.websiteUrl):null;
    const scholarUrl=v.scholarUrl?secureUrl(v.scholarUrl):null;
    const linkedinUrl=v.linkedinUrl?secureUrl(v.linkedinUrl):null;
    if(name.length<2 || bio.length<30 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || v.consent!==true)
      return NextResponse.json({error:"Name, valid email, a short biography and consent are required."},{status:400});
    if(v.websiteUrl && !websiteUrl || v.scholarUrl && !scholarUrl || v.linkedinUrl && !linkedinUrl)
      return NextResponse.json({error:"Profile links must use https."},{status:400});
    if(orcid && !/^\d{4}-\d{4}-\d{4}-[\dX]{4}$/i.test(orcid))
      return NextResponse.json({error:"Enter ORCID in 0000-0000-0000-0000 format."},{status:400});
    if(!process.env.DATABASE_URL) return NextResponse.json({error:"Profile submissions are temporarily unavailable."},{status:503});
    const sql=neon(process.env.DATABASE_URL);
    const limit=await sql`SELECT pcell_consume_public_submission_limit('scientist_profile',${requesterHash(req)},3) AS count`;
    if(Number(limit[0]?.count||0)>3)
      return NextResponse.json({error:"Daily profile request limit reached. Please try again tomorrow."},{status:429,headers:{"Cache-Control":"no-store"}});
    const result=await sql`INSERT INTO pcell_scientist_profiles(display_name,headline,institution,country,bio,expertise,orcid,researcher_id,lab_skills,career_history,publication_links,collaboration_interests,website_url,scholar_url,linkedin_url,contact_email,visibility,verification_status,consent_at)
      VALUES(${name},${headline||null},${institution||null},${country||null},${bio},${expertise},${orcid||null},${researcherId||null},${labSkills},${careerHistory},${publicationLinks},${collaborationInterests},${websiteUrl},${scholarUrl},${linkedinUrl},${email},'private','pending',now())
      RETURNING id`;
    return NextResponse.json({accepted:true,id:result[0].id,status:"pending_review"},{status:201,headers:{"Cache-Control":"no-store"}});
  } catch(error) {
    console.error("[PCELL] Scientist profile submission failed",error instanceof Error?error.name:"UnknownError");
    return NextResponse.json({error:"Profile submission failed. Please try again later."},{status:503});
  }
}
