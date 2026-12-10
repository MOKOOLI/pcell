import Link from "next/link";
import {notFound} from "next/navigation";
import {langs,Lang} from "@/lib/i18n";
import {getCompetitorLandscape,getIntelOverview,getSourceHealthSummary,getTechnologyFreshness,getOpportunitySignals,searchIntelligence} from "@/lib/global-intelligence";
import {getEntityGraphSummary,getPatentTrialEvidenceLinks} from "@/lib/intelligence";
import EntityGraphPanel from "@/components/EntityGraphPanel";
import PatentTrialEvidencePanel from "@/components/PatentTrialEvidencePanel";
export const revalidate=300;
export function generateStaticParams(){return langs.map(lang=>({lang}));}
const types=["all","clinical_trial","journal","patent","company","news"];
export default async function Intelligence({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<{q?:string;type?:string;phase?:string}>}){
 const {lang}=await params;const sp=await searchParams;if(!langs.includes(lang as Lang))notFound();
 const fa=lang==="fa";const q=(sp.q||"").slice(0,160);const type=types.includes(sp.type||"")?sp.type!:"all";const phase=(sp.phase||"all").slice(0,40);
 const [overview,leaders,results,entityGraph,patentTrialEvidence,sourceHealth,technologyFreshness,opportunitySignals]=await Promise.all([getIntelOverview(),getCompetitorLandscape(),searchIntelligence(q,type,phase),getEntityGraphSummary(),getPatentTrialEvidenceLinks(),getSourceHealthSummary(),getTechnologyFreshness(),getOpportunitySignals()]);
 const fmt=new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium"});
 const labels:Record<string,string>=fa?{all:"همه منابع",clinical_trial:"کارآزمایی بالینی",journal:"مقاله علمی",patent:"پتنت",company:"شرکت/محصول",news:"خبر"}:{all:"All sources",clinical_trial:"Clinical trials",journal:"Research papers",patent:"Patents",company:"Company / product",news:"News"};
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / GLOBAL INTELLIGENCE</p><h1>{fa?"جست‌وجو و تحلیل هوشمند جهانی":"Global Cell Therapy Intelligence"}</h1><p className="intel-sub">{fa?"جست‌وجوی یکپارچه در اخبار، مقالات، پتنت‌ها، شرکت‌ها و کارآزمایی‌های ثبت‌شده در PCELL":"Search across indexed news, research, patents, organizations and clinical trials."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/intelligence`}>{fa?"English":"فارسی"}</Link></header>
  <section className="intel-stats"><div><span>{fa?"کل رکوردهای ایندکس‌شده":"Indexed records"}</span><strong>{overview.total}</strong></div><div><span>{fa?"کارآزمایی‌ها":"Clinical trials"}</span><strong>{overview.trials}</strong></div><div><span>{fa?"رکوردهای ۳۰ روز اخیر":"Last 30 days"}</span><strong>{overview.recent}</strong></div></section>
  <section className="intel-stats" aria-label={fa?"سلامت منابع":"Source health"}>
   <div><span>{fa?"منابع ثبت‌شده":"Catalogued sources"}</span><strong>{sourceHealth.available?sourceHealth.total:"—"}</strong></div>
   <div><span>{fa?"فیدهای متصل":"Connected feeds"}</span><strong>{sourceHealth.available?sourceHealth.connected:"—"}</strong></div>
   <div><span>{fa?"منابع قابل دسترس":"Reachable endpoints"}</span><strong>{sourceHealth.available?sourceHealth.reachable:"—"}</strong></div>
   <div><span>{fa?"منابع غیرقابل دسترس":"Unreachable endpoints"}</span><strong>{sourceHealth.available?sourceHealth.unreachable:"—"}</strong></div>
   <div><span>{fa?"منابع نیازمند بررسی":"Stale / unchecked (>7d)"}</span><strong>{sourceHealth.available?sourceHealth.stale:"—"}</strong></div>
  </section>
  <p className="intel-disclaimer">{!sourceHealth.available
   ? (fa?"وضعیت منابع هنوز در دسترس نیست؛ ممکن است پایگاه داده یا جدول پایش منابع آماده نباشد.":"Source health is unavailable; the source registry may not yet be initialized.")
   : (fa?"آخرین بررسی ثبت‌شده: ":"Latest recorded check: ")+(sourceHealth.latestCheck?fmt.format(new Date(sourceHealth.latestCheck)):(fa?"ثبت نشده":"not recorded"))+(fa?" · قابل دسترس بودن به معنی پاسخ‌گویی endpoint است، نه تأیید محتوای علمی یا اتصال فید خبری.":" · Reachable means the endpoint responded; it does not verify scientific content or confirm a live news feed.")}
  </p>
  <section className="intel-section">
   <div className="intel-section-head"><div><p className="eyebrow">DATA FRESHNESS RADAR</p><h2>{fa?"تازگی داده بر اساس فناوری":"Technology data freshness"}</h2></div><span>{fa?"بر اساس برچسب‌های فناوری ثبت‌شده":"Based on explicit technology tags"}</span></div>
   {!technologyFreshness.some(item=>item.available)?<div className="intel-empty">{fa?"داده تازگی فناوری‌ها در دسترس نیست؛ اتصال پایگاه داده را بررسی کنید.":"Technology freshness is unavailable; check the database connection."}</div>:<div className="intel-table-wrap"><table className="intel-table"><thead><tr><th>{fa?"فناوری":"Technology"}</th><th>{fa?"کل رکوردها":"All records"}</th><th>{fa?"۷ روز اخیر":"Last 7 days"}</th><th>{fa?"۳۰ روز اخیر":"Last 30 days"}</th><th>{fa?"آخرین رکورد":"Latest record"}</th></tr></thead><tbody>{technologyFreshness.map(item=><tr key={item.technology}><td><b>{item.technology}</b></td><td>{item.available?item.records:"—"}</td><td>{item.available?item.last7Days:"—"}</td><td>{item.available?item.last30Days:"—"}</td><td>{item.latestRecord?fmt.format(new Date(item.latestRecord)):"—"}</td></tr>)}</tbody></table></div>}
   <p className="intel-disclaimer">{fa?"تعدادها بر اساس رکوردهای منتشرشده و دارای برچسب صریح فناوری محاسبه می‌شوند؛ صفر به معنی نبود رکورد منطبق در داده فعلی است، نه نبود فعالیت جهانی.":"Counts include published records with an explicit technology tag; zero means no matching indexed record, not no global activity."}</p>
  </section>
  <section className="intel-section">
   <div className="intel-section-head"><div><p className="eyebrow">GLOBAL OPPORTUNITY RADAR</p><h2>{fa?"رادار سرنخ‌های تجاری جهانی":"Global commercial signal radar"}</h2></div><span>{fa?"سرنخ‌های استخراج‌شده از برچسب‌های صریح رویداد":"Leads derived from explicit event tags"}</span></div>
   {!opportunitySignals.some(item=>item.available)?<div className="intel-empty">{fa?"داده سرنخ‌های تجاری در دسترس نیست؛ اتصال پایگاه داده را بررسی کنید.":"Commercial signal data is unavailable; check the database connection."}</div>:<div className="intel-table-wrap"><table className="intel-table"><thead><tr><th>{fa?"نوع سرنخ":"Signal category"}</th><th>{fa?"کل رکوردها":"All records"}</th><th>{fa?"۳۰ روز اخیر":"Last 30 days"}</th><th>{fa?"آخرین رکورد":"Latest record"}</th></tr></thead><tbody>{opportunitySignals.map(item=><tr key={item.category}><td><b>{fa?({"Financing & investment":"تأمین مالی و سرمایه‌گذاری","Partnership & licensing":"همکاری و اعطای مجوز","Mergers & acquisitions":"ادغام و تملک","Regulatory developments":"تحولات مقرراتی","Clinical milestones":"نقاط عطف بالینی","Manufacturing & scale-up":"تولید و افزایش مقیاس","Patent activity":"فعالیت پتنت"} as Record<string,string>)[item.category]:item.category}</b></td><td>{item.available?item.records:"—"}</td><td>{item.available?item.last30Days:"—"}</td><td>{item.latestRecord?fmt.format(new Date(item.latestRecord)):"—"}</td></tr>)}</tbody></table></div>}
   <p className="intel-disclaimer">{fa?"این شاخص‌ها سرنخ‌های کشف‌شده از متن و برچسب منابع هستند؛ نه تأیید وقوع معامله، سرمایه‌گذاری، مجوز یا تصمیم مقرراتی. دسته‌بندی‌های مالی فقط در صورت وجود برچسب اختصاصی محاسبه می‌شوند.":"These are discovery leads based on source text and tags, not confirmation of a deal, investment, license or regulatory decision. Commercial subcategories are counted only when a specific event tag exists."}</p>
  </section>
  <EntityGraphPanel rows={entityGraph.rows} available={entityGraph.available} lang={lang as "fa" | "en"} />
  <PatentTrialEvidencePanel links={patentTrialEvidence.links} available={patentTrialEvidence.available} lang={lang as "fa" | "en"} />
  <form className="intel-search" action={`/${lang}/intelligence`} method="get">
   <label>{fa?"جست‌وجوی کلیدواژه":"Search keywords"}<input name="q" defaultValue={q} placeholder={fa?"مثلاً CAR-T، mesenchymal stem cell، نام شرکت یا محصول":"e.g. CAR-T, mesenchymal stem cell, company or product"} /></label>
   <label>{fa?"نوع منبع":"Source type"}<select name="type" defaultValue={type}>{types.map(t=><option key={t} value={t}>{labels[t]}</option>)}</select></label>
   <label>{fa?"فاز مطالعه":"Trial phase"}<select name="phase" defaultValue={phase}><option value="all">{fa?"همه فازها":"All phases"}</option>{["EARLY_PHASE1","PHASE1","PHASE2","PHASE3","PHASE4","Not specified"].map(p=><option key={p} value={p}>{p}</option>)}</select></label>
   <button type="submit">{fa?"جست‌وجو":"Search"} ↗</button>
  </form>
  <div className="intel-section-head"><div><p className="eyebrow">SEARCH RESULTS</p><h2>{fa?"نتایج جست‌وجو":"Indexed evidence"}</h2></div><span>{results.length} {fa?"رکورد":"records"} · {fa?"حداکثر ۱۰۰ نتیجه":"up to 100 results"}</span></div>
  {results.length===0?<div className="intel-empty">{fa?"نتیجه‌ای پیدا نشد؛ عبارت یا فیلترها را تغییر دهید.":"No matching records. Try a broader keyword or different filters."}</div>:results.map(r=><article className="intel-record" key={r.id}><div className="intel-record-meta"><span>{labels[r.source_type]||r.source_type}{r.trial_phase?" · "+r.trial_phase:""}</span>{r.published_at&&<time>{fmt.format(new Date(r.published_at))}</time>}</div><h3><a href={r.original_url} target="_blank" rel="noopener noreferrer">{r.title_en}</a></h3><p>{r.company||r.source_name||"Source not specified"}</p>{r.summary_en&&<p>{r.summary_en.slice(0,380)}{r.summary_en.length>380?"…":""}</p>}</article>)}
  <div className="intel-section-head"><div><p className="eyebrow">COMPETITIVE LANDSCAPE</p><h2>{fa?"نمای فعالیت شرکت‌ها":"Company activity landscape"}</h2></div><span>{fa?"بر اساس رکوردهای موجود":"Based on indexed records"}</span></div>
  <div className="intel-table-wrap"><table className="intel-table"><thead><tr><th>{fa?"شرکت / سازمان":"Company / organization"}</th><th>{fa?"کل":"Total"}</th><th>{fa?"مطالعات":"Trials"}</th><th>{fa?"پتنت":"Patents"}</th><th>{fa?"مقالات":"Papers"}</th></tr></thead><tbody>{leaders.map(c=><tr key={c.company}><td><Link href={`/${lang}/companies`}>{c.company}</Link></td><td>{c.records}</td><td>{c.trials}</td><td>{c.patents}</td><td>{c.research}</td></tr>)}</tbody></table></div>
  <p className="intel-disclaimer">{fa?"رتبه‌بندی بر اساس تعداد رکوردهای ایندکس‌شده است، نه سهم بازار، کیفیت محصول یا موفقیت بالینی. فازها و وضعیت‌ها فقط در صورت وجود در داده منبع نمایش داده می‌شوند.":"Rankings reflect indexed record volume, not market share, product quality or clinical success. Trial phase/status is displayed only when available in source records."}</p>
 </main>
}
