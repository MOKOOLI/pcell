import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs,Lang } from "@/lib/i18n";
import ScientistProfileForm from "@/components/ScientistProfileForm";
import ScientistDiscoverySearch from "@/components/ScientistDiscoverySearch";
import { isCgtRelevantProfile } from "@/lib/cgt-relevance.mjs";
import "@/app/events.css";

export const dynamic="force-dynamic";
export function generateStaticParams(){return langs.map(lang=>({lang}));}

type Profile={id:number;display_name:string;headline:string|null;institution:string|null;country:string|null;bio:string;expertise:string[];orcid:string|null;website_url:string|null;scholar_url:string|null;linkedin_url:string|null;public_slug:string|null};

async function getProfiles():Promise<Profile[]>{
 if(!process.env.DATABASE_URL)return [];
 try{const sql=neon(process.env.DATABASE_URL);const rows=await sql`SELECT id,display_name,headline,institution,country,bio,expertise,orcid,website_url,scholar_url,linkedin_url,public_slug FROM pcell_scientist_profiles WHERE visibility='public' AND verification_status='verified' ORDER BY display_name LIMIT 200`;return (rows as unknown as Profile[]).filter(isCgtRelevantProfile);}
 catch(error){console.error("[PCELL] Scientist directory unavailable",error instanceof Error?error.name:"UnknownError");return [];}
}

export async function generateMetadata({params}:{params:Promise<{lang:string}>}) {
 const {lang}=await params;
 if(!langs.includes(lang as Lang)) return {};
 const fa=lang==="fa";
 const profiles=await getProfiles();
 const title=fa?"شبکه پژوهشگران سلول‌درمانی و ژن‌درمانی | PCELL":"Cell & Gene Therapy Scientist Network | PCELL";
 const description=fa
  ?"فهرست پژوهشگران و متخصصان حوزه سلول‌درمانی و ژن‌درمانی با نمایش پروفایل‌های عمومی تأییدشده."
  :"Discover verified public profiles of researchers and specialists working across cell and gene therapy.";
 return {
  title, description,
  alternates:{canonical:`/${lang}/scientists`,languages:{fa:"/fa/scientists",en:"/en/scientists"}},
  robots:{index:true,follow:true},
  openGraph:{type:"website",siteName:"PCELL",title,description,url:`https://gcelltherapy.ir/${lang}/scientists`,locale:fa?"fa_IR":"en_US"},
 };
}

export default async function Scientists({params}:{params:Promise<{lang:string}>}){
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";const profiles=await getProfiles();
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / SCIENTIFIC NETWORK</p><h1>{fa?"شبکه پژوهشگران":"Scientist Network"}</h1><p className="intel-sub">{fa?"دایرکتوری پژوهشگران، متخصصان و سخنرانان حوزه سلول‌درمانی و ژن‌درمانی؛ با نمایش پروفایل‌های تأییدشده.":"A directory of researchers, specialists and speakers in cell and gene therapy, showing verified public profiles."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/scientists`}>{fa?"English":"فارسی"}</Link></header>
  <section className="intel-stats"><div><span>{fa?"پروفایل‌های تأییدشده":"Verified public profiles"}</span><strong>{profiles.length}</strong></div><div><span>{fa?"حوزه تخصصی":"Focus"}</span><strong>{fa?"سلولی و ژنی":"Cell & gene"}</strong></div><div><span>{fa?"بررسی علمی":"Editorial review"}</span><strong>{fa?"الزامی":"Required"}</strong></div></section>
  <ScientistDiscoverySearch fa={fa}/>
  <div className="intel-section-head"><div><p className="eyebrow">VERIFIED PROFILES</p><h2>{fa?"پژوهشگران تأییدشده":"Verified researchers"}</h2></div></div>
  {profiles.length?<div className="trial-intel-grid">{profiles.map(p=><article className="intel-record" key={p.id}><div className="intel-record-meta"><span>{fa?"پروفایل تأییدشده":"Verified profile"}</span>{p.country&&<span>{p.country}</span>}</div><h3>{p.public_slug?<Link href={`/${lang}/scientists/${encodeURIComponent(p.public_slug)}`}>{p.display_name}</Link>:p.display_name}</h3>{p.headline&&<p><strong>{p.headline}</strong></p>}{p.institution&&<p className="feed-source">{p.institution}</p>}<p>{p.bio.slice(0,600)}</p>{p.expertise?.length>0&&<div className="pipeline-meta">{p.expertise.map(x=><span key={x}>{x}</span>)}</div>}<p className="event-profile-links">{p.orcid&&<span>ORCID: {p.orcid}</span>}{p.website_url&&<a href={p.website_url} target="_blank" rel="noopener noreferrer">Website ↗</a>}{p.scholar_url&&<a href={p.scholar_url} target="_blank" rel="noopener noreferrer">Scholar ↗</a>}{p.linkedin_url&&<a href={p.linkedin_url} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>}</p></article>)}</div>:<div className="intel-empty">{fa?"هنوز پروفایل عمومی تأییدشده‌ای منتشر نشده است. درخواست‌های جدید پس از بررسی در اینجا نمایش داده می‌شوند.":"No verified public profiles have been published yet. Approved profiles will appear here."}</div>}
  <section className="intel-record" style={{ marginTop: 24, marginBottom: 24 }}><p className="eyebrow">PCELL / COLLABORATION</p><h2>{fa ? "از آشنایی علمی تا همکاری پژوهشی" : "From scientific discovery to collaboration"}</h2><p className="intel-sub">{fa ? "برای پیشنهاد پروژه مشترک، یافتن همکار یا معرفی سخنران به مرکز همکاری‌های علمی بروید." : "Propose a joint project, find collaborators or suggest a speaker through the scientific collaboration hub."}</p><p><Link href={`/${lang}/collaborate`}>{fa ? "ورود به مرکز همکاری‌های علمی" : "Open scientific collaboration hub"} →</Link></p></section><ScientistProfileForm fa={fa}/>
  <p className="intel-disclaimer">{fa?"ارسال درخواست به‌معنای انتشار عمومی نیست. اطلاعات تماس خصوصی باقی می‌ماند و نمایش عمومی فقط پس از بررسی و تأیید انجام می‌شود.":"Submitting a profile does not make it public. Contact details remain private; public display requires editorial verification and approval."}</p>
 </main>;
}
