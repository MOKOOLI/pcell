import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { langs, Lang } from "@/lib/i18n";
import TrialPublicationLinks from "@/components/TrialPublicationLinks";

export const revalidate = 3600;

type CrossrefWork = {
  DOI?: string;
  title?: string[];
  author?: { given?: string; family?: string; name?: string }[];
  published?: { "date-parts"?: number[][] };
  "published-print"?: { "date-parts"?: number[][] };
  "published-online"?: { "date-parts"?: number[][] };
  "container-title"?: string[];
  publisher?: string;
  type?: string;
  abstract?: string;
  URL?: string;
  "is-referenced-by-count"?: number;
  subject?: string[];
  link?: { URL?: string; "content-type"?: string }[];
};
type EuropePmcWork = {
  title?: string;
  authorString?: string;
  journalTitle?: string;
  firstPublicationDate?: string;
  abstractText?: string;
  pmid?: string;
  pmcid?: string;
  isOpenAccess?: string;
  citedByCount?: number;
  pubTypeList?: { pubType?: string[] | string };
};
type Study = {
  doi: string;
  title: string;
  authors: string[];
  journal: string | null;
  publisher: string | null;
  date: string | null;
  year: number | null;
  abstract: string | null;
  type: string | null;
  subjects: string[];
  citations: number | null;
  pmid: string | null;
  pmcid: string | null;
  openAccess: boolean | null;
  sourceUrl: string;
};

function clean(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const result = value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return result || null;
}
function dateFromParts(parts?: number[][]): string | null {
  const values = parts?.[0];
  if (!values?.[0]) return null;
  return values.map((value, index) => String(value).padStart(index === 0 ? 4 : 2, "0")).join("-");
}
function normalizeDoi(value: string): string | null {
  const doi = value.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").trim();
  return /^10\.\d{4,9}\/\S+$/i.test(doi) && !/[<>\s]/.test(doi) ? doi : null;
}
async function getStudy(doiInput: string): Promise<Study | null> {
  const doi = normalizeDoi(doiInput);
  if (!doi) return null;
  const [crossrefResult, epmcResult] = await Promise.allSettled([
    fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, {
      headers: { Accept: "application/json", "User-Agent": "PCELL-Global-Cell-Therapy-Intelligence/1.0" },
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 3600 },
    }).then(async (response) => {
      if (!response.ok) throw new Error(`Crossref HTTP ${response.status}`);
      return (await response.json()) as { message?: CrossrefWork };
    }),
    fetch(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:${encodeURIComponent(doi)}&format=json&resultType=core&pageSize=1`, {
      headers: { Accept: "application/json", "User-Agent": "PCELL-Global-Cell-Therapy-Intelligence/1.0" },
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 3600 },
    }).then(async (response) => {
      if (!response.ok) throw new Error(`Europe PMC HTTP ${response.status}`);
      return (await response.json()) as { resultList?: { result?: EuropePmcWork[] } };
    }),
  ]);
  const cr = crossrefResult.status === "fulfilled" ? crossrefResult.value.message : undefined;
  const epmc = epmcResult.status === "fulfilled" ? epmcResult.value.resultList?.result?.[0] : undefined;
  const title = clean(cr?.title?.[0]) || clean(epmc?.title);
  if (!title) return null;
  const date = dateFromParts(cr?.["published-online"]?.["date-parts"])
    || dateFromParts(cr?.published?.["date-parts"])
    || dateFromParts(cr?.["published-print"]?.["date-parts"])
    || clean(epmc?.firstPublicationDate);
  const authorNames = (cr?.author ?? []).map((author) =>
    clean(author.name) || [author.given, author.family].map((part) => clean(part)).filter(Boolean).join(" ")
  ).filter(Boolean) as string[];
  const authors = authorNames.length
    ? authorNames
    : (epmc?.authorString || "").split(",").map((name) => name.trim()).filter(Boolean);
  return {
    doi,
    title,
    authors: authors.slice(0, 40),
    journal: clean(cr?.["container-title"]?.[0]) || clean(epmc?.journalTitle),
    publisher: clean(cr?.publisher),
    date,
    year: date && /^\d{4}/.test(date) ? Number(date.slice(0, 4)) : null,
    abstract: clean(cr?.abstract) || clean(epmc?.abstractText),
    type: clean(cr?.type) || null,
    subjects: (cr?.subject ?? []).map((subject) => clean(subject)).filter(Boolean) as string[],
    citations: typeof cr?.["is-referenced-by-count"] === "number" ? cr["is-referenced-by-count"] : typeof epmc?.citedByCount === "number" ? epmc.citedByCount : null,
    pmid: clean(epmc?.pmid),
    pmcid: clean(epmc?.pmcid),
    openAccess: epmc?.isOpenAccess === "Y" ? true : epmc?.isOpenAccess === "N" ? false : null,
    sourceUrl: cr?.URL || `https://doi.org/${doi}`,
  };
}

