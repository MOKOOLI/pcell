import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";

export const dynamic = "force-dynamic";
function database(){if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL is not configured");return neon(process.env.DATABASE_URL);}
function isAdmin(req:NextRequest){return req.headers.get("x-pcell-editorial-role")==="admin";}
function validOrigin(req:NextRequest){return Boolean(req.headers.get("origin"))&&req.headers.get("origin")===req.nextUrl.origin;}
function validId(v:unknown){const id=Number(v);return Number.isSafeInteger(id)&&id>0?id:null;}

export async function GET(req:NextRequest){
 if(!isAdmin(req))return NextResponse.json({error:"Administrator access required."},{status:403});
 const eventId=req.nextUrl.searchParams.get("event_id");
 if(eventId&&!/^\d+$/.test(eventId))return NextResponse.json({error:"Invalid event id."},{status:400});
 try{
  const sql=database();
  const rows=eventId?await sql`
   SELECT q.id,q.event_id,e.title AS event_title,q.display_name,q.question,q.is_anonymous,q.status,q.answer,q.answered_by,q.answered_at,q.created_at
   FROM pcell_event_questions q JOIN pcell_events e ON e.id=q.event_id
   WHERE q.event_id=${Number(eventId)}
   ORDER BY CASE q.status WHEN 'pending_review' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,q.created_at DESC LIMIT 300
  `:await sql`
   SELECT q.id,q.event_id,e.title AS event_title,q.display_name,q.question,q.is_anonymous,q.status,q.answer,q.answered_by,q.answered_at,q.created_at
   FROM pcell_event_questions q JOIN pcell_events e ON e.id=q.event_id
   ORDER BY CASE q.status WHEN 'pending_review' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,q.created_at DESC LIMIT 300
  `;
  return NextResponse.json({questions:rows},{headers:{"Cache-Control":"no-store"}});
 }catch(error){console.error("[PCELL] Q&A moderation load failed",error instanceof Error?error.name:"UnknownError");return NextResponse.json({error:"Q&A moderation is unavailable."},{status:503});}
}
export async function PATCH(req:NextRequest){
 if(!isAdmin(req))return NextResponse.json({error:"Administrator access required."},{status:403});
 if(!validOrigin(req))return NextResponse.json({error:"Invalid request origin."},{status:403});
 if(Number(req.headers.get("content-length")||"0")>5000)return NextResponse.json({error:"Request too large."},{status:413});
 try{
  const body:unknown=await readLimitedJsonBody(req, 6000);
  if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid moderation action."},{status:400});
  const v=body as Record<string,unknown>,id=validId(v.id),status=v.status;
  const answer=typeof v.answer==="string"?v.answer.trim():null;
  if(!id||!["approved","answered","rejected"].includes(String(status)))return NextResponse.json({error:"Invalid moderation action."},{status:400});
  if(status==="answered"&&(!answer||answer.length<3||answer.length>5000))return NextResponse.json({error:"An answer between 3 and 5000 characters is required."},{status:400});
  if(answer!==null&&answer.length>5000)return NextResponse.json({error:"Answer is too long."},{status:400});
  const actor=req.headers.get("x-pcell-editorial-actor")||"admin";
  const rows=await database()`
   UPDATE pcell_event_questions
   SET status=${status as string},
       answer=${status==="answered"?answer:null},
       answered_by=${status==="answered"?actor:null},
       answered_at=CASE WHEN ${status==="answered"} THEN now() ELSE NULL END
   WHERE id=${id}
   RETURNING id,event_id,status,answer,answered_at
  `;
  if(!rows.length)return NextResponse.json({error:"Question not found."},{status:404});
  return NextResponse.json({question:rows[0]},{headers:{"Cache-Control":"no-store"}});
 }catch(error){
  if(error instanceof Error && "code" in error){
   if(error.code==="REQUEST_TOO_LARGE")return NextResponse.json({error:"Request too large."},{status:413});
   if(error.code==="INVALID_JSON")return NextResponse.json({error:"Invalid moderation action."},{status:400});
  }
  console.error("[PCELL] Q&A moderation action failed",error instanceof Error?error.name:"UnknownError");return NextResponse.json({error:"Could not update question."},{status:503});
 }
}
