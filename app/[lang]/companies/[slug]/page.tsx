import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getCompanyProfiles, getCompanySignals } from "@/lib/intelligence";

export const revalidate = 600;
export default async function CompanyDetail({params}:{params:Promise<{lang:string;slug:string}>}) {
 const {lang,slug}=await params;
 if(!langs.includes(lang as Lang)) notFound();
 const fa=lang==="fa";
 const companies=await getCompanyProfiles();
 const company=companies.find(c=>c.company.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")===slug);
 if(!company) notFound();
 const signals=await getCompanySignals(company.company);
 const fmt=new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium"});
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}/companies`}>← {fa?"همه شرکت‌ها":"All companies"}</Link><p className="eyebrow">COMPANY INTELLIGENCE</p><h1>{company.company}</h1><p className="intel-sub">{fa?"نمای یکپارچه سیگنال‌های موجود در منابع عمومی":"Unified view of indexed public-source signals."}</p></div></header>
  <section className="intel-stats"><div><span>{fa?"کل رکوردها":"Total records"}</span><strong>{company.total_signals}</strong></div><div><span>{fa?"کارآزمایی‌ها":"Clinical trials"}</span><strong>{company.trials}</strong></div><div><span>{fa?"سیگنال‌های نظارتی":"Regulatory signals"}</span><strong>{company.regulatory}</strong></div></section>
  <div className="intel-section-head"><div><p className="eyebrow">EVIDENCE FEED</p><h2>{fa?"سوابق و سیگنال‌ها":"Company-linked records"}</h2></div><span>{signals.length} {fa?"رکورد":"records"}</span></div>
  {signals.length===0?<div className="intel-empty">{fa?"رکوردی موجود نیست.":"No indexed records."}</div>:signals.map(s=><article className="intel-record" key={s.id}><div className="intel-record-meta"><span>{s.trial_phase||"SOURCE SIGNAL"}</span>{s.published_at&&<time>{fmt.format(new Date(s.published_at))}</time>}</div><h3><a href={s.original_url} target="_blank" rel="noopener noreferrer">{s.title_en}</a></h3>{s.summary_en&&<p>{s.summary_en.slice(0,420)}{s.summary_en.length>420?"…":""}</p>}</article>)}
  <p className="intel-disclaimer">{fa?"این صفحه فقط ارتباطی را نمایش می‌دهد که در داده منبع ثبت شده است؛ ارتباط محصول و کارآزمایی بدون شواهد مستقل قطعی تلقی نمی‌شود.":"Relationships shown here are based on source-provided company fields. Product-to-trial links are not asserted without independent evidence."}</p>
 </main>;
}
