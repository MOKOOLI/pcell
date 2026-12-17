import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";
import { getPatentTrialEvidenceLinks, getPatentTrialCandidates } from "@/lib/intelligence";
import { isCgtRelevantText } from "@/lib/cgt-relevance.mjs";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  return localizedPageMetadata({
    lang,
    path: "/patents",
    titleFa: "هوشمندی پتنت‌های سلول‌درمانی و ژن‌درمانی | PCELL",
    titleEn: "Cell & Gene Therapy Patent Intelligence | PCELL",
    descriptionFa: "پایش پتنت‌های سلولی و ژنی، خانواده‌های اختراع، سازمان‌های متقاضی و ارتباط‌های صریح یا احتمالی با کارآزمایی‌های بالینی، همراه با پیوند به اسناد اصلی.",
    descriptionEn: "Monitor cell and gene therapy patents, patent families, applicants, and explicit or candidate links to clinical trials with direct source-document references.",
  });
}

type PatentRecord = {
  id: number;
  title_en: string;
  summary_en: string | null;
  original_url: string | null;
  source_name: string | null;
  external_id: string | null;
  published_at: string | null;
  company: string | null;
  tags: string[] | null;
};

async function getPatentRecords(query: string): Promise<{ records: PatentRecord[]; available: boolean }> {
  if (!process.env.DATABASE_URL) return { records: [], available: false };
  try {
    const sql = neon(process.env.DATABASE_URL);
    const needle = `%${query}%`;
    const rows = await sql`
      SELECT id,title_en,summary_en,original_url,source_name,external_id,published_at,company,tags
      FROM news_items
      WHERE status='published' AND source_type='patent'
        AND (${query}='' OR title_en ILIKE ${needle}
          OR COALESCE(summary_en,'') ILIKE ${needle}
          OR COALESCE(company,'') ILIKE ${needle}
          OR COALESCE(external_id,'') ILIKE ${needle})
      ORDER BY published_at DESC NULLS LAST, id DESC
      LIMIT 500
    `;
    const relevant = (rows as unknown as PatentRecord[]).filter((record) => isCgtRelevantText([record.title_en, record.summary_en || "", ...(record.tags || [])].join(" ")));
    return { records: relevant.slice(0, 200), available: true };
  } catch (error) {
    console.error("[PCELL] Patent intelligence query failed", error instanceof Error ? error.name : "UnknownError");
    return { records: [], available: false };
  }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  const title = fa ? "هوشمندی پتنت و فناوری سلول‌درمانی | PCELL" : "Cell & Gene Therapy Patent Intelligence | PCELL";
  const description = fa
    ? "پایش پتنت‌های مرتبط با سلول‌درمانی و ژن‌درمانی، منشأ رکوردها و ارجاع‌های صریح به شناسه کارآزمایی بالینی."
    : "Explore indexed cell and gene therapy patent records, source provenance and explicit patent-to-trial references.";
  return {
    title, description,
    alternates: { canonical: `/${lang}/patents`, languages: { fa: "/fa/patents", en: "/en/patents" } },
    openGraph: { type: "website", siteName: "PCELL", title, description, url: `https://gcelltherapy.ir/${lang}/patents`, locale: fa ? "fa_IR" : "en_US" },
  };
}