type PageProps = { params: Promise<{ lang: string; doi: string[] }> };
async function resolveStudy(params: PageProps["params"]) {
  const { lang, doi: doiParts } = await params;
  if (!langs.includes(lang as Lang) || !Array.isArray(doiParts)) notFound();
  const study = await getStudy(doiParts.join("/"));
  if (!study) notFound();
  return { lang, study, fa: lang === "fa" };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  try {
    const { lang, study } = await resolveStudy(params);
    const description = (study.abstract || `Bibliographic record and source metadata for ${study.title}.`).slice(0, 300);
    const canonical = `/${lang}/literature/doi/${study.doi.split("/").map(encodeURIComponent).join("/")}`;
    return {
      title: `${study.title} | PCELL Scientific Evidence`,
      description,
      alternates: { canonical },
      openGraph: { title: study.title, description, type: "article", url: canonical },
      twitter: { card: "summary", title: study.title, description },
    };
  } catch {
    return { title: "Scientific study | PCELL" };
  }
}

export default async function LiteratureStudyPage({ params }: PageProps) {
  const { lang, study, fa } = await resolveStudy(params);
  const locale = fa ? "fa-IR" : "en-US";
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "ScholarlyArticle",
    headline: study.title,
    identifier: { "@type": "PropertyValue", propertyID: "DOI", value: study.doi },
    datePublished: study.date || undefined,
    author: study.authors.map((name) => ({ "@type": "Person", name })),
    isPartOf: study.journal ? { "@type": "Periodical", name: study.journal } : undefined,
    url: `https://doi.org/${study.doi}`,
    abstract: study.abstract || undefined,
  };
  const jsonLd = JSON.stringify(articleJsonLd).replace(/</g, "\\u003c");
  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}/literature`}>← {fa ? "بازگشت به جست‌وجوی مقالات" : "Back to literature search"}</Link>
        <p className="eyebrow">PCELL / SCHOLARLY ARTICLE</p>
        <h1>{fa ? "جزئیات رکورد علمی" : "Scientific study record"}</h1>
        <p className="intel-sub">{fa ? "فراداده گردآوری‌شده از نمایه‌های علمی؛ برای بررسی مقاله به منبع اصلی مراجعه کنید." : "Bibliographic metadata aggregated from scholarly indexes. Consult the publisher or source record for the authoritative version."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/literature/doi/${study.doi.split("/").map(encodeURIComponent).join("/")}`}>{fa ? "English" : "فارسی"}</Link>
    </header>
    <article className="intel-record">
      <div className="intel-record-meta">
        <span>{study.type || (fa ? "مقاله علمی" : "Scholarly work")}</span>
        {study.year && <time>{new Intl.NumberFormat(locale).format(study.year)}</time>}
      </div>
      <h2>{study.title}</h2>
      {study.authors.length > 0 && <p><b>{fa ? "نویسندگان:" : "Authors:"}</b> {study.authors.join(", ")}</p>}
      {study.journal && <p><b>{fa ? "مجله:" : "Journal:"}</b> {study.journal}</p>}
      {study.publisher && <p><b>{fa ? "ناشر:" : "Publisher:"}</b> {study.publisher}</p>}
      {study.date && <p><b>{fa ? "تاریخ انتشار:" : "Publication date:"}</b> {study.date}</p>}
      <div className="pipeline-meta">
        {study.citations !== null && <span><b>{fa ? "استنادهای ثبت‌شده:" : "Indexed citations:"}</b> {study.citations}</span>}
        {study.openAccess !== null && <span>{study.openAccess ? (fa ? "دسترسی آزاد: بله" : "Open access: yes") : (fa ? "دسترسی آزاد تأیید نشده" : "Open access: not confirmed")}</span>}
        {study.pmid && <span>PMID: {study.pmid}</span>}
        {study.pmcid && <span>PMCID: {study.pmcid}</span>}
      </div>
      <p className="intel-disclaimer">DOI: {study.doi}</p>
      {study.subjects.length > 0 && <p><b>{fa ? "موضوعات نمایه‌شده:" : "Indexed subjects:"}</b> {study.subjects.join(" · ")}</p>}
      {study.abstract && <section><h3>{fa ? "چکیده" : "Abstract"}</h3><p>{study.abstract}</p></section>}
      <p><a href={study.sourceUrl} target="_blank" rel="noopener noreferrer">{fa ? "مشاهده رکورد ناشر / DOI" : "Open publisher / DOI record"} ↗</a></p>
    </article>
    <TrialPublicationLinks pmid={study.pmid} doi={study.doi} lang={lang} />
    <p className="intel-disclaimer" style={{ marginTop: 24 }}>
      {fa
        ? "تعداد استناد، وضعیت دسترسی آزاد و فراداده از نمایه‌های ثالث دریافت می‌شوند و ممکن است با تأخیر یا اختلاف همراه باشند. این صفحه ارزیابی کیفیت روش‌شناختی، سطح شواهد بالینی یا توصیه درمانی ارائه نمی‌کند."
        : "Citation counts, open-access status and bibliographic metadata come from third-party indexes and may be delayed or inconsistent. This page does not appraise methodological quality, clinical evidence strength or provide treatment recommendations."}
    </p>
  </main>;
}
