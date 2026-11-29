import { notFound } from "next/navigation";
import Link from "next/link";
import { getItems } from "@/lib/db";
import { langs, t, Lang } from "@/lib/i18n";

export const revalidate = 600;
const types = ["clinical_trial", "patent", "journal", "company", "news"] as const;

export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const L = t[lang as Lang];
  return { title: `${L.site} | Global Cell Therapy Intelligence`, description: L.tagline,
    alternates: { languages: { fa: "/fa", en: "/en" } } };
}

function href(lang: string, type?: string, q?: string) {
  const p = new URLSearchParams();
  if (type) p.set("type", type);
  if (q) p.set("q", q);
  const suffix = p.toString();
  return `/${lang}${suffix ? `?${suffix}` : ""}`;
}

export default async function Home({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ type?: string; q?: string }>;
}) {
  const { lang } = await params;
  const { type, q = "" } = await searchParams;
  if (!langs.includes(lang as Lang)) notFound();
  const l = lang as Lang, L = t[l], fa = l === "fa";
  const active = types.includes(type as (typeof types)[number]) ? type : undefined;
  const items = await getItems(active, 80, q.trim());
  const fmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" });
  const count = items.length;
  const trialCount = items.filter((i) => i.source_type === "clinical_trial").length;
  const paperCount = items.filter((i) => i.source_type === "journal").length;
  const companyCount = new Set(items.map((i) => i.company).filter(Boolean)).size;
  const featured = items[0];
  const labels: Record<string, string> = fa
    ? { clinical_trial: "کارآزمایی بالینی", patent: "پتنت و مالکیت فکری", journal: "مقالات و یافته‌ها", company: "شرکت‌ها", news: "اخبار صنعت" }
    : { clinical_trial: "Clinical trials", patent: "Patents & IP", journal: "Research & papers", company: "Companies", news: "Industry news" };
  const icons: Record<string, string> = { clinical_trial: "◉", patent: "⌘", journal: "▤", company: "▥", news: "◈" };

  return (
    <div className={`app-shell ${fa ? "rtl" : "ltr"}`} dir={fa ? "rtl" : "ltr"} lang={l}>
      <aside className="sidebar">
        <Link href={`/${l}`} className="brand">
          <span className="brand-mark">P<span>C</span></span>
          <span><strong>PCELL</strong><small>INTELLIGENCE</small></span>
        </Link>
        <div className="side-label">{fa ? "مرکز فرماندهی" : "WORKSPACE"}</div>
        <nav className="side-nav" aria-label={fa ? "ناوبری اصلی" : "Main navigation"}>
          <Link className="side-link active" href={href(l)}><span>⌂</span>{fa ? "نمای کلی" : "Overview"}</Link>
          {types.map((k) => <Link key={k} className={active === k ? "side-link selected" : "side-link"} href={href(l, k, q)}><span>{icons[k]}</span>{labels[k]}</Link>)}
        </nav>
        <div className="side-label explore-label">{fa ? "اکتشاف" : "DISCOVER"}</div>
        <div className="side-note"><span className="pulse-dot" />{fa ? "پایش جهانی منابع" : "Global source monitoring"}<small>{fa ? "گردآوری دوره‌ای داده‌ها" : "Scheduled data collection"}</small></div>
        <div className="sidebar-bottom">
          <div className="source-status"><span className="status-dot" /><span>{fa ? "فید داده‌ها" : "Data feed"}<small>{fa ? "آخرین داده‌های ذخیره‌شده" : "Latest indexed records"}</small></span></div>
          <Link className="language-link" href={`/${fa ? "en" : "fa"}`}>{fa ? "English interface ↗" : "رابط فارسی ↗"}</Link>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">{fa ? "پلتفرم هوشمندی زیست‌پزشکی" : "BIOMEDICAL INTELLIGENCE"} <span>/</span> {fa ? "سلول‌درمانی" : "CELL THERAPY"}</div>
          <div className="top-actions"><span className="live-indicator"><i />{fa ? "پایش فعال" : "MONITORING"}</span><span className="avatar">PC</span></div>
        </header>

        <section className="welcome-row">
          <div><div className="eyebrow">{fa ? "شبکه جهانی دانش سلول‌درمانی" : "GLOBAL CELL THERAPY INTELLIGENCE"}</div>
            <h1>{fa ? "نبض نوآوری در سلول‌درمانی" : "The pulse of cell therapy innovation"}</h1>
            <p>{fa ? "اخبار، شواهد علمی، کارآزمایی‌ها و تحولات صنعتی؛ یکپارچه در یک نمای هوشمند." : "Research, clinical evidence, trials and industry signals — connected in one intelligence workspace."}</p>
          </div>
          <div className="date-chip"><span>◷</span>{fmt.format(new Date())}</div>
        </section>

        <section className="metrics-grid" aria-label={fa ? "آمار فید" : "Feed metrics"}>
          <div className="metric-card"><div className="metric-top"><span>{fa ? "رکوردهای این فید" : "INDEXED IN THIS VIEW"}</span><b>↗</b></div><strong>{count.toLocaleString(fa ? "fa-IR" : "en-US")}</strong><small>{fa ? "مطالب بازیابی‌شده" : "Retrieved records"}</small></div>
          <div className="metric-card"><div className="metric-top"><span>{fa ? "کارآزمایی‌ها" : "CLINICAL TRIALS"}</span><b>◉</b></div><strong>{trialCount.toLocaleString(fa ? "fa-IR" : "en-US")}</strong><small>{fa ? "در نتایج فعلی" : "In current results"}</small></div>
          <div className="metric-card"><div className="metric-top"><span>{fa ? "مقالات علمی" : "RESEARCH PAPERS"}</span><b>▤</b></div><strong>{paperCount.toLocaleString(fa ? "fa-IR" : "en-US")}</strong><small>{fa ? "از منابع علمی" : "From research sources"}</small></div>
          <div className="metric-card"><div className="metric-top"><span>{fa ? "شرکت‌های شناسایی‌شده" : "COMPANIES MENTIONED"}</span><b>▥</b></div><strong>{companyCount.toLocaleString(fa ? "fa-IR" : "en-US")}</strong><small>{fa ? "در نتایج فعلی" : "In current results"}</small></div>
        </section>

        <section className="search-panel">
          <div><span className="search-kicker">{fa ? "جست‌وجوی هوشمند" : "INTELLIGENCE SEARCH"}</span><strong>{fa ? "در کل اکوسیستم جست‌وجو کنید" : "Search across the ecosystem"}</strong></div>
          <form action={`/${l}`} method="get" className="search-form">
            {active && <input type="hidden" name="type" value={active} />}
            <span className="search-icon">⌕</span>
            <input name="q" defaultValue={q} placeholder={fa ? "مثلاً CAR-T، سلول بنیادی، MSC، نام شرکت یا بیماری..." : "Try CAR-T, stem cells, MSC, a company or disease..."} aria-label={fa ? "عبارت جست‌وجو" : "Search query"} />
            <button type="submit">{fa ? "جست‌وجو" : "Search"}</button>
          </form>
        </section>

        {featured && !active && !q && (
          <section className="featured-card">
            <div className="featured-copy"><div className="featured-label"><span />{fa ? "تازه‌ترین سیگنال در پایگاه" : "LATEST SIGNAL IN THE INDEX"}</div>
              <h2>{fa && featured.title_fa ? featured.title_fa : featured.title_en}</h2>
              <p>{(fa && featured.summary_fa ? featured.summary_fa : featured.summary_en) || (fa ? "برای مشاهده جزئیات و منبع اصلی، مطلب را باز کنید." : "Open the record to review the original source and available details.")}</p>
              <a className="text-link" href={featured.original_url} target="_blank" rel="noopener noreferrer">{fa ? "مشاهده منبع اصلی" : "View original source"} <span>↗</span></a>
            </div>
            <div className="featured-art"><div className="orb orb-one" /><div className="orb orb-two" /><div className="cell-core">PC</div><span className="art-caption">CELL<br/>INTELLIGENCE</span></div>
          </section>
        )}

        <section className="feed-section">
          <div className="section-heading"><div><div className="eyebrow">{fa ? "جریان زنده دانش" : "KNOWLEDGE STREAM"}</div><h2>{active ? labels[active] : (fa ? "آخرین به‌روزرسانی‌ها" : "Latest updates")}</h2></div><span className="result-count">{count} {fa ? "رکورد" : "records"}</span></div>
          <div className="filter-row"><Link className={!active ? "filter-chip chosen" : "filter-chip"} href={href(l, undefined, q)}>{fa ? "همه موارد" : "All records"}</Link>
            {types.map((k) => <Link key={k} className={active === k ? "filter-chip chosen" : "filter-chip"} href={href(l, k, q)}>{labels[k]}</Link>)}
          </div>
          {items.length === 0 ? <div className="empty-state"><div>⌕</div><h3>{fa ? "موردی پیدا نشد" : "No matching records"}</h3><p>{fa ? "عبارت جست‌وجو یا فیلتر را تغییر دهید." : "Try another search term or remove a filter."}</p><Link href={href(l)}>{fa ? "پاک‌کردن فیلترها" : "Clear filters"}</Link></div> :
            <div className="feed-list">{items.map((i) => {
              const title = fa && i.title_fa ? i.title_fa : i.title_en;
              const sum = fa && i.summary_fa ? i.summary_fa : i.summary_en;
              return <article className="feed-card" key={i.id}>
                <div className={`type-icon type-${i.source_type}`}>{icons[i.source_type] || "◈"}</div>
                <div className="feed-body"><div className="feed-meta"><span className="type-label">{labels[i.source_type] || i.source_type}</span>{i.source_name && <span>{i.source_name}</span>}{i.trial_phase && <span className="phase-pill">{fa ? "فاز" : "Phase"} {i.trial_phase}</span>}</div>
                  <h3><a href={i.original_url} target="_blank" rel="noopener noreferrer">{title}</a></h3>
                  {sum && <p>{sum.length > 260 ? sum.slice(0, 260) + "…" : sum}</p>}
                  <div className="feed-footer"><span>{i.company || (fa ? "منبع علمی / عمومی" : "Research / public source")}</span>{i.published_at && <time dateTime={i.published_at}>{fmt.format(new Date(i.published_at))}</time>}<a href={i.original_url} target="_blank" rel="noopener noreferrer">{fa ? "منبع ↗" : "Source ↗"}</a></div>
                </div>
              </article>;
            })}</div>}
        </section>
        <footer className="page-footer"><span>PCELL · GLOBAL CELL THERAPY INTELLIGENCE</span><span>{fa ? "اطلاعات از منابع اصلی؛ برای تصمیم‌گیری بالینی کافی نیست." : "Source-linked intelligence. Not a substitute for clinical judgment."}</span></footer>
      </main>
    </div>
  );
}
