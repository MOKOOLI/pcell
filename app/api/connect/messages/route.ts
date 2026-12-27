import {createHash} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {getMemberSession} from "@/lib/auth/server";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";
export const dynamic="force-dynamic";
type Member={id:string;email:string;emailVerified:true};
async function currentMember():Promise<Member|null>{const s=await getMemberSession();const u=s?.user as ({id?:string;email?:string;emailVerified?:boolean}|undefined);return u?.id&&u.email&&u.emailVerified===true?{id:u.id,email:u.email,emailVerified:true}:null;}
function validOrigin(req:NextRequest){return Boolean(req.headers.get("origin"))&&req.headers.get("origin")===req.nextUrl.origin;}
function safeId(v:unknown){const n=Number(v);return Number.isSafeInteger(n)&&n>0?n:null;}
async function rateLimit(userId:string){
 const pepper=process.env.PCELL_RATE_LIMIT_SECRET||process.env.NEON_AUTH_COOKIE_SECRET;
 if(!pepper||pepper.length<32)throw new Error("member_rate_limit_secret_not_configured");
 const hash=createHash("sha256").update(pepper+":"+userId).digest("hex");
 const sql=neon(process.env.DATABASE_URL!);
 const result=await sql`SELECT pcell_consume_member_message_limit(${hash},30) AS count`;
 const rows=result as unknown as Array<{count:number|string}>;
 return Number(rows[0]?.count||0)<=30;
}
export async function GET(req:NextRequest){
 const user=await currentMember();if(!user)return NextResponse.json({error:"Verified member sign-in required."},{status:401});
 if(!process.env.DATABASE_URL)return NextResponse.json({error:"Messaging is not configured."},{status:503});
 try{
  const sql=neon(process.env.DATABASE_URL),conversationId=safeId(req.nextUrl.searchParams.get("conversation_id"));
  if(conversationId){
   const allowed=await sql`SELECT id,status,participant_a,participant_b,initiator_user_id,blocked_by_user_id
    FROM pcell_member_conversations WHERE id=${conversationId} AND (${user.id} IN (participant_a,participant_b)) LIMIT 1`;
   if(!allowed.length)return NextResponse.json({error:"Conversation not found."},{status:404});
   if(allowed[0].status==="blocked"&&allowed[0].blocked_by_user_id!==user.id)return NextResponse.json({error:"This conversation is unavailable."},{status:403});
   await sql`UPDATE pcell_member_messages SET read_at=now() WHERE conversation_id=${conversationId} AND sender_user_id<>${user.id} AND read_at IS NULL`;
   const rows=await sql`SELECT id,sender_user_id,body,created_at,read_at FROM pcell_member_messages
    WHERE conversation_id=${conversationId} ORDER BY created_at ASC LIMIT 100`;
   return NextResponse.json({conversation:allowed[0],messages:rows},{headers:{"Cache-Control":"no-store"}});
  }
  const rows=await sql`SELECT c.id,c.status,c.initiator_user_id,c.created_at,c.updated_at,
    CASE WHEN c.participant_a=${user.id} THEN c.participant_b ELSE c.participant_a END AS peer_user_id,
    p.display_name AS peer_name,p.headline AS peer_headline,
    (SELECT body FROM pcell_member_messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message,
    (SELECT created_at FROM pcell_member_messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message_at,
    (SELECT count(*)::int FROM pcell_member_messages m WHERE m.conversation_id=c.id AND m.sender_user_id<>${user.id} AND m.read_at IS NULL) AS unread_count
    FROM pcell_member_conversations c
    LEFT JOIN pcell_scientist_profiles p ON p.auth_user_id=CASE WHEN c.participant_a=${user.id} THEN c.participant_b ELSE c.participant_a END
    WHERE c.participant_a=${user.id} OR c.participant_b=${user.id}
    ORDER BY c.updated_at DESC LIMIT 100`;
  return NextResponse.json({conversations:rows},{headers:{"Cache-Control":"no-store"}});
 }catch(error){console.error("[PCELL] Private messages load failed",error instanceof Error?error.name:"UnknownError");return NextResponse.json({error:"Messages are temporarily unavailable."},{status:503});}
}
export async function POST(req:NextRequest){
 const user=await currentMember();if(!user)return NextResponse.json({error:"Verified member sign-in required."},{status:401});
 if(!validOrigin(req))return NextResponse.json({error:"Invalid request origin."},{status:403});
 if(!process.env.DATABASE_URL)return NextResponse.json({error:"Messaging is not configured."},{status:503});
 let body: unknown;
 try { body = await readLimitedJsonBody(req, 8000); } catch (error) {
  if (error instanceof Error && "code" in error && error.code === "REQUEST_TOO_LARGE") return NextResponse.json({error:"Request too large."},{status:413});
  return NextResponse.json({error:"Invalid message."},{status:400});
 }
 try{
  if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid message."},{status:400});
  const v=body as Record<string,unknown>,action=v.action;
  const text=typeof v.body==="string"?v.body.trim():"";
  if(text.length<1||text.length>4000)return NextResponse.json({error:"Messages must be 1–4000 characters."},{status:400});
  const sql=neon(process.env.DATABASE_URL!);
  if(!await rateLimit(user.id))return NextResponse.json({error:"Hourly messaging limit reached. Please try again later."},{status:429});
  if(action==="request"){
   const profileId=safeId(v.profile_id);if(!profileId)return NextResponse.json({error:"A valid scientist profile is required."},{status:400});
   const target=await sql`SELECT auth_user_id,display_name FROM pcell_scientist_profiles
    WHERE id=${profileId} AND visibility='public' AND verification_status='verified' AND auth_user_id IS NOT NULL LIMIT 1`;
   if(!target.length)return NextResponse.json({error:"This verified profile is not yet available for private messaging."},{status:404});
   const peer=String(target[0].auth_user_id);if(peer===user.id)return NextResponse.json({error:"You cannot message your own profile."},{status:400});
   const [a,b]=(user.id < peer ? [user.id,peer] : [peer,user.id]);
   const existing=await sql`SELECT id,status,initiator_user_id,blocked_by_user_id FROM pcell_member_conversations WHERE participant_a=${a} AND participant_b=${b} LIMIT 1`;
   let conversation=existing[0];
   if(conversation){
    if(conversation.status==="blocked"||conversation.status==="closed")return NextResponse.json({error:"A conversation with this member cannot be started."},{status:409});
    if(conversation.status==="pending"&&conversation.initiator_user_id!==user.id)return NextResponse.json({error:"This member has already sent you a request. Open your inbox to respond."},{status:409});
    if(conversation.status==="accepted")return NextResponse.json({conversation_id:conversation.id,already_connected:true},{status:200});
    return NextResponse.json({conversation_id:conversation.id,already_requested:true},{status:200});
   }
   const created=await sql`INSERT INTO pcell_member_conversations(participant_a,participant_b,initiator_user_id,status)
    VALUES(${a},${b},${user.id},'pending') RETURNING id`;
   const id=Number(created[0].id);
   await sql`INSERT INTO pcell_member_messages(conversation_id,sender_user_id,body) VALUES(${id},${user.id},${text})`;
   await sql`UPDATE pcell_member_conversations SET updated_at=now() WHERE id=${id}`;
   return NextResponse.json({conversation_id:id,status:"pending"},{status:201,headers:{"Cache-Control":"no-store"}});
  }
  if(action==="message"){
   const id=safeId(v.conversation_id);if(!id)return NextResponse.json({error:"Invalid conversation."},{status:400});
   const rows=await sql`SELECT id,status,participant_a,participant_b,blocked_by_user_id FROM pcell_member_conversations
    WHERE id=${id} AND (${user.id} IN (participant_a,participant_b)) LIMIT 1`;
   if(!rows.length)return NextResponse.json({error:"Conversation not found."},{status:404});
   if(rows[0].status!=="accepted")return NextResponse.json({error:"The recipient must accept the request before messaging continues."},{status:403});
   await sql`INSERT INTO pcell_member_messages(conversation_id,sender_user_id,body) VALUES(${id},${user.id},${text})`;
   await sql`UPDATE pcell_member_conversations SET updated_at=now() WHERE id=${id}`;
   return NextResponse.json({sent:true},{status:201,headers:{"Cache-Control":"no-store"}});
  }
  return NextResponse.json({error:"Unknown messaging action."},{status:400});
 }catch(error){console.error("[PCELL] Private message send failed",error instanceof Error?error.name:"UnknownError");return NextResponse.json({error:"Message could not be sent."},{status:503});}
}
export async function PATCH(req:NextRequest){
 const user=await currentMember();if(!user)return NextResponse.json({error:"Verified member sign-in required."},{status:401});
 if(!validOrigin(req))return NextResponse.json({error:"Invalid request origin."},{status:403});
 let body: unknown;
 try { body = await readLimitedJsonBody(req, 4000); } catch (error) {
  if (error instanceof Error && "code" in error && error.code === "REQUEST_TOO_LARGE") return NextResponse.json({error:"Request too large."},{status:413});
  return NextResponse.json({error:"Invalid action."},{status:400});
 }
 try{
  if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid action."},{status:400});
  const v=body as Record<string,unknown>,id=safeId(v.conversation_id),action=v.action;
  if(!id||!["accept","close","block"].includes(String(action)))return NextResponse.json({error:"Invalid action."},{status:400});
  const sql=neon(process.env.DATABASE_URL!);
  const rows=await sql`SELECT id,status,initiator_user_id,participant_a,participant_b FROM pcell_member_conversations
   WHERE id=${id} AND (${user.id} IN (participant_a,participant_b)) LIMIT 1`;
  if(!rows.length)return NextResponse.json({error:"Conversation not found."},{status:404});
  const c=rows[0];
  if(action==="accept"){
   if(c.status!=="pending"||c.initiator_user_id===user.id)return NextResponse.json({error:"Only the recipient can accept a pending request."},{status:403});
   await sql`UPDATE pcell_member_conversations SET status='accepted',updated_at=now() WHERE id=${id}`;
  }else if(action==="close"){
   await sql`UPDATE pcell_member_conversations SET status='closed',updated_at=now() WHERE id=${id}`;
  }else{
   await sql`UPDATE pcell_member_conversations SET status='blocked',blocked_by_user_id=${user.id},updated_at=now() WHERE id=${id}`;
  }
  return NextResponse.json({updated:true,status:action==="accept"?"accepted":action==="close"?"closed":"blocked"},{headers:{"Cache-Control":"no-store"}});
 }catch(error){console.error("[PCELL] Conversation update failed",error instanceof Error?error.name:"UnknownError");return NextResponse.json({error:"Could not update conversation."},{status:503});}
}
