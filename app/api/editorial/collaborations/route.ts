import {NextRequest,NextResponse} from "next/server";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";
import {neon} from "@neondatabase/serverless";
export const dynamic="force-dynamic";
function database(){if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL is not configured");return neon(process.env.DATABASE_URL);}
function isAdmin(req:NextRequest){return req.headers.get("x-pcell-editorial-role")==="admin";}
function validOrigin(req:NextRequest){return Boolean(req.headers.get("origin"))&&req.headers.get("origin")===req.nextUrl.origin;}
export async function GET(req:NextRequest){
 if(!isAdmin(req))return NextResponse.json({error:"Administrator access required."},{status:403});
 try{const status=req.nextUrl.searchParams.get("status")||"pending_review";const allowed=["pending_review","published","paused","closed","rejected","all"];if(!allowed.includes(status))return NextResponse.json({error:"Invalid status filter."},{status:400});
 const rows=await database()`SELECT o.id,o.title,o.summary,o.opportunity_type,o.research_areas,o.skills,o.institution,o.country,o.commitment,o.deadline,o.status,o.created_at,
 p.display_name AS owner_name,p.contact_email AS owner_contact_email,p.institution AS profile_institution
 FROM pcell_collaboration_opportunities o JOIN pcell_scientist_profiles p ON p.id=o.owner_profile_id
 WHERE (${status}='all' OR o.status=${status}) ORDER BY o.created_at DESC LIMIT 200`;
 return NextResponse.json({opportunities:rows},{headers:{"Cache-Control":"no-store"}});
 }catch(error){console.error("[PCELL] Editorial collaboration queue failed",error instanceof Error?error.name:"UnknownError");return NextResponse.json({error:"Editorial queue unavailable."},{status:503});}
}
export async function PATCH(req:NextRequest){
 if(!isAdmin(req))return NextResponse.json({error:"Administrator access required."},{status:403});
 if(!validOrigin(req))return NextResponse.json({error:"Invalid request origin."},{status:403});
 try{const body:unknown=await readLimitedJsonBody(req, 6000);if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid review action."},{status:400});
 const v=body as Record<string,unknown>,id=Number(v.id),status=String(v.status||"");
 if(!Number.isSafeInteger(id)||id<1||!["published","rejected","paused","closed"].includes(status))return NextResponse.json({error:"Invalid review decision."},{status:400});
 const rows=await database()`UPDATE pcell_collaboration_opportunities SET status=${status},updated_at=now() WHERE id=${id} RETURNING id,title,status`;
 if(!rows.length)return NextResponse.json({error:"Opportunity not found."},{status:404});
 return NextResponse.json({opportunity:rows[0]},{headers:{"Cache-Control":"no-store"}});
 }catch(error){
 if(error instanceof Error && "code" in error){if(error.code==="REQUEST_TOO_LARGE")return NextResponse.json({error:"Request too large."},{status:413});if(error.code==="INVALID_JSON")return NextResponse.json({error:"Invalid JSON."},{status:400});}
 console.error("[PCELL] Editorial collaboration review failed",error instanceof Error?error.name:"UnknownError");return NextResponse.json({error:"Review action failed."},{status:503});}
}
