import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";
import { getFundingIntelligence } from "@/lib/funding-intelligence";
import { isCgtRelevantEvent } from "@/lib/cgt-relevance.mjs";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

type Signal = {
  id: number; title_en: string; summary_en: string | null; original_url: string;
  source_name: string | null; source_type: string; published_at: string | null;
  company: string | null; tags: string[];
};
type Run = { module: string; status: string; finished_at: string };

async function getSignals(): Promise<{ items: Signal[]; lastRun: Run | null; available: boolean }> {
  if (!process.env.DATABASE_URL) return { items: [], lastRun: null, available: false };
  try {
    const sql = neon(process.env.DATABASE_URL);
    const itemsQuery = sql`
        SELECT id,title_en,summary_en,original_url,source_name,source_type,published_at,company,tags
        FROM news_items
        WHERE status='published'
          AND (tags && ARRAY['global-radar','industry-radar','investment-lead','breaking-candidate']::text[]
            OR source_type IN ('news','industry_news','regulatory','clinical_trial'))
        ORDER BY published_at DESC NULLS LAST
        LIMIT 500
      `;
    const runsQuery = sql`SELECT module,status,finished_at FROM collector_runs ORDER BY finished_at DESC LIMIT 1`;
    const [itemsResult, runsResult] = await Promise.all([itemsQuery, runsQuery]);
    const items = (itemsResult as unknown as Signal[]).filter(isCgtRelevantEvent).slice(0, 160);
    const runs = runsResult as unknown as Run[];
    return { items, lastRun: runs[0] ?? null, available: true };
  } catch {
    return { items: [], lastRun: null, available: false };
  }
}

function hasTag(item: Signal, prefix: string) {
  return (item.tags ?? []).some((tag) => tag === prefix || tag.startsWith(prefix));
}

function evidenceLabel(item: Signal, fa: boolean) {
  const tags = item.tags ?? [];
  if (tags.includes("discovery-source:official-calendar")) {
    return fa ? "فهرست‌شده در تقویم رسمی برگزارکننده؛ جزئیات را بررسی کنید" : "Official organizer calendar listing; verify event details";
  }
  if (tags.includes("discovery-source:google-news")) {
    return fa ? "سرنخ خبری تجمیع‌شده؛ منبع اصلی را بررسی کنید" : "Aggregated news discovery lead; verify original publisher";
  }
  if (tags.includes("discovery-source:fundingdata")) {
    return fa ? "سرنخ تأمین مالی تجمیع‌شده؛ ناشر اصلی را بررسی کنید" : "Aggregated funding lead; verify original publisher";
  }
  const tier = tags.find((tag) => tag.startsWith("evidence-tier:"))?.slice("evidence-tier:".length);
  if (tier === "primary") return fa ? "منبع اولیه" : "Primary-source record";
  if (tier === "research") return fa ? "شواهد پژوهشی" : "Research evidence";
  if (tier === "secondary") return fa ? "منبع ثانویه؛ نیازمند راستی‌آزمایی" : "Secondary source; verify details";
  return fa ? "سطح اعتبار منبع مشخص نشده" : "Source provenance not classified";
}
function isDeal(item: Signal) {
  return hasTag(item, "investment-lead")
    || hasTag(item, "event:financing-or-ma")
    || hasTag(item, "event-type:financing")
    || hasTag(item, "event-type:merger_acquisition")
    || hasTag(item, "event-type:partnership")
    || hasTag(item, "investor-mention:");
}
function isLatest(item: Signal) {
  const text = `${item.title_en} ${item.summary_en ?? ""}`;
  const cgtEvidence = /cell therap|cell[- ]based therap|adoptive cell|stem cell|cellular therap|\bcar[ -]?t\b|\btcr[ -]?t\b|mesenchymal|natural killer cell|tumou?r infiltrating lymphocyte|\bipsc\b|\btregs?\b|regulatory t cells?|gamma[- ]delta t cells?|\bγδ t cells?\b|dendritic cell vaccin|extracellular vesicle|exosome|gene[- ]modified (cell|t cell)|engineered immune cell/i.test(text);
  const cgtTechnologyTag = hasTag(item, "tech:");
  const cgtRelevant = cgtEvidence || cgtTechnologyTag;
  const clinicalEvent = hasTag(item, "event:clinical-readout")
    || hasTag(item, "event-class:clinical_milestone")
    || hasTag(item, "event-type:clinical_milestone");
  return cgtRelevant && (
    ["clinical_trial", "literature", "patent", "regulatory"].includes(item.source_type)
    || clinicalEvent
  );
}
function isNews(item: Signal) {
  return ["news", "industry_news", "regulatory"].includes(item.source_type)
    || hasTag(item, "global-radar") || hasTag(item, "industry-radar");
}
function label(lang: Lang, type: string) {
  if (lang === "fa") return type === "news" ? "خبر و رویداد" : type === "latest" ? "تازه‌های علمی و بالینی" : "سرمایه و معاملات";
  return type === "news" ? "News & events" : type === "latest" ? "Latest science & clinical" : "Capital & deals";
}


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 return localizedPageMetadata({ lang, path: "/radar", titleFa: "رادار جهانی سلول‌درمانی و ژن‌درمانی | PCELL", titleEn: "Global Cell & Gene Therapy Radar | PCELL", descriptionFa: "سیگنال‌های علمی، بالینی، صنعتی و نظارتی اکوسیستم جهانی سلول‌درمانی و ژن‌درمانی را رصد کنید.", descriptionEn: "Monitor scientific, clinical, industry and regulatory signals across the global cell and gene therapy ecosystem." });
}

