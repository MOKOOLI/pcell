import {NextRequest,NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {getMemberSession} from "@/lib/auth/server";
export const dynamic="force-dynamic";
export async function POST(req:NextRequest){
 const session=await getMemberSession();const user=session?.user as ({id?:string;email?:string;emailVerified?:boolean}|undefined);
 if(!user?.id||!user.email||user.emailVerified!==true)return NextResponse.json({error:"A verified member account is required."},{status:401});
 if(!req.headers.get("origin")||req.headers.get("origin")!==req.nextUrl.origin)return NextResponse.json({error:"Invalid request origin."},{status:403});
 try{
  const body:unknown=await req.json();if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid request."},{status:400});
  const profileId=Number((body as Record<string,unknown>).profile_id);
  if(!Number.isSafeInteger(profileId)||profileId<1)return NextResponse.json({error:"Invalid profile."},{status:400});
  const sql=neon(process.env.DATABASE_URL!);
  const rows=await sql`UPDATE pcell_scientist_profiles SET auth_user_id=${user.id},updated_at=now()
    WHERE id=${profileId} AND lower(contact_email)=lower(${user.email}) AND verification_status IN ('pending','verified')
      AND (auth_user_id IS NULL OR auth_user_id=${user.id})
    RETURNING id`;
  if(!rows.length)return NextResponse.json({error:"No matching profile can be linked. The account email must match the submitted profile email."},{status:404});
  return NextResponse.json({linked:true},{headers:{"Cache-Control":"no-store"}});
 }catch(error){console.error("[PCELL] Profile account link failed",error instanceof Error?error.name:"UnknownError");return NextResponse.json({error:"Could not link profile."},{status:503});}
}
