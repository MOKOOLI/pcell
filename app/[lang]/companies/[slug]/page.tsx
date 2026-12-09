import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getCompanyProfiles, getCompanySignals } from "@/lib/intelligence";

export const revalidate = 600;

const sourceLabel = (value: string | null | undefined, fa: boolean) => {
 const labels: Record<string, [string, string]> = {
  clinical_trial: ["کارآزمایی بالینی", "Clinical trial"],
  regulatory: ["اطلاعات نظارتی", "Regulatory"],
  company: ["اطلاعات شرکت", "Company update"],
  news: ["خبر صنعتی", "Industry news"],
  literature: ["مقاله علمی", "Scientific literature"],
 };
 if (!value) return fa ? "نوع منبع ثبت نشده" : "Source type not recorded";
 return labels[value]?.[fa ? 0 : 1] ?? value.replaceAll("_", " ");
};

export default async function CompanyDetail({params}:{params:Promise<{lang:string;slug:string}>}) {
 const {lang,slug}=await params;
 if(!langs.includes(lang as Lang)) notFound();
 const fa=lang==="fa";
 const companies=await getCompanyProfiles();
 const company=companies.find(c=>c.company.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")===slug);
 if(!company) notFound();
 const signals=await getCompanySignals(company.company, company.entity_key);
 const fmt=new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium"});
 const sourceTypes=[...new Set(signals.map(s=>s.source_type).filter((v):v is string=>Boolean(v)))];
 const verifiedSourceCount=signals.filter(s=>Boolean(s.source_name)).length;
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}/companies`}>← {fa?"همه شرکت‌ها":"All companies"}</Link><p className="eyebrow">COMPANY INTELLIGENCE</p><h1>{company.company}</h1><p className="intel-sub">{fa?"نمای یکپارچه سیگنال‌های موجود در منابع عمومی، همراه با منشأ و نوع هر رکورد":"Unified public-source intelligence with visible provenance and record classification."}</p></div></header>
  <section className="intel-stats"><div><span>{fa?"کل رکوردها":"Total records"}</span><strong>{company.total_signals}</strong></div><div><span>{fa?"کارآزمایی‌ها":"Clinical trials"}</span><strong>{company.trials}</strong></div><div><span>{fa?"سیگنال‌های نظارتی":"Regulatory signals"}</span><strong>{company.regulatory}</strong></div><div><span>{fa?"رکوردهای پتنت":"Patent records"}</span><strong>{company.patents}</strong></div></section>

  <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,margin:"18px 0 28px"}}>
   <div style={{border:"1px solid rgba(120,170,190,.18)",borderRadius:12,padding:14,background:"rgba(12,31,43,.62)"}}>
    <small style={{display:"block",color:"#91a8b5",fontSize:".7rem"}}>{fa?"انواع منبع در این نمایه":"Distinct source categories"}</small>
    <strong style={{display:"block",fontSize:"1.25rem",color:"#dff7f2",marginTop:5}}>{sourceTypes.length}</strong>
    <span style={{color:"#829ba8",fontSize:".68rem"}}>{sourceTypes.map(v=>sourceLabel(v,fa)).join(" · ")|| (fa?"هنوز طبقه‌بندی نشده":"Not yet classified")}</span>
   </div>
   <div style={{border:"1px solid rgba(120,170,190,.18)",borderRadius:12,padding:14,background:"rgba(12,31,43,.62)"}}>
    <small style={{display:"block",color:"#91a8b5",fontSize:".7rem"}}>{fa?"دارای نام منبع مشخص":"Records with named source"}</small>
    <strong style={{display:"block",fontSize:"1.25rem",color:"#dff7f2",marginTop:5}}>{verifiedSourceCount} / {signals.length}</strong>
    <span style={{color:"#829ba8",fontSize:".68rem"}}>{fa?"منشأ صریح در داده گردآوری‌شده":"Explicit source attribution in indexed data"}</span>
   </div>
  </section>

  <div className="intel-section-head"><div><p className="eyebrow">EVIDENCE FEED</p><h2>{fa?"سوابق و سیگنال‌ها":"Company-linked records"}</h2></div><span>{signals.length} {fa?"رکورد":"records"}</span></div>
  {signals.length===0?<div className="intel-empty">{fa?"رکوردی موجود نیست.":"No indexed records."}</div>:signals.map(s=><article className="intel-record" key={s.id}>
   <div className="intel-record-meta">
    <span>{sourceLabel(s.source_type,fa)}{s.trial_phase? ` · ${s.trial_phase}`:""}</span>
    {s.published_at&&<time>{fmt.format(new Date(s.published_at))}</time>}
   </div>
   <h3><a href={s.original_url} target="_blank" rel="noopener noreferrer">{s.title_en}</a></h3>
   {s.summary_en&&<p>{s.summary_en.slice(0,420)}{s.summary_en.length>420?"…":""}</p>}
   <div style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:7,marginTop:11}}>
    {s.source_name&&<span style={{fontSize:".68rem",color:"#9edbd0",border:"1px solid rgba(88,224,194,.24)",background:"rgba(88,224,194,.06)",padding:"4px 8px",borderRadius:20}}>{fa?"منبع":"Source"}: {s.source_name}</span>}
    {s.evidence_field&&<span style={{fontSize:".65rem",color:"#c3d7df",border:"1px solid rgba(153,183,197,.2)",padding:"4px 7px",borderRadius:20}}>{fa?"فیلد شواهد":"Evidence field"}: {s.evidence_field}</span>}
    {s.link_confidence&&<span style={{fontSize:".65rem",color:"#c3d7df",border:"1px solid rgba(153,183,197,.2)",padding:"4px 7px",borderRadius:20}}>{fa?"روش پیوند":"Link basis"}: {s.link_confidence}</span>}
    {(s.tags??[]).slice(0,5).map(tag=><span key={tag} style={{fontSize:".64rem",color:"#aabac7",border:"1px solid rgba(153,183,197,.16)",padding:"4px 7px",borderRadius:20}}>{tag}</span>)}
    {!s.source_name&&<span style={{fontSize:".65rem",color:"#8399a5"}}>{fa?"نام ناشر/منبع در رکورد موجود نیست":"Publisher/source name not supplied in record"}</span>}
   </div>
  </article>)}
  <p className="intel-disclaimer">{fa?"منشأ و نوع منبع برای ارزیابی قابلیت ردیابی نمایش داده می‌شود؛ وجود نام شرکت در رکورد، به‌تنهایی اثبات‌کننده مالکیت محصول، رابطه علّی، کیفیت شواهد یا موفقیت بالینی نیست. برای تصمیم‌گیری، منبع اصلی هر رکورد را بازبینی کنید.":"Source provenance is shown to support traceability. A company name in a record does not by itself prove product ownership, a causal relationship, evidence quality or clinical success. Review the original source before making decisions."}</p>
 </main>;
}
