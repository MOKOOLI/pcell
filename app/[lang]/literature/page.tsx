import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { searchLiterature } from "@/lib/literature-intelligence";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  const title = fa ? "جست‌وجوی مقالات علمی | PCELL" : "Scientific Literature Search | PCELL";
  const description = fa ? "پژوهش‌های سلول‌درمانی و ژن‌درمانی را در Europe PMC، OpenAlex و Crossref با حفظ منشأ منابع و حذف رکوردهای تکراری کشف کنید." : "Discover cell and gene therapy research across Europe PMC, OpenAlex and Crossref with source provenance and DOI deduplication.";
  const canonical = `/${lang}/literature`;
  return {
    title,
    description,
    alternates: { canonical, languages: { fa: "/fa/literature", en: "/en/literature" } },
    openGraph: {
      type: "website",
      siteName: "PCELL",
      title,
      description,
      url: `https://gcelltherapy.ir${canonical}`,
      locale: fa ? "fa_IR" : "en_US",
    },
  };
}

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export default async function Literature({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const sp = await searchParams;
  const query = (sp.q || "cell therapy").trim().slice(0, 160);
  const data = await searchLiterature(query, 15);
  const locale = fa ? "fa-IR" : "en-US";
  const year = (value: number | null) => value ? new Intl.NumberFormat(locale).format(value) : "—";
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SearchResultsPage",
    name: fa ? "جست‌وجوی یکپارچه شواهد علمی" : "Federated Scientific Literature",
    description: fa
      ? "جست‌وجوی مقالات علمی در Europe PMC، OpenAlex و Crossref."
      : "Search scientific literature across Europe PMC, OpenAlex and Crossref.",
    inLanguage: lang,
    url: `https://gcelltherapy.ir/${lang}/literature`,
    potentialAction: {
      "@type": "SearchAction",
      target: `https://gcelltherapy.ir/${lang}/literature?q={search_term_string}`,
      "query-input": "required name=search_term_string"
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: data.works.length,
      itemListElement: data.works.map((work, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: work.title,
        url: work.url
      }))
    }
  };

  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / SCIENTIFIC EVIDENCE</p>
        <h1>{fa ? "جست‌وجوی یکپارچه شواهد علمی" : "Federated Scientific Literature"}</h1>
        <p className="intel-sub">{fa
          ? "جست‌وجوی هم‌زمان در Europe PMC، OpenAlex و Crossref با ادغام رکوردهای دارای DOI مشترک."
          : "Search Europe PMC, OpenAlex and Crossref together, deduplicating records by DOI while preserving source provenance."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/literature`}>{fa ? "English" : "فارسی"}</Link>
    </header>
    <form className="intel-search" action={`/${lang}/literature`} method="get">
      <label>{fa ? "موضوع، ژن، پروتئین یا فناوری" : "Topic, gene, protein or modality"}
        <input name="q" defaultValue={query} placeholder={fa ? "مثلاً CD19 CAR-T یا MSC manufacturing" : "e.g. CD19 CAR-T or MSC manufacturing"} />
      </label>
      <button type="submit">{fa ? "جست‌وجوی علمی" : "Search literature"}</button>
    </form>
    <section className="intel-stats">
      <div><span>{fa ? "رکوردهای یکتا" : "Unique records"}</span><strong>{data.count}</strong></div>
      <div><span>Europe PMC</span><strong>{data.sources.europePmc.status === "available" ? "✓" : "—"}</strong></div>
      <div><span>OpenAlex</span><strong>{data.sources.openAlex.status === "available" ? "✓" : "—"}</strong></div>
      <div><span>Crossref</span><strong>{data.sources.crossref.status === "available" ? "✓" : "—"}</strong></div>
    </section>
    {!data.available
      ? <div className="intel-empty">{fa ? "هیچ‌یک از سرویس‌های جست‌وجوی مقالات پاسخ ندادند." : "All literature providers are currently unavailable."}</div>
      : data.works.length === 0
        ? <div className="intel-empty">{fa ? "رکوردی برای این جست‌وجو پیدا نشد." : "No records matched this search."}</div>
        : data.works.map((work) => <article className="intel-record" key={work.id}>
            <div className="intel-record-meta"><span>{work.source} · {work.evidenceType}</span><time>{year(work.publicationYear)}</time></div>
            <h3><a href={work.url} target="_blank" rel="noopener noreferrer">{work.title}</a></h3>
            <div className="pipeline-meta">
              {work.journal && <span><b>{fa ? "مجله:" : "Journal:"}</b> {work.journal}</span>}
              {work.authors.length > 0 && <span><b>{fa ? "نویسندگان:" : "Authors:"}</b> {work.authors.slice(0, 4).join(", ")}</span>}
              {work.citations !== null && <span><b>{fa ? "استناد:" : "Citations:"}</b> {work.citations}</span>}
              {work.openAccess !== null && <span>{work.openAccess ? (fa ? "دسترسی آزاد" : "Open access") : (fa ? "دسترسی آزاد تأیید نشده" : "Open access not confirmed")}</span>}
            </div>
            {work.abstract && <p>{work.abstract.slice(0, 700)}{work.abstract.length > 700 ? "…" : ""}</p>}
            {work.doi && <p className="intel-disclaimer">DOI: {work.doi}</p>}
          </article>)}
    <p className="intel-disclaimer" style={{ marginTop: 24 }}>
      {fa
        ? "این صفحه ابزار کشف منابع است، نه ارزیابی نقادانه کیفیت مقاله. وضعیت دسترسی آزاد، تعداد استناد و فراداده از سرویس‌های مبدأ دریافت می‌شوند و ممکن است با تأخیر به‌روزرسانی شوند."
        : "This is a discovery tool, not a critical appraisal of study quality. Open-access flags, citation counts and metadata are supplied by upstream indexes and may lag behind the publisher record."}
    </p>
  </main>;
}
