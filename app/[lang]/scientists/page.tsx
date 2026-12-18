import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs,Lang } from "@/lib/i18n";
import ScientistProfileForm from "@/components/ScientistProfileForm";
import ScientistDirectory from "@/components/ScientistDirectory";
import ScientistDiscoverySearch from "@/components/ScientistDiscoverySearch";
import "@/app/events.css";

export const dynamic="force-dynamic";
export function generateStaticParams(){return langs.map(lang=>({lang}));}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  return localizedPageMetadata({
    lang,
    path: "/scientists",
    titleFa: "شبکه پژوهشگران و متخصصان سلول‌درمانی و ژن‌درمانی | PCELL",
    titleEn: "Cell & Gene Therapy Scientist Directory | PCELL",
    descriptionFa: "دایرکتوری پژوهشگران و متخصصان تأییدشده، حوزه‌های تخصصی، شناسه ORCID و علایق همکاری علمی در درمان‌های سلولی و ژنی.",
    descriptionEn: "Explore verified cell and gene therapy researchers, expertise, ORCID identifiers and scientific collaboration interests.",
  });
}

type Profile={id:number;can_message:boolean;display_name:string;headline:string|null;institution:string|null;country:string|null;bio:string;expertise:string[];orcid:string|null;researcher_id:string|null;lab_skills:string[];career_history:string[];publication_links:string[];collaboration_interests:string[];website_url:string|null;scholar_url:string|null;linkedin_url:string|null;public_slug:string|null};

async function getProfiles():Promise<Profile[]>{
 if(!process.env.DATABASE_URL)return [];
 try{const sql=neon(process.env.DATABASE_URL);const rows=await sql`SELECT id,display_name,headline,institution,country,bio,expertise,orcid,researcher_id,lab_skills,career_history,publication_links,collaboration_interests,website_url,scholar_url,linkedin_url,public_slug,(auth_user_id IS NOT NULL) AS can_message FROM pcell_scientist_profiles WHERE visibility='public' AND verification_status='verified' ORDER BY display_name LIMIT 200`;return rows as unknown as Profile[];}
 catch(error){console.error("[PCELL] Scientist directory unavailable",error instanceof Error?error.name:"UnknownError");return [];}
}

export default async function Scientists({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<{name?:string;institution?:string;orcid?:string;researcherId?:string}>}){
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";const sp=await searchParams;const profiles=await getProfiles();
 const initialProfile={
  name:(sp.name||"").trim().slice(0,160),
  institution:(sp.institution||"").trim().slice(0,200),
  orcid:(sp.orcid||"").trim().slice(0,30),
  researcherId:(sp.researcherId||"").trim().slice(0,120),
 };
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / SCIENTIFIC NETWORK</p><h1>{fa?"شبکه پژوهشگران":"Scientist Network"}</h1><p className="intel-sub">{fa?"دایرکتوری پژوهشگران، متخصصان و سخنرانان حوزه سلول‌درمانی و ژن‌درمانی؛ با نمایش پروفایل‌های تأییدشده.":"A directory of researchers, specialists and speakers in cell and gene therapy, showing verified public profiles."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/scientists`}>{fa?"English":"فارسی"}</Link></header>
  <section className="intel-stats"><div><span>{fa?"پروفایل‌های تأییدشده":"Verified public profiles"}</span><strong>{profiles.length}</strong></div><div><span>{fa?"حوزه تخصصی":"Focus"}</span><strong>{fa?"سلولی و ژنی":"Cell & gene"}</strong></div><div><span>{fa?"بررسی علمی":"Editorial review"}</span><strong>{fa?"الزامی":"Required"}</strong></div></section>
  <ScientistDiscoverySearch fa={fa}/>
  <div className="intel-section-head"><div><p className="eyebrow">VERIFIED PROFILES</p><h2>{fa?"پژوهشگران تأییدشده":"Verified researchers"}</h2></div></div>
  <ScientistDirectory profiles={profiles} fa={fa}/>
  <ScientistProfileForm fa={fa} initialProfile={initialProfile}/>
  <p className="intel-disclaimer">{fa?"ارسال درخواست به‌معنای انتشار عمومی نیست. اطلاعات تماس خصوصی باقی می‌ماند و نمایش عمومی فقط پس از بررسی و تأیید انجام می‌شود.":"Submitting a profile does not make it public. Contact details remain private; public display requires editorial verification and approval."}</p>
 </main>;
}
