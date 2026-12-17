import type { MetadataRoute } from "next";
import { neon } from "@neondatabase/serverless";
const base=(process.env.NEXT_PUBLIC_SITE_URL||"https://pcell-app.vercel.app").replace(/\/$/,"");
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const routes=["","/intelligence","/pipeline","/companies","/products","/evidence","/literature","/alerts","/sources","/sponsorship","/events","/scientists","/collaborations"];
 const entries:MetadataRoute.Sitemap=["fa","en"].flatMap(lang=>routes.map(route=>({url:`${base}/${lang}${route}`,changeFrequency:route===""?"daily" as const:"weekly" as const,priority:route===""?1:0.75})));
 if(!process.env.DATABASE_URL)return entries;
 const sql=neon(process.env.DATABASE_URL);
 const langs=["fa","en"];
 try{
  const profiles=await sql`SELECT id,public_slug,updated_at FROM pcell_scientist_profiles WHERE visibility='public' AND verification_status='verified' ORDER BY updated_at DESC LIMIT 5000`;
  entries.push(...langs.flatMap(lang=>profiles.map(p=>({url:`${base}/${lang}/scientists/${p.public_slug||p.id}`,lastModified:p.updated_at?new Date(p.updated_at as string):undefined,changeFrequency:"monthly" as const,priority:0.55}))));
 }catch(error){console.error("[PCELL] Scientist sitemap entries unavailable",error instanceof Error?error.name:"UnknownError");}
 try{
  const events=await sql`SELECT id,updated_at FROM pcell_events WHERE status='published' ORDER BY updated_at DESC LIMIT 5000`;
  entries.push(...langs.flatMap(lang=>events.map(e=>({url:`${base}/${lang}/events/${e.id}`,lastModified:e.updated_at?new Date(e.updated_at as string):undefined,changeFrequency:"weekly" as const,priority:0.65}))));
 }catch(error){console.error("[PCELL] Event sitemap entries unavailable",error instanceof Error?error.name:"UnknownError");}
 try{
  const opportunities=await sql`SELECT o.id,o.updated_at FROM pcell_collaboration_opportunities o JOIN pcell_scientist_profiles p ON p.id=o.owner_profile_id WHERE o.status='published' AND p.visibility='public' AND p.verification_status='verified' ORDER BY o.updated_at DESC LIMIT 5000`;
  entries.push(...langs.flatMap(lang=>opportunities.map(o=>({url:`${base}/${lang}/collaborations/${o.id}`,lastModified:o.updated_at?new Date(o.updated_at as string):undefined,changeFrequency:"weekly" as const,priority:0.6}))));
 }catch(error){console.error("[PCELL] Collaboration sitemap entries unavailable",error instanceof Error?error.name:"UnknownError");}
 return entries;
}
