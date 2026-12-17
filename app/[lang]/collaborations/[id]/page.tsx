import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";
import "@/app/events.css";
export const dynamic="force-dynamic";
type Opportunity={id:number;title:string;summary:string;opportunity_type:string;research_areas:string[];skills:string[];institution:string|null;country:string|null;commitment:string|null;deadline:string|null;created_at:string;owner_name:string;owner_headline:string|null;owner_institution:string|null};
async function getOpportunity(id:number):Promise<Opportunity|null>{
 if(!process.env.DATABASE_URL)return null;
 try{const sql=neon(process.env.DATABASE_URL);const rows=await sql`SELECT o.id,o.title,o.summary,o.opportunity_type,o.research_areas,o.skills,o.institution,o.country,o.commitment,o.deadline,o.created_at,p.display_name AS owner_name,p.headline AS owner_headline,p.institution AS owner_institution FROM pcell_collaboration_opportunities o JOIN pcell_scientist_profiles p ON p.id=o.owner_profile_id WHERE o.id=${id} AND o.status='published' AND p.visibility='public' AND p.verification_status='verified' LIMIT 1`;return rows[0] as unknown as Opportunity||null;}catch(error){console.error("[PCELL] Public collaboration detail unavailable",error instanceof Error?error.name:"UnknownError");return null;}
}
export async function generateMetadata({params}:{params:Promise<{lang:string;id:string}>}):Promise<Metadata>{
 const {lang,id}=await params;if(!langs.includes(lang as Lang)||!/^\d+$/.test(id))return {robots:{index:false,follow:false}};
 const o=await getOpportunity(Number(id));if(!o)return {title:"PCELL research collaboration",robots:{index:false,follow:false}};
 const description=o.summary.slice(0,160);return {title:`${o.title} | PCELL Research Collaborations`,description,openGraph:{title:o.title,description,type:"article"},twitter:{card:"summary",title:o.title,description}};
}
export default async function CollaborationDetail({params}:{params:Promise<{lang:string;id:string}>}){
 const {lang,id}=await params;if(!langs.includes(lang as Lang)||!/^\d+$/.test(id))notFound();const fa=lang==="fa";const o=await getOpportunity(Number(id));if(!o)notFound();
 const date=o.deadline?new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"long"}).format(new Date(o.deadline)):null;
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}/collaborations`}>← {fa?"بازگشت به فرصت‌ها":"Back to opportunities"}</Link><p className="eyebrow">PCELL / RESEARCH COLLABORATION</p><h1>{o.title}</h1><p className="intel-sub">{o.opportunity_type.replaceAll("_"," ")} · {o.institution||o.owner_institution||""}{o.country?" · "+o.country:""}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/collaborations/${id}`}>{fa?"English":"فارسی"}</Link></header>
  <article className="intel-record"><div className="intel-record-meta"><span>{fa?"فرصت منتشرشده و تأییدشده":"Published opportunity"}</span>{date&&<time>{fa?"مهلت: ":"Deadline: "}{date}</time>}</div><p>{o.summary}</p><p><strong>{o.owner_name}</strong>{o.owner_headline?" · "+o.owner_headline:""}</p>{o.commitment&&<p>{fa?"تعهد زمانی: ":"Commitment: "}{o.commitment}</p>}{o.research_areas?.length>0&&<section><h2>{fa?"حوزه‌های پژوهش":"Research areas"}</h2><div className="pipeline-meta">{o.research_areas.map(x=><span key={x}>{x}</span>)}</div></section>}{o.skills?.length>0&&<section><h2>{fa?"مهارت‌های موردنیاز":"Skills sought"}</h2><div className="pipeline-meta">{o.skills.map(x=><span key={x}>{x}</span>)}</div></section>}<p className="intel-disclaimer">{fa?"برای ارسال درخواست همکاری، وارد حساب تأییدشده خود شوید و از صفحه فرصت‌ها اقدام کنید.":"To apply, sign in with your verified member account and use the opportunities board."}</p><Link href={`/${lang}/collaborations`}>{fa?"مشاهده فرصت‌ها و درخواست همکاری":"Browse opportunities and apply"} →</Link></article>
 </main>;
}