export default async function LiveRadar({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const { items, lastRun, available: signalsAvailable } = await getSignals();
  const funding = await getFundingIntelligence("");
  const news = items.filter(isNews).slice(0, 8);
  const latest = items.filter(isLatest).slice(0, 8);
  const deals = items.filter(isDeal).slice(0, 8);
  const fmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium", timeStyle: "short" });
  const date = (value: string | null) => value ? fmt.format(new Date(value)) : (fa ? "تاریخ نامشخص" : "Date not supplied");
  const runDate = lastRun?.finished_at ? date(lastRun.finished_at) : (signalsAvailable ? (fa ? "ثبت نشده" : "Not recorded") : (fa ? "نامشخص؛ اتصال پایگاه داده قطع است" : "Unknown while database unavailable"));
  const freshness = lastRun?.finished_at ? new Date(lastRun.finished_at).getTime() : 0;
  const isFresh = freshness > 0 && Date.now() - freshness < 36 * 60 * 60 * 1000;
  const sections = [
    { key: "news", title: label(lang as Lang, "news"), rows: news, href: "/briefing", empty: fa ? "هنوز خبر منتشرشده‌ای در پایگاه داده برای نمایش وجود ندارد." : "No published news records are currently indexed." },
    { key: "latest", title: label(lang as Lang, "latest"), rows: latest, href: "/literature", empty: fa ? "رکورد تازه علمی یا بالینی در این نمایه پیدا نشد." : "No latest scientific or clinical records were found in this index." },
    { key: "deals", title: label(lang as Lang, "deals"), rows: deals, href: "/investments", empty: fa ? "هنوز سرنخ سرمایه یا معامله‌ای ایندکس نشده است." : "No financing or deal leads are indexed yet." },
  ];
  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}/cgt`}>← {fa ? "مرکز سلول و ژن‌درمانی" : "Cell & Gene Therapy Hub"}</Link>
        <p className="eyebrow">PCELL / GLOBAL LIVE RADAR</p>
        <h1>{fa ? "رادار زنده جهانی سلول‌درمانی و ژن‌درمانی" : "Global Cell & Gene Therapy Live Radar"}</h1>
        <p className="intel-sub">{fa ? "اخبار، تازه‌ترین شواهد، گرنت‌ها، سرمایه‌گذاران و معاملات در یک نمای واحد؛ با پیوند منبع و زمان دریافت." : "News, emerging evidence, grants, investors and transactions in one source-linked workspace."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/radar`}>{fa ? "English" : "فارسی"}</Link>
    </header>

    <section className="intel-stats">
      <div><span>{fa ? "خبر و رویداد ایندکس‌شده" : "Indexed news & events"}</span><strong>{signalsAvailable ? news.length : "—"}</strong></div>
      <div><span>{fa ? "تازه‌های علمی/بالینی" : "Latest science / clinical"}</span><strong>{signalsAvailable ? latest.length : "—"}</strong></div>
      <div><span>{fa ? "سرنخ سرمایه و معامله" : "Capital & deal leads"}</span><strong>{signalsAvailable ? deals.length : "—"}</strong></div>
      <div><span>{fa ? "فرصت‌های باز گرنت" : "Open grant opportunities"}</span><strong>{funding.providers.grantsGov.status === "available" ? funding.openOpportunities.length : "—"}</strong></div>
    </section>

    <section className="intel-record" style={{ marginTop: 18 }}>
      <div className="intel-record-meta"><b>{fa ? "سلامت و تازگی داده" : "Data freshness & health"}</b><span>{!signalsAvailable ? (fa ? "نامشخص؛ پایگاه داده در دسترس نیست" : "Unknown; database unavailable") : isFresh ? (fa ? "به‌روزرسانی اخیر" : "Recently updated") : (fa ? "نیازمند بررسی تازگی" : "Freshness needs review")}</span></div>
      <div className="pipeline-meta">
        <span><b>{fa ? "آخرین اجرای ثبت‌شده:" : "Last recorded collector run:"}</b> {runDate}</span>
        <span><b>{fa ? "وضعیت آخرین اجرا:" : "Last run status:"}</b> {lastRun?.status ?? (fa ? "نامشخص" : "Unknown")}</span>
        <span><b>{fa ? "منابع گرنت:" : "Grant providers:"}</b> {Object.entries(funding.providers).map(([key, value]) => `${key}: ${value.status} (${value.returned})`).join(" · ")}</span>
      </div>
      <p className="intel-disclaimer">{fa ? "تعدادهای بالا فقط رکوردهای بازیابی‌شده در این نمایه‌اند، نه پوشش کامل بازار جهانی. خبرهای تجمیع‌شده سرنخ هستند و برای تصمیم‌گیری باید منبع اصلی بررسی شود." : "Counts represent records retrieved in this view, not complete global coverage. Aggregated news is a discovery lead; consult the original source before relying on it."}</p>
    </section>

    <div className="intel-section-head" style={{ marginTop: 30 }}>
      <div><p className="eyebrow">OPEN CALLS · AWARDED RESEARCH</p><h2>{fa ? "گرنت‌ها و فرصت‌های تأمین مالی" : "Grants & funding opportunities"}</h2></div>
      <Link href={`/${lang}/funding`}>{fa ? "مشاهده همه ←" : "Explore all →"}</Link>
    </div>
    <div className="intel-stats">
      <div><span>{fa ? "فراخوان‌های باز" : "Open calls"}</span><strong>{funding.providers.grantsGov.status === "available" ? funding.openOpportunities.length : "—"}</strong></div>
      <div><span>{fa ? "سوابق گرنت اعطاشده" : "Awarded grant records"}</span><strong>{funding.awardedGrants.length}</strong></div>
      <div><span>{fa ? "منابع در دسترس" : "Available sources"}</span><strong>{Object.values(funding.providers).filter((p) => p.status === "available").length}/3</strong></div>
    </div>
    {funding.openOpportunities.slice(0, 4).map((grant) => <article className="intel-record" key={grant.id}>
      <div className="intel-record-meta"><span>{grant.funder || grant.source}</span><span>{fa ? "فرصت باز" : "Open opportunity"}</span></div>
      <h3><a href={grant.sourceUrl} target="_blank" rel="noopener noreferrer">{grant.title}</a></h3>
      {grant.summary && <p>{grant.summary.slice(0, 400)}</p>}
    </article>)}
    {funding.openOpportunities.length === 0 && <div className="intel-empty">{funding.providers.grantsGov.status !== "available" ? (fa ? "وضعیت فراخوان‌های باز قابل تأیید نیست؛ منبع Grants.gov در دسترس نبود." : "Open-call status cannot be verified because Grants.gov was unavailable.") : (fa ? "در این جست‌وجو فراخوان باز تأییدشده‌ای از منابع متصل دریافت نشد؛ برای جست‌وجوی گسترده‌تر صفحه گرنت‌ها را ببینید." : "No confirmed open calls were returned by connected sources for this query. Use the grants workspace for broader searches.")}</div>}

    {sections.map((section) => <section key={section.key}>
      <div className="intel-section-head" style={{ marginTop: 34 }}>
        <div><p className="eyebrow">PCELL / {section.key.toUpperCase()}</p><h2>{section.title}</h2></div>
        <Link href={`/${lang}${section.href}`}>{fa ? "مشاهده همه ←" : "View all →"}</Link>
      </div>
      {!signalsAvailable ? <div className="intel-empty" role="status">{fa ? "فید داخلی PCELL موقتاً در دسترس نیست؛ تعداد خبرها، شواهد و معاملات نامشخص است." : "The internal PCELL feed is temporarily unavailable; news, evidence and deal counts are unknown."}</div> : section.rows.length === 0 ? <div className="intel-empty">{section.empty}</div> : section.rows.map((row) => <article className="intel-record" key={row.id}>
        <div className="intel-record-meta"><span>{row.source_name || row.source_type}</span><time>{date(row.published_at)}</time></div>
        <h3><a href={row.original_url} target="_blank" rel="noopener noreferrer">{row.title_en}</a></h3>
        {row.company && <p><b>{fa ? "شرکت:" : "Company:"}</b> {row.company}</p>}
        {row.summary_en && <p>{row.summary_en.slice(0, 420)}{row.summary_en.length > 420 ? "…" : ""}</p>}
        <div className="feed-source">{evidenceLabel(row, fa)}{(row.tags || []).some((tag) => tag.startsWith("tech:") || tag.startsWith("event:") || tag.startsWith("event-class:") || tag.startsWith("investor-mention:")) ? " · " + (row.tags || []).filter((tag) => tag.startsWith("tech:") || tag.startsWith("event:") || tag.startsWith("event-class:") || tag.startsWith("investor-mention:")).slice(0, 5).join(" · ") : ""}</div>
      </article>)}
    </section>)}

    <p className="intel-disclaimer" style={{ marginTop: 28 }}>
      {fa ? "سرمایه‌گذاران استخراج‌شده از اخبار یا پایگاه‌های تجمیعی به‌عنوان سرنخ نمایش داده می‌شوند؛ این داده‌ها به معنی تأیید سرمایه‌گذاری، تعهد مالی یا توصیه سرمایه‌گذاری نیستند. تاریخ انتشار و تاریخ دریافت داده دو مفهوم جدا هستند." : "Investors extracted from news or aggregators are displayed as leads, not verified investment commitments or investment advice. Publication date and retrieval date are distinct."}
    </p>
  </main>;
}
