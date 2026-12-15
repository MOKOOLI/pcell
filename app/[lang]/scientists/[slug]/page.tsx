import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs,Lang } from "@/lib/i18n";
import ScientistMessageButton from "@/components/ScientistMessageButton";
import "@/app/events.css";
export const dynamic="force-dynamic";
type Profile={id:number;display_name:string;headline:string|null;institution:string|null;country:string|null;bio:string;expertise:string[];orcid:string|null;researcher_id:string|null;lab_skills:string[];career_history:string[];publication_links:string[];collaboration_interests:string[];website_url:string|null;scholar_url:string|null;linkedin_url:string|null;public_slug:string|null;can_message:boolean};
async function getProfile(slug:string):Promise<Profile|null>{
 if(!process.env.DATABASE_URL)return null;
 try{const sql=neon(process.env.DATABASE_URL);const rows=await sql`SELECT id,display_name,headline,institution,country,bio,expertise,orcid,researcher_id,lab_skills,career_history,publication_links,collaboration_interests,website_url,scholar_url,linkedin_url,public_slug,(auth_user_id IS NOT NULL) AS can_message
 FROM pcell_scientist_profiles WHERE visibility='public' AND verification_status='verified'
 AND (public_slug=${slug} OR (public_slug IS NULL AND id::text=${slug})) LIMIT 1`;return rows[0] as unknown as Profile||null;}catch(error){console.error("[PCELL] Public scientist profile unavailable",error instanceof Error?error.name:"UnknownError");return null;}
}
export async function generateMetadata({params}:{params:Promise<{lang:string;slug:string}>}):Promise<Metadata>{
 const {lang,slug}=await params;if(!langs.includes(lang as Lang))return {robots:{index:false,follow:false}};
 const p=await getProfile(slug);if(!p)return {title:"Scientist profile | PCELL",robots:{index:false,follow:false}};
 const description=(p.bio||"Verified cell and gene therapy scientist profile on PCELL.").slice(0,160);
 return {title:`${p.display_name} | PCELL Scientist Network`,description,openGraph:{title:`${p.display_name} | PCELL`,description,type:"profile"},twitter:{card:"summary",title:`${p.display_name} | PCELL`,description}};
}
export default async function PublicScientistProfile({params}:{params:Promise<{lang:string;slug:string}>}){
 const {lang,slug}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";const p=await getProfile(slug);if(!p)notFound();
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}/scientists`}>← {fa?"شبکه پژوهشگران":"Scientist network"}</Link><p className="eyebrow">PCELL / VERIFIED SCIENTIST PROFILE</p><h1>{p.display_name}</h1><p className="intel-sub">{p.headline|| (fa?"پژوهشگر تأییدشده حوزه سلول‌درمانی و ژن‌درمانی":"Verified cell and gene therapy researcher")}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/scientists/${slug}`}>{fa?"English":"فارسی"}</Link></header>
  <article className="intel-record scientist-public-profile">
   <div className="intel-record-meta"><span>{fa?"پروفایل تأییدشده":"Verified public profile"}</span>{p.country&&<span>{p.country}</span>}</div>
   {p.institution&&<p><strong>{p.institution}</strong></p>}<p className="scientist-public-bio">{p.bio}</p>
   {p.expertise?.length>0&&<section className="scientist-profile-detail"><h2>{fa?"حوزه‌های تخصصی":"Areas of expertise"}</h2><div className="pipeline-meta">{p.expertise.map(x=><span key={x}>{x}</span>)}</div></section>}
   {p.lab_skills?.length>0&&<section className="scientist-profile-detail"><h2>{fa?"مهارت‌های آزمایشگاهی":"Laboratory and technical skills"}</h2><ul>{p.lab_skills.map((x,i)=><li key={i}>{x}</li>)}</ul></section>}
   {p.career_history?.length>0&&<section className="scientist-profile-detail"><h2>{fa?"سوابق حرفه‌ای و علمی":"Career and academic history"}</h2><ul>{p.career_history.map((x,i)=><li key={i}>{x}</li>)}</ul></section>}
   {p.publication_links?.length>0&&<section className="scientist-profile-detail"><h2>{fa?"مقالات و انتشارات":"Publications"}</h2><ul>{p.publication_links.map((x,i)=><li key={x}><a href={x} target="_blank" rel="noopener noreferrer">{fa?"مشاهده مقاله":"View publication"} {i+1} ↗</a></li>)}</ul></section>}
   {p.collaboration_interests?.length>0&&<section className="scientist-profile-detail"><h2>{fa?"علایق همکاری پژوهشی":"Research collaboration interests"}</h2><div className="pipeline-meta">{p.collaboration_interests.map(x=><span key={x}>{x}</span>)}</div></section>}
   <p className="event-profile-links">{p.orcid&&<span>ORCID: {p.orcid}</span>}{p.researcher_id&&<span>Researcher ID: {p.researcher_id}</span>}{p.website_url&&<a href={p.website_url} target="_blank" rel="noopener noreferrer">Website ↗</a>}{p.scholar_url&&<a href={p.scholar_url} target="_blank" rel="noopener noreferrer">Google Scholar ↗</a>}{p.linkedin_url&&<a href={p.linkedin_url} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>}</p>
   {p.can_message&&<ScientistMessageButton profileId={p.id} fa={fa}/>}
  </article>
 </main>;
}
