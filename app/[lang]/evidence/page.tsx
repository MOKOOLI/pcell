import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import ScienceSectionVisuals from "@/components/ScienceSectionVisuals";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getEvidenceCompanies, companySlug } from "@/lib/intelligence";

export const revalidate=600;
export function generateStaticParams(){return langs.map(lang=>({lang}));}
const labels:Record<string,string>={clinical_trial:"Clinical trials",company:"Company signals",news:"News",journal:"Research",patent:"Patents"};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 return localizedPageMetadata({ lang, path: "/evidence", titleFa: "نقشه شواهد سلول‌درمانی و ژن‌درمانی | PCELL", titleEn: "Cell & Gene Therapy Evidence Map | PCELL", descriptionFa: "شواهد پژوهشی، پیش‌بالینی و بالینی سلول‌درمانی و ژن‌درمانی را با توجه به نوع منبع و زمینه مطالعه مرور کنید.", descriptionEn: "Navigate cell and gene therapy research, preclinical and clinical evidence by source type and study context." });
}

export default async function Evidence({params}:{params:Promise<{lang:string}>}){
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";const rows=await getEvidenceCompanies();
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / EVIDENCE GRAPH</p><h1>{fa?"نقشه شواهد و ارتباطات":"Evidence Graph"}</h1><p className="intel-sub">{fa?"نمای ارتباطی شرکت‌ها با انواع رکوردهای منبع؛ بر اساس فیلدهای واقعی داده‌ها":"Cross-source view of organizations connected to multiple evidence types, based only on source-provided company fields."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/evidence`}>{fa?"English":"فارسی"}</Link></header>
    <ScienceSectionVisuals lang={lang as "fa" | "en"} items={["evidence"]} />
  <section className="intel-stats"><div><span>{fa?"شرکت‌های چندمنبعی":"Multi-source organizations"}</span><strong>{rows.length}</strong></div><div><span>{fa?"انواع شواهد":"Evidence categories"}</span><strong>{new Set(rows.flatMap(r=>r.evidence_types)).size}</strong></div><div><span>{fa?"مبنای ارتباط":"Link basis"}</span><strong>{fa?"نام سازنده/حامی":"Company field"}</strong></div></section>
  <div className="intel-section-head"><div><p className="eyebrow">CROSS-SOURCE LINKS</p><h2>{fa?"ارتباطات قابل ردیابی":"Traceable source connections"}</h2></div><span>{rows.length} {fa?"سازمان":"organizations"}</span></div>
  {rows.length===0?<div className="intel-empty">{fa?"هنوز داده کافی برای ارتباط چندمنبعی وجود ندارد.":"Not enough cross-source company records have been indexed yet."}</div>:rows.map(r=><article className="intel-record" key={r.company}><div className="intel-record-meta"><span>{r.record_count} {fa?"رکورد":"records"}</span></div><h3><Link href={`/${lang}/companies/${companySlug(r.company)}`}>{r.company}</Link></h3><div className="phase-strip">{r.evidence_types.map(t=><div key={t}><b>●</b><span>{labels[t]||t}</span></div>)}</div><p className="intel-disclaimer">{fa?"این ارتباط بر اساس نام شرکت ثبت‌شده در رکوردهای منبع ساخته شده و رابطه محصولی یا علّی را اثبات نمی‌کند.":"Links are based on the company field in source records and do not establish product-level or causal relationships."}</p></article>)}
 </main>;
}
