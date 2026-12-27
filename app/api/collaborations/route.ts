import {createHash} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {getMemberSession} from "@/lib/auth/server";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";
export const dynamic="force-dynamic";
type Member={id:string;email:string;emailVerified:true};
async function currentMember():Promise<Member|null>{const s=await getMemberSession();const u=s?.user as ({id?:string;email?:string;emailVerified?:boolean}|undefined);return u?.id&&u.email&&u.emailVerified===true?{id:u.id,email:u.email,emailVerified:true}:null;}
function sameOrigin(req:NextRequest){return Boolean(req.headers.get("origin"))&&req.headers.get("origin")===req.nextUrl.origin;}
function safeId(v:unknown){const n=Number(v);return Number.isSafeInteger(n)&&n>0?n:null;}
async function consumeLimit(userId:string){
 const pepper=process.env.PCELL_RATE_LIMIT_SECRET||process.env.NEON_AUTH_COOKIE_SECRET;
 if(!pepper)throw new Error("rate_limit_secret_not_configured");
 const hash=createHash("sha256").update(pepper+":"+userId).digest("hex");
 const sql=neon(process.env.DATABASE_URL!);
 const result=await sql`SELECT pcell_consume_collaboration_limit(${hash},5) AS count`;
 const rows=result as unknown as Array<{count:number|string}>;
 return Number(rows[0]?.count||0)<=5;
}
export async function GET(req:NextRequest){
 if(!process.env.DATABASE_URL)return NextResponse.json({opportunities:[]},{headers:{"Cache-Control":"no-store"}});
 try{
  const sql=neon(process.env.DATABASE_URL),mine=req.nextUrl.searchParams.get("mine")==="1",applications=req.nextUrl.searchParams.get("applications")==="1";
  if(mine||applications){
   const user=await currentMember();if(!user)return NextResponse.json({error:"Verified member sign-in required."},{status:401});
   if(applications){
    const rows=await sql`SELECT a.id,a.opportunity_id,a.message,a.status,a.owner_response,a.created_at,
      o.title AS opportunity_title,o.owner_user_id,p.display_name AS applicant_name,p.institution AS applicant_institution,p.country AS applicant_country
      FROM pcell_collaboration_applications a
      JOIN pcell_collaboration_opportunities o ON o.id=a.opportunity_id
      LEFT JOIN pcell_scientist_profiles p ON p.auth_user_id=a.applicant_user_id
      WHERE o.owner_user_id=${user.id} ORDER BY a.created_at DESC LIMIT 100`;
    return NextResponse.json({applications:rows},{headers:{"Cache-Control":"no-store"}});
   }
   const rows=await sql`SELECT id,title,summary,opportunity_type,research_areas,skills,institution,country,commitment,deadline,status,created_at,
    (SELECT count(*)::int FROM pcell_collaboration_applications a WHERE a.opportunity_id=o.id) AS application_count
    FROM pcell_collaboration_opportunities o WHERE owner_user_id=${user.id} ORDER BY created_at DESC LIMIT 100`;
   return NextResponse.json({opportunities:rows},{headers:{"Cache-Control":"no-store"}});
  }
  const rows=await sql`SELECT o.id,o.title,o.summary,o.opportunity_type,o.research_areas,o.skills,o.institution,o.country,o.commitment,o.deadline,o.created_at,
   p.display_name AS owner_name,p.headline AS owner_headline,p.public_slug AS owner_slug,
   (SELECT count(*)::int FROM pcell_collaboration_applications a WHERE a.opportunity_id=o.id AND a.status<>'withdrawn') AS application_count
   FROM pcell_collaboration_opportunities o JOIN pcell_scientist_profiles p ON p.id=o.owner_profile_id
   WHERE o.status='published' AND p.visibility='public' AND p.verification_status='verified'
    AND (o.deadline IS NULL OR o.deadline>now())
   ORDER BY o.created_at DESC LIMIT 100`;
  return NextResponse.json({opportunities:rows},{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=300"}});
 }catch(error){console.error("[PCELL] Collaboration board read failed",error instanceof Error?error.name:"UnknownError");return NextResponse.json({error:"Collaboration board is temporarily unavailable."},{status:503});}
}
export async function POST(req:NextRequest){
 const user=await currentMember();if(!user)return NextResponse.json({error:"Verified member sign-in required."},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:"Invalid request origin."},{status:403});
 if(!process.env.DATABASE_URL)return NextResponse.json({error:"Collaboration board is not configured."},{status:503});
 let body: unknown;
 try { body = await readLimitedJsonBody(req, 12000); } catch (error) {
  if (error instanceof Error && "code" in error && error.code === "REQUEST_TOO_LARGE") return NextResponse.json({error:"Request too large."},{status:413});
  return NextResponse.json({error:"Invalid submission."},{status:400});
 }
 try{
  if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid submission."},{status:400});
  const v=body as Record<string,unknown>,action=v.action;
  const sql=neon(process.env.DATABASE_URL);
  if(!await consumeLimit(user.id))return NextResponse.json({error:"Hourly submission limit reached."},{status:429});
  if(action==="create"){
   const title=typeof v.title==="string"?v.title.trim():"",summary=typeof v.summary==="string"?v.summary.trim():"";
   const type=String(v.opportunity_type||"");
   const allowed=["research","clinical","data_analysis","grant","publication","training","industry"];
   if(title.length<12||title.length>180||summary.length<40||summary.length>5000||!allowed.includes(type))return NextResponse.json({error:"Check the title, summary and opportunity type."},{status:400});
   const profile=await sql`SELECT id FROM pcell_scientist_profiles WHERE auth_user_id=${user.id} AND visibility='public' AND verification_status='verified' LIMIT 1`;
   if(!profile.length)return NextResponse.json({error:"A linked, verified public scientist profile is required to post an opportunity."},{status:403});
   const areas=Array.isArray(v.research_areas)?v.research_areas.filter((x):x is string=>typeof x==="string").map(x=>x.trim()).filter(Boolean).slice(0,12):[];
   const skills=Array.isArray(v.skills)?v.skills.filter((x):x is string=>typeof x==="string").map(x=>x.trim()).filter(Boolean).slice(0,20):[];
   const institution=typeof v.institution==="string"?v.institution.trim().slice(0,180):null;
   const country=typeof v.country==="string"?v.country.trim().slice(0,100):null;
   const commitment=typeof v.commitment==="string"?v.commitment.trim().slice(0,120):null;
   const deadline=typeof v.deadline==="string"&&v.deadline?new Date(v.deadline):null;
   if(deadline&&Number.isNaN(deadline.getTime()))return NextResponse.json({error:"Invalid deadline."},{status:400});
   const rows=await sql`INSERT INTO pcell_collaboration_opportunities(owner_user_id,owner_profile_id,title,summary,opportunity_type,research_areas,skills,institution,country,commitment,deadline)
    VALUES(${user.id},${Number(profile[0].id)},${title},${summary},${type},${areas},${skills},${institution},${country},${commitment},${deadline?.toISOString()||null}) RETURNING id,status`;
   return NextResponse.json({opportunity:rows[0]},{status:201,headers:{"Cache-Control":"no-store"}});
  }
  if(action==="apply"){
   const opportunityId=safeId(v.opportunity_id),message=typeof v.message==="string"?v.message.trim():"";
   if(!opportunityId||message.length<30||message.length>3000)return NextResponse.json({error:"A valid opportunity and a 30–3000 character application are required."},{status:400});
   const target=await sql`SELECT owner_user_id FROM pcell_collaboration_opportunities WHERE id=${opportunityId} AND status='published' AND (deadline IS NULL OR deadline>now()) LIMIT 1`;
   if(!target.length)return NextResponse.json({error:"This opportunity is no longer accepting applications."},{status:404});
   if(target[0].owner_user_id===user.id)return NextResponse.json({error:"You cannot apply to your own opportunity."},{status:400});
   const profile=await sql`SELECT id FROM pcell_scientist_profiles WHERE auth_user_id=${user.id} AND visibility='public' AND verification_status='verified' LIMIT 1`;
   const rows=await sql`INSERT INTO pcell_collaboration_applications(opportunity_id,applicant_user_id,applicant_profile_id,message)
    VALUES(${opportunityId},${user.id},${profile.length?Number(profile[0].id):null},${message})
    ON CONFLICT(opportunity_id,applicant_user_id) DO NOTHING RETURNING id,status`;
   if(!rows.length)return NextResponse.json({error:"You have already applied to this opportunity."},{status:409});
   return NextResponse.json({application:rows[0]},{status:201,headers:{"Cache-Control":"no-store"}});
  }
  return NextResponse.json({error:"Unknown action."},{status:400});
 }catch(error){console.error("[PCELL] Collaboration submission failed",error instanceof Error?error.name:"UnknownError");return NextResponse.json({error:"Submission could not be completed."},{status:503});}
}
export async function PATCH(req:NextRequest){
 const user=await currentMember();if(!user)return NextResponse.json({error:"Verified member sign-in required."},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:"Invalid request origin."},{status:403});
 let body: unknown;
 try { body = await readLimitedJsonBody(req, 5000); } catch (error) {
  if (error instanceof Error && "code" in error && error.code === "REQUEST_TOO_LARGE") return NextResponse.json({error:"Request too large."},{status:413});
  return NextResponse.json({error:"Invalid decision."},{status:400});
 }
 try{
  if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid decision."},{status:400});
  const v=body as Record<string,unknown>,id=safeId(v.application_id),status=String(v.status||"");
  if(!id||!["accepted","declined"].includes(status))return NextResponse.json({error:"Invalid application decision."},{status:400});
  const response=typeof v.owner_response==="string"?v.owner_response.trim():"";
  if(response.length>2000)return NextResponse.json({error:"Response is too long."},{status:400});
  const sql=neon(process.env.DATABASE_URL!);
  const rows=await sql`UPDATE pcell_collaboration_applications a SET status=${status},owner_response=${response||null},updated_at=now()
   FROM pcell_collaboration_opportunities o
   WHERE a.id=${id} AND o.id=a.opportunity_id AND o.owner_user_id=${user.id} AND a.status='pending'
   RETURNING a.id,a.status`;
  if(!rows.length)return NextResponse.json({error:"Application not found or already reviewed."},{status:404});
  return NextResponse.json({application:rows[0]},{headers:{"Cache-Control":"no-store"}});
 }catch(error){console.error("[PCELL] Collaboration decision failed",error instanceof Error?error.name:"UnknownError");return NextResponse.json({error:"Decision could not be saved."},{status:503});}
}
