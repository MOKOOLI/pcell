import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getOpportunitySignalRecordsWithStatus } from "@/lib/global-intelligence";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 if (!langs.includes(lang as Lang)) return {};
 const fa = lang === "fa";
 const title = fa ? "هوشمندی رگولاتوری و ایمنی | PCELL" : "Regulatory & Safety Intelligence | PCELL";
 const description = fa ? "پایش تصمیم‌ها و اطلاعیه‌های رگولاتوری ایندکس‌شده مرتبط با سلول‌درمانی و ژن‌درمانی. این صفحه سامانه جامع فارماکوویژیلانس یا گزارش عوارض ناخواسته نیست." : "Discover indexed regulatory-decision signals related to cell and gene therapy. This is not a comprehensive pharmacovigilance or adverse-event reporting system.";
 return { title, description, alternates: { canonical: `/${lang}/safety`, languages: { fa: "/fa/safety", en: "/en/safety" } } };
}

export default async function SafetyIntelligence({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 if (!langs.includes(lang as Lang)) notFound();
 const fa = lang === "fa";
 const { records, available } = await getOpportunitySignalRecordsWithStatus("regulatory");
 const fmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" });
 return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
  <header className="intel-header">
   <div><Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
    <p className="eyebrow">PCELL / REGULATORY & SAFETY</p>
    <h1>{fa ? "هوشمندی رگولاتوری و ایمنی" : "Regulatory & Safety Intelligence"}</h1>
    <p className="intel-sub">{fa ? "پایش تصمیم‌ها و اطلاعیه‌های رگولاتوری ایندکس‌شده مرتبط با سلول‌درمانی و ژن‌درمانی. این صفحه سامانه جامع فارماکوویژیلانس یا گزارش عوارض ناخواسته نیست." : "Discover indexed regulatory-decision signals related to cell and gene therapy. This is not a comprehensive pharmacovigilance or adverse-event reporting system."}</p>
   </div><Link className="intel-lang" href={`/${fa ? "en" : "fa"}/safety`}>{fa ? "English" : "فارسی"}</Link>
  </header>
  <section className="intel-stats">
   <div><span>{fa ? "سیگنال‌های ایندکس‌شده" : "Indexed signals"}</span><strong>{available ? records.length : "—"}</strong></div>
   <div><span>{fa ? "شرکت‌ها/سازمان‌های نام‌برده" : "Named organizations"}</span><strong>{available ? new Set(records.map(r => r.company).filter(Boolean)).size : "—"}</strong></div>
   <div><span>{fa ? "منابع متمایز" : "Distinct sources"}</span><strong>{available ? new Set(records.map(r => r.source_name).filter(Boolean)).size : "—"}</strong></div>
  </section>
  <div className="intel-record" style={{marginTop:18}}>
   <p className="intel-disclaimer">{fa
    ? "رکوردها فقط وقتی نمایش داده می‌شوند که برچسب صریح تصمیم رگولاتوری ثبت شده باشد. این داده‌ها جایگزین پایگاه عوارض ناخواسته، هشدار ایمنی محصول یا مشاوره پزشکی نیستند."
    : "Only records explicitly tagged as regulatory decisions are shown. This is not a substitute for adverse-event databases, product safety notices or medical advice."}</p>
  </div>
  <div className="intel-section-head" style={{marginTop:30}}><div><p className="eyebrow">SOURCE-LINKED SIGNALS</p><h2>{fa ? "رکوردهای دارای منبع" : "Source-linked records"}</h2></div><span>{records.length}</span></div>
  {!available ? <div className="intel-empty" role="status">{fa ? "پایگاه داده در دسترس نیست؛ تعداد سیگنال‌ها نامشخص است. این وضعیت به معنی نبود فعالیت نیست." : "The database is unavailable; signal counts are unknown. This does not indicate an absence of activity."}</div> : records.length===0 ? <div className="intel-empty">{fa ? "در حال حاضر رکوردی با برچسب صریح این حوزه در پایگاه پیدا نشد؛ این وضعیت به معنی نبود فعالیت یا رخداد نیست." : "No records with an explicit tag for this area are currently indexed. This does not establish that no activity or event exists."}</div>
   : records.map(record => <article className="intel-record" key={record.id}>
    <div className="intel-record-meta"><span>{record.source_name || record.source_type}</span><time>{record.published_at ? fmt.format(new Date(record.published_at)) : (fa ? "تاریخ نامشخص" : "Date not reported")}</time></div>
    <h3><a href={record.original_url} target="_blank" rel="noopener noreferrer">{record.title_en}</a></h3>
    {record.company && <p><b>{fa ? "شرکت/سازمان:" : "Company / organization:"}</b> {record.company}</p>}
    {record.summary_en && <p>{record.summary_en.slice(0,800)}{record.summary_en.length>800?"…":""}</p>}
    <div className="pipeline-meta">{record.source_type && <span>{record.source_type}</span>}{record.trial_phase && <span>{record.trial_phase}</span>}{record.source_confidence && <span>{fa?"اطمینان منبع: ":"Source confidence: "}{record.source_confidence}</span>}</div>
    {record.tags?.length>0 && <p className="feed-source">{fa?"برچسب‌های منبع: ":"Source tags: "}{record.tags.filter(t=>t.includes("regulatory")||t.startsWith("tech:")||t.startsWith("evidence-tier:")).join(" · ")}</p>}
   </article>)}
  <p className="intel-disclaimer">{fa ? "برای مشاهده همه سیگنال‌های مرتبط و جست‌وجوی آزاد، از هوش جهانی استفاده کنید." : "Use Global Intelligence for broader discovery and free-text search."} <Link href={`/${lang}/intelligence?signal=regulatory`}>{fa?"رفتن به هوش جهانی":"Open global intelligence"} ↗</Link></p>
 </main>;
}
