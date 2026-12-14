import Link from "next/link";
import {notFound} from "next/navigation";
import {neon} from "@neondatabase/serverless";
import {langs,Lang} from "@/lib/i18n";
export const revalidate=600;
export function generateStaticParams(){return langs.map(lang=>({lang}));}
type Signal={id:number;title_en:string;summary_en:string|null;original_url:string;source_name:string|null;published_at:string|null;company:string|null;tags:string[]};
async function getSignals():Promise<Signal[]>{
 if(!process.env.DATABASE_URL)return [];
 try{const sql=neon(process.env.DATABASE_URL);return await sql`SELECT id,title_en,summary_en,original_url,source_name,published_at,company,tags FROM news_items WHERE status='published' AND (tags && ARRAY['investment-lead','event-type:financing','event-type:merger_acquisition','event-type:partnership']::text[] OR EXISTS (SELECT 1 FROM unnest(COALESCE(tags, ARRAY[]::text[])) tag WHERE tag LIKE 'investor-mention:%')) ORDER BY published_at DESC NULLS LAST LIMIT 100` as Signal[]}
 catch{return []}
}
export default async function Investments({params}:{params:Promise<{lang:string}>}){
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";const rows=await getSignals();
 const fmt=new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium"});
 const fundingDataCredentialConfigured=Boolean(process.env.FUNDINGDATA_API_KEY?.trim());
 const readiness=rows.length>0?(fa?"داده ایندکس شده":"Records indexed"):fundingDataCredentialConfigured?(fa?"در انتظار همگام‌سازی گردآورنده":"Awaiting collector sync"):(fa?"نیازمند تنظیم کلید FundingData و اجرای همگام‌سازی":"FundingData credential and collector sync required");
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / CAPITAL & DEAL RADAR</p><h1>{fa?"رصد سرمایه‌گذاری و معاملات صنعت":"Cell Therapy Investment & Deal Radar"}</h1><p className="intel-sub">{fa?"سرنخ‌های عمومی درباره تأمین مالی، سرمایه‌گذاری، ادغام، خرید و مشارکت‌های صنعتی در اکوسیستم سلول‌درمانی.":"Public discovery leads on financing, investment, M&A and strategic partnerships across the cell-therapy ecosystem."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/investments`}>{fa?"English":"فارسی"}</Link></header>
  <section className="intel-stats"><div><span>{fa?"سرنخ‌های ثبت‌شده":"Indexed leads"}</span><strong>{rows.length}</strong></div><div><span>{fa?"منبع کشف":"Discovery source"}</span><strong>{fa?"فیدها و APIهای تخصصی":"Feeds + specialist APIs"}</strong></div><div><span>{fa?"سطح اعتبار":"Evidence status"}</span><strong>{fa?"نیازمند تأیید":"Unverified leads"}</strong></div><div><span>{fa?"وضعیت اتصال داده":"Data readiness"}</span><strong>{readiness}</strong></div></section>
  <div className="intel-section-head"><div><p className="eyebrow">FUNDING · M&A · PARTNERSHIPS</p><h2>{fa?"سیگنال‌های بازار":"Market signals"}</h2></div></div>
  {rows.length===0?<div className="intel-empty">{fa?"هنوز سرنخ سرمایه‌گذاری ثبت نشده است. پس از اجرای گردآورنده رادار، نتایج جدید ظاهر می‌شوند.":"No investment leads indexed yet. New signals appear after the global radar collector runs."}</div>:rows.map(r=><article className="intel-record" key={r.id}><div className="intel-record-meta"><span>{r.source_name||"Discovery feed"}</span>{r.published_at&&<time>{fmt.format(new Date(r.published_at))}</time>}</div><h3><a href={r.original_url} target="_blank" rel="noopener noreferrer">{r.title_en}</a></h3>{r.company&&<p>{r.company}</p>}{r.summary_en&&<p>{r.summary_en.slice(0,420)}{r.summary_en.length>420?"…":""}</p>}<div className="feed-source">{(r.tags||[]).filter(t=>t.startsWith("tech:")||t==="investment-lead"||t.startsWith("event-type:")||t.startsWith("investor-mention:")).join(" · ")}</div></article>)}
  <p className="intel-disclaimer">{fa?"این موارد سرنخ‌های کشف‌شده از فیدهای خبری هستند، نه افشای مالی تأییدشده. مبلغ سرمایه‌گذاری، ارزش معامله، طرفین و وضعیت نهایی باید از اطلاعیه رسمی شرکت یا پرونده قانونی تأیید شوند.":"These are discovery leads from news feeds, not verified financial disclosures. Funding amounts, deal values, counterparties and completion status must be confirmed against official company announcements or regulatory filings."}</p>
 </main>
}
