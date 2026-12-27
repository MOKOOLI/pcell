import {NextRequest,NextResponse} from "next/server";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";
import {neon} from "@neondatabase/serverless";
import {getMemberSession} from "@/lib/auth/server";
export const dynamic="force-dynamic";
async function member(){
 const s=await getMemberSession();
 const u=s?.user as ({id?:string;emailVerified?:boolean}|undefined);
 return u?.id&&u.emailVerified===true?u.id:null;
}
function sameOrigin(req:NextRequest){
 return Boolean(req.headers.get("origin"))&&req.headers.get("origin")===req.nextUrl.origin;
}
export async function GET(req:NextRequest){
 const userId=await member();
 if(!userId)return NextResponse.json({error:"Verified member sign-in required."},{status:401});
 if(!process.env.DATABASE_URL)return NextResponse.json({error:"Notifications are not configured."},{status:503});
 try{
  const sql=neon(process.env.DATABASE_URL);
  const rows=await sql`SELECT id,notification_type,title,body,target_path,related_entity_type,related_entity_id,created_at,read_at
   FROM pcell_member_notifications WHERE recipient_user_id=${userId}
   ORDER BY created_at DESC LIMIT 50`;
  const counts=await sql`SELECT count(*)::int AS unread_count FROM pcell_member_notifications
   WHERE recipient_user_id=${userId} AND read_at IS NULL`;
  return NextResponse.json({notifications:rows,unread_count:Number(counts[0]?.unread_count||0)},
   {headers:{"Cache-Control":"no-store"}});
 }catch(error){
  console.error("[PCELL] Notification inbox read failed",error instanceof Error?error.name:"UnknownError");
  return NextResponse.json({error:"Notification inbox is temporarily unavailable."},{status:503});
 }
}
export async function PATCH(req:NextRequest){
 const userId=await member();
 if(!userId)return NextResponse.json({error:"Verified member sign-in required."},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:"Invalid request origin."},{status:403});
 if(!process.env.DATABASE_URL)return NextResponse.json({error:"Notifications are not configured."},{status:503});
 try{
  const body:unknown=await readLimitedJsonBody(req, 3000);
  if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid request."},{status:400});
  const v=body as Record<string,unknown>,sql=neon(process.env.DATABASE_URL);
  if(v.mark_all===true){
   await sql`UPDATE pcell_member_notifications SET read_at=now()
    WHERE recipient_user_id=${userId} AND read_at IS NULL`;
   return NextResponse.json({ok:true});
  }
  const id=Number(v.id);
  if(!Number.isSafeInteger(id)||id<1)return NextResponse.json({error:"A valid notification id is required."},{status:400});
  const rows=await sql`UPDATE pcell_member_notifications SET read_at=coalesce(read_at,now())
   WHERE id=${id} AND recipient_user_id=${userId} RETURNING id,read_at`;
  if(!rows.length)return NextResponse.json({error:"Notification not found."},{status:404});
  return NextResponse.json({notification:rows[0]},{headers:{"Cache-Control":"no-store"}});
 }catch(error){
  if (error instanceof Error && "code" in error) {
      const code = error.code;
      if (code === "REQUEST_TOO_LARGE") return NextResponse.json({ error: "Request too large." }, { status: 413 });
      if (code === "INVALID_JSON") return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }
    console.error("[PCELL] Notification update failed",error instanceof Error?error.name:"UnknownError");
  return NextResponse.json({error:"Notification update could not be saved."},{status:503});
 }
}
