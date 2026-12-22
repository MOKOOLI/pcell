import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getCompanyProfilesWithStatus, getCompanySignalsWithStatus, getCompanyTrialStudiesWithStatus, getCompanyTrialChanges } from "@/lib/intelligence";
import CompanyEvidenceFeed from "@/components/CompanyEvidenceFeed";
import CompanyDossier from "@/components/CompanyDossier";
import CompanyPipelineSnapshot from "@/components/CompanyPipelineSnapshot";
import CompanyInterventionLandscape from "@/components/CompanyInterventionLandscape";
import CompanyTimeline from "@/components/CompanyTimeline";
import CompanyChangeFeed from "@/components/CompanyChangeFeed";

export const revalidate = 600;

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  let readableSlug = slug;
  try { readableSlug = decodeURIComponent(slug); } catch { /* Keep the route segment as supplied. */ }
  const subject = readableSlug.replace(/[-_]+/g, " ").trim();
  const title = fa ? `${subject} | پرونده هوشمندی شرکت در PCELL` : `${subject} | Company Intelligence | PCELL`;
  const description = fa ? "نمایه منابع عمومی، پژوهش‌ها، کارآزمایی‌های بالینی و سیگنال‌های نظارتی مرتبط با شرکت در PCELL." : "Explore public-source research, clinical trials, regulatory signals and company-linked records in PCELL.";
  const canonical = `/${lang}/companies/${encodeURIComponent(slug)}`;
  return { title, description, alternates: { canonical, languages: { fa: `/fa/companies/${encodeURIComponent(slug)}`, en: `/en/companies/${encodeURIComponent(slug)}` } }, openGraph: { type: "website", siteName: "PCELL", title, description, url: `https://gcelltherapy.ir${canonical}`, locale: fa ? "fa_IR" : "en_US" }, twitter: { card: "summary_large_image", title, description } };
}



const sourceLabel = (value: string, fa: boolean) => {
 const labels: Record<string, [string, string]> = {
  clinical_trial: ["کارآزمایی بالینی", "Clinical trial"],
  regulatory: ["اطلاعات نظارتی", "Regulatory"],
  company: ["اطلاعات شرکت", "Company update"],
  news: ["خبر صنعتی", "Industry news"],
  literature: ["مقاله علمی", "Scientific literature"],
  patent: ["سند پتنت", "Patent record"],
 };
 return labels[value]?.[fa ? 0 : 1] ?? value.replaceAll("_", " ");
};