export default async function Patents({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const sp = await searchParams;
  const query = (sp.q || "").trim().slice(0, 120);
  const [{ records, available }, evidence, candidates] = await Promise.all([
    getPatentRecords(query),
    getPatentTrialEvidenceLinks(),
    getPatentTrialCandidates(),
  ]);
  const linksByPatent = new Map<number, typeof evidence.links>();
  for (const link of evidence.links) {
    const list = linksByPatent.get(link.patent_id) ?? [];
    list.push(link);
    linksByPatent.set(link.patent_id, list);
  }
  const linkedCount = new Set(evidence.links.map((link) => link.patent_id)).size;
  const candidatesByPatent = new Map<number, typeof candidates.links>();
  for (const candidate of candidates.links) {
    if (candidate.patent_id === null) continue;
    const list = candidatesByPatent.get(candidate.patent_id) ?? [];
    list.push(candidate);
    candidatesByPatent.set(candidate.patent_id, list);
  }
  const date = (value: string | null) => {
    if (!value) return fa ? "تاریخ ثبت نشده" : "Date not reported";
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" }).format(parsed);
  };
  const techTags = (tags: string[] | null) => (tags ?? []).filter((tag) => tag.startsWith("tech:"));

  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / PATENT & TECHNOLOGY INTELLIGENCE</p>
        <h1>{fa ? "هوشمندی پتنت و فناوری" : "Patent & Technology Intelligence"}</h1>
        <p className="intel-sub">{fa
          ? "رکوردهای پتنت ایندکس‌شده، منشأ داده و ارتباط‌های صریح با کارآزمایی‌ها؛ بدون تبدیل شباهت متنی به ادعای مالکیت یا رابطه بالینی."
          : "Indexed patent records, source provenance and explicit trial references—without treating text similarity as proof of ownership or clinical linkage."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/patents`}>{fa ? "English" : "فارسی"}</Link>
    </header>

    <form className="intel-search" action={`/${lang}/patents`} method="get">
      <label>{fa ? "جست‌وجوی عنوان، شرکت یا شناسه" : "Search title, company or identifier"}
        <input name="q" defaultValue={query} maxLength={120} placeholder={fa ? "مثلاً CAR-T، CD19، نام شرکت..." : "e.g. CAR-T, CD19, company name..."} />
      </label>
      <button type="submit">{fa ? "جست‌وجو" : "Search patents"}</button>
    </form>

    <section className="intel-stats">
      <div><span>{fa ? "رکوردهای نمایش‌داده‌شده" : "Patent records shown"}</span><strong>{records.length}</strong></div>
      <div><span>{fa ? "پتنت‌های دارای ارجاع صریح به مطالعه" : "Patents with explicit trial references"}</span><strong>{linkedCount}</strong></div>
      <div><span>{fa ? "ارتباط‌های احتمالی هدف+فناوری" : "Target + modality candidates"}</span><strong>{candidates.available ? String(candidates.links.length) + (candidates.truncated ? "+" : "") : "—"}</strong></div>
      <div><span>{fa ? "وضعیت پایگاه" : "Index status"}</span><strong>{available ? (fa ? "قابل خواندن" : "Available") : (fa ? "غیرقابل دسترس" : "Unavailable")}</strong></div>
    </section>

    <div className="intel-record" style={{ marginTop: 18 }}>
      <p className="intel-disclaimer">{fa
        ? "روش پیوند: فقط وقتی شناسه معتبر NCT به‌صورت صریح در عنوان، چکیده، URL یا شناسه خارجی رکورد پتنت وجود داشته باشد، پیوند به کارآزمایی ساخته می‌شود. این ارجاع به‌تنهایی اثبات نمی‌کند که پتنت در مطالعه استفاده شده یا مالکیت فناوری متعلق به حامی مطالعه است."
        : "Linking rule: a trial link is shown only when a valid NCT identifier is explicitly present in the patent title, abstract, URL or external identifier. This reference alone does not prove that the patented technology was used in the trial or that the sponsor owns the patent."}</p>
      <p className="intel-disclaimer">{fa
        ? "ارتباط احتمالی جدا از ارجاع صریح است: فقط اشتراک هم‌زمان یک هدف مولکولی شناخته‌شده و یک روش درمانی سلولی/ژنی را نشان می‌دهد. این تطبیق، استناد پتنت، مالکیت، مجوز یا استفاده واقعی فناوری در کارآزمایی را اثبات نمی‌کند."
        : "Potential matches are separate from explicit references. They require both a shared curated molecular target and a shared CGT modality. They do not prove patent citation, ownership, licensing or actual use of the technology in a trial."}</p>
      <p className="intel-disclaimer">{fa
        ? "پوشش USPTO و EPO به دسترسی API و اجرای موفق گردآورها وابسته است؛ فهرست خالی به معنی نبود پتنت در جهان نیست."
        : "USPTO and EPO coverage depends on API access and successful collector runs. An empty index does not mean no relevant patents exist."}</p>
    </div>

    <div className="intel-section-head" style={{ marginTop: 30 }}>
      <div><p className="eyebrow">INDEXED PATENT RECORDS</p><h2>{fa ? "رکوردهای پتنت" : "Indexed patent records"}</h2></div>
      <span>{records.length} {fa ? "رکورد" : "records"}</span>
    </div>
    {!available ? <div className="intel-empty">{fa ? "اتصال پایگاه داده در دسترس نیست؛ بعداً دوباره تلاش کنید." : "The patent index is currently unavailable. Please try again later."}</div>
      : records.length === 0 ? <div className="intel-empty">{fa ? "رکوردی برای این جست‌وجو یافت نشد. این نتیجه به معنی نبود پتنت مرتبط نیست." : "No indexed patent records matched this search. This does not establish that no relevant patents exist."}</div>
      : records.map((record) => {
        const links = linksByPatent.get(record.id) ?? [];
        return <article className="intel-record" key={record.id}>
          <div className="intel-record-meta">
            <span>{record.source_name || (fa ? "منبع گزارش نشده" : "Source not reported")}</span>
            <time>{date(record.published_at)}</time>
          </div>
          <h3>{record.original_url
            ? <a href={record.original_url} target="_blank" rel="noopener noreferrer">{record.title_en}</a>
            : record.title_en}</h3>
          {record.company && <p><b>{fa ? "سازمان/شرکت:" : "Organization / company:"}</b> {record.company}</p>}
          {record.external_id && <p className="feed-source">{fa ? "شناسه منبع:" : "Source identifier:"} {record.external_id}</p>}
          {record.summary_en && <p>{record.summary_en.slice(0, 900)}{record.summary_en.length > 900 ? "…" : ""}</p>}
          {techTags(record.tags).length > 0 && <div className="pipeline-meta">{techTags(record.tags).map((tag) => <span key={tag}>{tag.slice(5).replace(/-/g, " ")}</span>)}</div>}
          {(candidatesByPatent.get(record.id) ?? []).length > 0 && <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--bd)" }}>
            <b>{fa ? "ارتباط‌های احتمالی بر پایه هدف و روش درمانی" : "Potential matches by target and modality"}</b>
            {(candidatesByPatent.get(record.id) ?? []).map((candidate) => <p key={candidate.trial_id}>
              {candidate.trial_url
                ? <a href={candidate.trial_url} target="_blank" rel="noopener noreferrer">{candidate.trial_external_id || candidate.trial_title}</a>
                : candidate.trial_external_id || candidate.trial_title}
              <span className="feed-source"> · {fa ? "هدف:" : "Target:"} {candidate.shared_targets.join(", ")} · {fa ? "روش:" : "Modality:"} {candidate.shared_modalities.join(", ")}</span>
            </p>)}
            <p className="intel-disclaimer">{fa ? "این موارد صرفاً نامزدهای تطبیق شواهد هستند، نه ارتباط قطعی پتنت و کارآزمایی." : "These are evidence-matching candidates, not confirmed patent–trial relationships."}</p>
          </div>}
          {links.length > 0 && <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--bd)" }}>
            <b>{fa ? "ارجاع صریح به کارآزمایی" : "Explicit trial references"}</b>
            {links.map((link) => <p key={`${link.trial_id}-${link.evidence_value}`}>
              <Link href={`/${lang}/trial-intelligence?q=${encodeURIComponent(link.evidence_value)}`}>{link.evidence_value} — {link.trial_title}</Link>
              <span className="feed-source"> · {link.trial_phase || (fa ? "فاز گزارش نشده" : "Phase not reported")} · {link.trial_status || (fa ? "وضعیت گزارش نشده" : "Status not reported")}</span>
            </p>)}
            <p className="intel-disclaimer">{fa ? `شناسه از فیلد: ${links[0].evidence_field}` : `Identifier found in: ${links[0].evidence_field}`}</p>
          </div>}
        </article>;
      })}
  </main>;
}
