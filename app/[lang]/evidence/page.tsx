import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getEvidenceCompanies, companySlug } from "@/lib/intelligence";

export const revalidate=600;
export function generateStaticParams(){return langs.map(lang=>({lang}));}
const labels:Record<string,string>={clinical_trial:"Clinical trials",company:"Company signals",news:"News",journal:"Research",patent:"Patents"};
export async function generateMetadata({params}:{params:Promise<{lang:string}>}) {
 const {lang}=await params;
 if(!langs.includes(lang as Lang)) return {};
 const fa=lang==="fa";
 const title=fa?"نقشه شواهد سلول‌درمانی و ژن‌درمانی | PCELL":"Cell & Gene Therapy Evidence Map | PCELL";
 const description=fa?"شواهد مرتبط با شرکت‌ها و مطالعات بالینی را با نمایش منبع و میزان اطمینان پیوند رکوردها بررسی کنید.":"Explore source-linked company and clinical evidence, with record provenance and transparent relationship confidence.";
 const canonical=`/${lang}/evidence`;
 return {
  title,description,
  alternates:{canonical,languages:{fa:"/fa/evidence",en:"/en/evidence"}},
  openGraph:{type:"website",siteName:"PCELL",title,description,url:`https://gcelltherapy.ir${canonical}`,locale:fa?"fa_IR":"en_US"},
 };
}

export default async function Evidence({params}:{params:Promise<{lang:string}>}){
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";const rows=await getEvidenceCompanies();
 const structuredData={
  "@context":"https://schema.org",
  "@type":"CollectionPage",
  name:fa?"نقشه شواهد و ارتباطات":"Evidence Graph",
  description:fa?"نمای ارتباط شرکت‌ها با انواع رکوردهای منبع؛ بر اساس داده‌های ثبت‌شده.":"A source-linked collection of organizations and evidence categories.",
  inLanguage:lang,
  url:`https://gcelltherapy.ir/${lang}/evidence`,
  isPartOf:{"@type":"WebSite","name":"PCELL","url":"https://gcelltherapy.ir"}
 };
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structuredData).replace(/</g,"\\u003c")}}/>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / EVIDENCE GRAPH</p><h1>{fa?"نقشه شواهد و ارتباطات":"Evidence Graph"}</h1><p className="intel-sub">{fa?"نمای ارتباطی شرکت‌ها با انواع رکوردهای منبع؛ بر اساس فیلدهای واقعی داده‌ها":"Cross-source view of organizations connected to multiple evidence types, based only on source-provided company fields."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/evidence`}>{fa?"English":"فارسی"}</Link></header>
  <section className="intel-stats"><div><span>{fa?"شرکت‌های چندمنبعی":"Multi-source organizations"}</span><strong>{rows.length}</strong></div><div><span>{fa?"انواع شواهد":"Evidence categories"}</span><strong>{new Set(rows.flatMap(r=>r.evidence_types)).size}</strong></div><div><span>{fa?"مبنای ارتباط":"Link basis"}</span><strong>{fa?"نام سازنده/حامی":"Company field"}</strong></div></section>
  <div className="intel-section-head"><div><p className="eyebrow">CROSS-SOURCE LINKS</p><h2>{fa?"ارتباطات قابل ردیابی":"Traceable source connections"}</h2></div><span>{rows.length} {fa?"سازمان":"organizations"}</span></div>
  {rows.length===0?<div className="intel-empty">{fa?"هنوز داده کافی برای ارتباط چندمنبعی وجود ندارد.":"Not enough cross-source company records have been indexed yet."}</div>:rows.map(r=><article className="intel-record" key={r.company}><div className="intel-record-meta"><span>{r.record_count} {fa?"رکورد":"records"}</span></div><h3><Link href={`/${lang}/companies/${companySlug(r.company)}`}>{r.company}</Link></h3><div className="phase-strip">{r.evidence_types.map(t=><div key={t}><b>●</b><span>{labels[t]||t}</span></div>)}</div><p className="intel-disclaimer">{fa?"این ارتباط بر اساس نام شرکت ثبت‌شده در رکوردهای منبع ساخته شده و رابطه محصولی یا علّی را اثبات نمی‌کند.":"Links are based on the company field in source records and do not establish product-level or causal relationships."}</p></article>)}
 </main>;
}
