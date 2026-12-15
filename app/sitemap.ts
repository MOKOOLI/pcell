import type { MetadataRoute } from "next";
import { neon } from "@neondatabase/serverless";
const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://pcell-app.vercel.app").replace(/\/$/, "");
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
 const routes=["","/intelligence","/pipeline","/companies","/products","/evidence","/alerts","/sources","/sponsorship","/events","/scientists","/collaborations"];
 const staticEntries:MetadataRoute.Sitemap=["fa","en"].flatMap(lang=>routes.map(route=>({url:`${base}/${lang}${route}`,changeFrequency:route===""?"daily" as const:"weekly" as const,priority:route===""?1:0.75})));
 if(!process.env.DATABASE_URL)return staticEntries;
 try{
  const sql=neon(process.env.DATABASE_URL);
  const profiles=await sql`SELECT id,public_slug,updated_at FROM pcell_scientist_profiles WHERE visibility='public' AND verification_status='verified' ORDER BY updated_at DESC LIMIT 5000`;
  const profileEntries:MetadataRoute.Sitemap=["fa","en"].flatMap(lang=>profiles.map(p=>({url:`${base}/${lang}/scientists/${p.public_slug||p.id}`,lastModified:p.updated_at?new Date(p.updated_at as string):undefined,changeFrequency:"monthly" as const,priority:0.55})));
  return [...staticEntries,...profileEntries];
 }catch(error){console.error("[PCELL] Dynamic sitemap profiles unavailable",error instanceof Error?error.name:"UnknownError");return staticEntries;}
}