export default async function CompanyDetail({params}:{params:Promise<{lang:string;slug:string}>}) {
 const {lang,slug}=await params;
 if(!langs.includes(lang as Lang)) notFound();
 const fa=lang==="fa";
 const {companies,available}=await getCompanyProfilesWithStatus();
 if(!available) return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}/companies`}>← {fa?"همه شرکت‌ها":"All companies"}</Link><p className="eyebrow">CELL & GENE THERAPY COMPANY INTELLIGENCE</p><h1>{fa?"نمایه شرکت موقتاً در دسترس نیست":"Company profile temporarily unavailable"}</h1><p className="intel-sub">{fa?"پایگاه داده پاسخ‌گو نیست؛ نمی‌توان مشخص کرد این شرکت در فهرست وجود دارد یا خیر. این وضعیت به معنی حذف شرکت یا نبود شواهد نیست.":"The database is unavailable, so this profile cannot be checked. This does not mean the company or its evidence is absent."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/companies/${encodeURIComponent(slug)}`}>{fa?"English":"فارسی"}</Link></header>
 </main>;
 // Keep non-Latin company names in the slug; ASCII-only normalization made Persian names unreachable.
 const company=companies.find(c=>c.company.toLocaleLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu,"-").replace(/^-|-$/g,"")===slug);
 if(!company) notFound();
 const [signalsFeed, trialsFeed, trialChanges]=await Promise.all([
  getCompanySignalsWithStatus(company.company, company.entity_key),
  getCompanyTrialStudiesWithStatus(company.company, company.entity_key),
  getCompanyTrialChanges(company.company, company.entity_key),
 ]);
 const signals=signalsFeed.records;
 const pipelineTrials=trialsFeed.records;
 const sourceTypes=[...new Set(signals.map(s=>s.source_type).filter((v):v is string=>Boolean(v)))];
 const verifiedSourceCount=signals.filter(s=>Boolean(s.source_name)).length;
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}/companies`}>← {fa?"همه شرکت‌ها":"All companies"}</Link><p className="eyebrow">CELL & GENE THERAPY COMPANY INTELLIGENCE</p><h1>{company.company}</h1><p className="intel-sub">{fa?"نمای یکپارچه شواهد سلول‌درمانی و ژن‌درمانی از منابع عمومی، همراه با منشأ و نوع هر رکورد":"Cell- and gene-therapy evidence with visible provenance and record classification."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/companies/${encodeURIComponent(slug)}`}>{fa?"English":"فارسی"}</Link></header>
  {!signalsFeed.available || !trialsFeed.available ? <section className="intel-record" role="status" style={{marginTop:18}}><h2>{fa?"بخشی از داده‌های شرکت موقتاً در دسترس نیست":"Some company data is temporarily unavailable"}</h2><p>{fa?"پایگاه داده برای دریافت سیگنال‌ها یا کارآزمایی‌ها پاسخ‌گو نیست. فهرست خالی در این وضعیت به معنی نبود شواهد نیست.":"The database did not respond for one or more evidence feeds. Empty results in this state do not mean that no evidence exists."}</p></section> : null}
  <section className="intel-record" style={{marginTop:18}}><h2>{fa?"همکاری با این شرکت":"Partner with this company"}</h2><p>{fa?"اگر شرکت یا تیم شما برای همکاری پژوهشی، صنعتی، توسعه بالینی یا جذب سرمایه در حوزه سلول‌درمانی/ژن‌درمانی آماده است، پیشنهاد ساختاریافته ثبت کنید.":"If your organization is interested in research, industry, clinical-development or investment collaboration in cell/gene therapy, submit a structured proposal."}</p><Link href={`/${lang}/opportunities?type=partnership&organization=${encodeURIComponent(company.company)}#submit-opportunity`}>{fa?"ثبت پیشنهاد همکاری با این شرکت":"Submit a partnership proposal with this company"} →</Link></section>
  {signalsFeed.available && trialsFeed.available ? <section className="intel-stats"><div><span>{fa?"کل رکوردها":"Total records"}</span><strong>{company.total_signals}</strong></div><div><span>{fa?"کارآزمایی‌ها":"Clinical trials"}</span><strong>{company.trials}</strong></div><div><span>{fa?"سیگنال‌های نظارتی":"Regulatory signals"}</span><strong>{company.regulatory}</strong></div><div><span>{fa?"رکوردهای پتنت":"Patent records"}</span><strong>{company.patents}</strong></div></section> : null}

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

  {trialsFeed.available ? <>
   <CompanyPipelineSnapshot trials={pipelineTrials} lang={lang as "fa" | "en"} />
   <CompanyInterventionLandscape trials={pipelineTrials} lang={lang as "fa" | "en"} />
  </> : null}

  {signalsFeed.available ? <CompanyTimeline signals={signals} lang={lang as "fa" | "en"} /> : null}

  <CompanyChangeFeed events={trialChanges.events} available={trialChanges.available} lang={lang as "fa" | "en"} />

  {signalsFeed.available && trialsFeed.available ? <CompanyDossier company={company} signals={signals} trials={pipelineTrials} lang={lang as "fa" | "en"} /> : null}

  <div className="intel-section-head"><div><p className="eyebrow">EVIDENCE FEED</p><h2>{fa?"سوابق و سیگنال‌ها":"Company-linked records"}</h2></div><span>{signalsFeed.available ? signals.length : "—"} {fa?"رکورد":"records"}</span></div>
  {!signalsFeed.available ? <div className="intel-empty">{fa?"سیگنال‌ها به دلیل اختلال منبع قابل بررسی نیستند.":"Signals cannot be checked because the source is unavailable."}</div> : signals.length===0 ? <div className="intel-empty">{fa?"رکوردی موجود نیست.":"No indexed records."}</div> : <CompanyEvidenceFeed signals={signals} lang={lang as "fa" | "en"} />}
  <p className="intel-disclaimer">{fa?"منشأ و نوع منبع برای ارزیابی قابلیت ردیابی نمایش داده می‌شود؛ وجود نام شرکت در رکورد، به‌تنهایی اثبات‌کننده مالکیت محصول، رابطه علّی، کیفیت شواهد یا موفقیت بالینی نیست. برای تصمیم‌گیری، منبع اصلی هر رکورد را بازبینی کنید.":"Source provenance is shown to support traceability. A company name in a record does not by itself prove product ownership, a causal relationship, evidence quality or clinical success. Review the original source before making decisions."}</p>
 </main>;
}
