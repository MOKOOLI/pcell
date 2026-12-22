import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { unstable_cache } from "next/cache";
import { langs, Lang } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  return localizedPageMetadata({
    lang,
    path: "/investments",
    titleFa: "هوشمندی سرمایه‌گذاری سلول‌درمانی و ژن‌درمانی | PCELL",
    titleEn: "Cell & Gene Therapy Investment Intelligence | PCELL",
    descriptionFa: "رصد دورهای تأمین مالی، سرمایه‌گذاران نام‌برده‌شده، شرکت‌ها و معاملات صنعت سلول‌درمانی و ژن‌درمانی با پیوند به شواهد عمومی.",
    descriptionEn: "Explore cited financing rounds, named investors, company activity and market transactions across cell and gene therapy.",
  });
}

type Signal = {
  id: number;
  title_en: string;
  summary_en: string | null;
  original_url: string;
  source_name: string | null;
  published_at: string | null;
  company: string | null;
  tags: string[];
};
type Investor = {
  investor_name: string;
  lead_investor: boolean;
  mention_count: number;
  company_count: number;
  companies: string[];
  latest_activity: string | null;
  evidence: Array<{ title: string; url: string; company: string | null; source: string | null; published_at: string | null }>;
};
type Funder = {
  funder_name: string;
  record_count: number;
  latest_activity: string | null;
  evidence: Array<{ title: string; url: string; source: string | null; fetched_at: string | null }>;
};
type Company = {
  company: string;
  signal_count: number;
  investors: string[];
  latest_activity: string | null;
  evidence: Array<{ title: string; url: string; source: string | null; published_at: string | null }>;
};
type FundingDataRun = {
  status: string;
  records_seen: number;
  records_inserted: number;
  finished_at: string;
  error: string | null;
};

// Match the canonical Unicode-preserving slug used by the company directory and dossier route.
const companySlug = (name: string) => name.toLocaleLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

async function loadInvestmentData(query: string): Promise<{ signals: Signal[]; investors: Investor[]; funders: Funder[]; companies: Company[]; fundingDataRun: FundingDataRun | null }> {
  if (!process.env.DATABASE_URL) throw new Error("PCELL_INVESTMENT_DATABASE_UNAVAILABLE");
  try {
    const sql = neon(process.env.DATABASE_URL);
    const needle = `%${query}%`;
    const [signalsRaw, investorsRaw, companiesRaw, fundersRaw] = await Promise.all([
      sql`
        SELECT id,title_en,summary_en,original_url,source_name,published_at,company,tags
        FROM news_items
        WHERE status='published'
          AND (tags && ARRAY['investment-lead','event-type:financing','event-type:merger_acquisition','event-type:partnership','event-type:licensing']::text[]
            OR EXISTS (SELECT 1 FROM unnest(COALESCE(tags, ARRAY[]::text[])) tag WHERE tag LIKE 'investor-mention:%'))
          AND NOT (COALESCE(tags, ARRAY[]::text[]) @> ARRAY['event-type:grant-award']::text[])
          AND (
          COALESCE(news_items.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
          OR concat_ws(' ', news_items.title_en, news_items.summary_en,
            array_to_string(news_items.conditions, ' '), array_to_string(news_items.interventions, ' ')) ~*
            '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell|mesenchymal (stem|stromal) cell|hematopoietic stem cell|haematopoietic stem cell|induced pluripotent stem cell|regulatory t cell|dendritic cell vaccin|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|crispr|aav|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral gene delivery|base editing|prime editing|zinc finger nucleases?|talens?|سلول[\\s‌-]*درمانی|ژن[\\s‌-]*درمانی|ویرایش ژن|درمان ژنی)'
        )
          AND (${query}='' OR title_en ILIKE ${needle} OR COALESCE(company,'') ILIKE ${needle}
            OR COALESCE(summary_en,'') ILIKE ${needle}
            OR EXISTS (SELECT 1 FROM unnest(COALESCE(tags, ARRAY[]::text[])) tag WHERE tag ILIKE ${needle}))
        ORDER BY published_at DESC NULLS LAST LIMIT 100
      `,
      sql`
        WITH mentions AS (
          SELECT substring(tag FROM length('investor-mention:')+1) AS investor_name,
                 (n.tags @> ARRAY['lead-investor:' || substring(tag FROM length('investor-mention:')+1)]::text[]) AS lead_investor,
                 n.id,n.title_en,n.original_url,n.company,n.source_name,n.published_at
          FROM news_items n
          CROSS JOIN LATERAL unnest(COALESCE(n.tags, ARRAY[]::text[])) tag
          WHERE n.status='published' AND tag LIKE 'investor-mention:%'
            AND length(substring(tag FROM length('investor-mention:')+1))>1
            AND NOT (n.tags @> ARRAY['event-type:grant-award']::text[])
            AND (
          COALESCE(n.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
          OR concat_ws(' ', n.title_en, n.summary_en,
            array_to_string(n.conditions, ' '), array_to_string(n.interventions, ' ')) ~*
            '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell|mesenchymal (stem|stromal) cell|hematopoietic stem cell|haematopoietic stem cell|induced pluripotent stem cell|regulatory t cell|dendritic cell vaccin|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|crispr|aav|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral gene delivery|base editing|prime editing|zinc finger nucleases?|talens?|سلول[\\s‌-]*درمانی|ژن[\\s‌-]*درمانی|ویرایش ژن|درمان ژنی)'
        )
            AND (${query}='' OR substring(tag FROM length('investor-mention:')+1) ILIKE ${needle}
              OR COALESCE(n.company,'') ILIKE ${needle} OR n.title_en ILIKE ${needle})
        )
        SELECT investor_name,BOOL_OR(lead_investor) AS lead_investor,
          COUNT(DISTINCT id)::int AS mention_count,
          COUNT(DISTINCT company)::int AS company_count,
          COALESCE(ARRAY_AGG(DISTINCT company) FILTER (WHERE company IS NOT NULL),ARRAY[]::text[]) AS companies,
          MAX(published_at)::text AS latest_activity,
          COALESCE(JSONB_AGG(DISTINCT JSONB_BUILD_OBJECT('title',title_en,'url',original_url,'company',company,'source',source_name,'published_at',published_at))
            FILTER (WHERE original_url IS NOT NULL),'[]'::jsonb) AS evidence
        FROM mentions GROUP BY investor_name
        ORDER BY COUNT(DISTINCT id) DESC, investor_name ASC LIMIT 24
      `,
      sql`
        SELECT company,COUNT(DISTINCT id)::int AS signal_count,
          COALESCE(ARRAY_AGG(DISTINCT substring(tag FROM length('investor-mention:')+1))
            FILTER (WHERE tag LIKE 'investor-mention:%'),ARRAY[]::text[]) AS investors,
          MAX(published_at)::text AS latest_activity,
          COALESCE(JSONB_AGG(DISTINCT JSONB_BUILD_OBJECT('title',title_en,'url',original_url,'source',source_name,'published_at',published_at))
            FILTER (WHERE original_url IS NOT NULL),'[]'::jsonb) AS evidence
        FROM news_items n
        LEFT JOIN LATERAL unnest(COALESCE(n.tags, ARRAY[]::text[])) tag ON TRUE
        WHERE n.status='published' AND company IS NOT NULL AND company<>''
          AND (tags && ARRAY['investment-lead','event-type:financing','event-type:merger_acquisition','event-type:partnership','event-type:licensing']::text[]
            OR tag LIKE 'investor-mention:%')
          AND NOT (tags @> ARRAY['event-type:grant-award']::text[])
          AND (
          COALESCE(n.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
          OR concat_ws(' ', n.title_en, n.summary_en,
            array_to_string(n.conditions, ' '), array_to_string(n.interventions, ' ')) ~*
            '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell|mesenchymal (stem|stromal) cell|hematopoietic stem cell|haematopoietic stem cell|induced pluripotent stem cell|regulatory t cell|dendritic cell vaccin|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|crispr|aav|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral gene delivery|base editing|prime editing|zinc finger nucleases?|talens?|سلول[\\s‌-]*درمانی|ژن[\\s‌-]*درمانی|ویرایش ژن|درمان ژنی)'
        )
          AND (${query}='' OR company ILIKE ${needle} OR title_en ILIKE ${needle})
        GROUP BY company ORDER BY COUNT(DISTINCT id) DESC, company ASC LIMIT 24
      `,
      sql`
        WITH mentions AS (
          SELECT substring(tag FROM length('funder-mention:')+1) AS funder_name,
                 n.id,n.title_en,n.original_url,n.source_name,n.fetched_at
          FROM news_items n
          CROSS JOIN LATERAL unnest(COALESCE(n.tags, ARRAY[]::text[])) tag
          WHERE n.status='published'
            AND n.tags @> ARRAY['funding-award']::text[]
            AND tag LIKE 'funder-mention:%'
            AND length(substring(tag FROM length('funder-mention:')+1))>1
          UNION
          SELECT CASE
                   WHEN n.source_name ILIKE '%CORDIS%' THEN 'European Commission'
                   WHEN n.source_name ILIKE '%NIH RePORTER%' THEN 'National Institutes of Health'
                 END AS funder_name,
                 n.id,n.title_en,n.original_url,n.source_name,n.fetched_at
          FROM news_items n
          WHERE n.status='published'
            AND (
              (n.source_name ILIKE '%CORDIS%' AND n.tags @> ARRAY['eu-funded-research']::text[])
              OR
              (n.source_name ILIKE '%NIH RePORTER%' AND n.tags @> ARRAY['awarded-research-funding']::text[])
            )
            AND concat_ws(' ', n.title_en, n.summary_en) ~* '(cell[- ]based therap|cell therap|cellular therap|adoptive cell therap|car[ -]?t|tcr[ -]?t|tumou?r infiltrating lymphocyte|natural killer cell therap|mesenchymal (stem|stromal) cell therap|hematopoietic stem cell transplant|haematopoietic stem cell transplant|stem cell transplantation for (the )?treatment|dendritic cell vaccin|gene[- ]therap|genetic medicine|gene transfer therap|gene replacement therap|aav[- ](vector[- ])?gene therap|lentiviral vector gene therap|crispr.{0,80}(therap|treat)|(?:therap|treat).{0,80}crispr|gene editing.{0,80}(therap|treat|correct)|(?:therap|treat|correct).{0,80}gene editing|genome editing.{0,80}(therap|treat|correct)|(?:therap|treat|correct).{0,80}genome editing)'
        )
        SELECT funder_name,COUNT(DISTINCT id)::int AS record_count,
          MAX(fetched_at)::text AS latest_activity,
          COALESCE(JSONB_AGG(DISTINCT JSONB_BUILD_OBJECT(
            'title',title_en,'url',original_url,'source',source_name,'fetched_at',fetched_at
          )) FILTER (WHERE original_url IS NOT NULL),'[]'::jsonb) AS evidence
        FROM mentions
        WHERE funder_name IS NOT NULL
          AND (${query}='' OR funder_name ILIKE ${needle}
            OR title_en ILIKE ${needle} OR COALESCE(source_name,'') ILIKE ${needle})
        GROUP BY funder_name
        ORDER BY COUNT(DISTINCT id) DESC,funder_name ASC
        LIMIT 24
      `,
    ]);
    const signals = signalsRaw as unknown as Signal[];
    const investors = investorsRaw as unknown as Investor[];
    const funders = fundersRaw as unknown as Funder[];
    const companies = companiesRaw as unknown as Company[];
    const runTable = await sql`SELECT to_regclass('public.provider_runs') IS NOT NULL AS available`;
    const fundingDataRun = runTable[0]?.available
      ? ((await sql`
          SELECT status, records_seen, records_inserted, finished_at::text, error
          FROM provider_runs
          WHERE provider = 'FundingData'
          ORDER BY finished_at DESC
          LIMIT 1
        `) as FundingDataRun[])[0] ?? null
      : null;
    return { signals, investors, funders, companies, fundingDataRun };
  } catch (error) {
    throw error;
  }
}

const cachedInvestmentData = unstable_cache(
  async (query: string) => loadInvestmentData(query),
  ["pcell-investment-intelligence-v1"],
  { revalidate: 120 },
);

async function getInvestmentData(query: string): Promise<{ available: boolean; signals: Signal[]; investors: Investor[]; funders: Funder[]; companies: Company[]; fundingDataRun: FundingDataRun | null }> {
  try {
    return { ...(await cachedInvestmentData(query.trim().slice(0, 160))), available: true };
  } catch {
    return { available: false, signals: [], investors: [], funders: [], companies: [], fundingDataRun: null };
  }
}

export default async function Investments({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const sp = await searchParams;
  const query = (sp.q || "").trim().slice(0, 120);
  const { available, signals, investors, funders, companies, fundingDataRun } = await getInvestmentData(query);
  const date = (value: string | null) => value
    ? new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" }).format(new Date(value))
    : null;
  const readiness = !available
    ? (fa ? "داده‌ها موقتاً در دسترس نیستند" : "Data temporarily unavailable")
    : fundingDataRun
    ? fundingDataRun.status === "success"
      ? (fa ? "آخرین اجرای ثبت‌شده موفق" : "Latest recorded collector run succeeded")
      : (fa ? "آخرین اجرای ثبت‌شده ناموفق" : "Latest recorded collector run failed")
    : (fa ? "هنوز اجرای ثبت‌شده‌ای وجود ندارد" : "No FundingData collector attempt recorded");

  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / CAPITAL & DEAL RADAR</p>
        <h1>{fa ? "هوشمندی سرمایه‌گذاری و تأمین مالی" : "Investment & Financing Intelligence"}</h1>
        <p className="intel-sub">{fa
          ? "ردیابی شرکت‌های فعال، دورهای تأمین مالی، سرمایه‌گذاران نام‌برده‌شده و معاملات صنعت درمان‌های سلولی و ژنی؛ با پیوند به شواهد منتشرشده."
          : "Track cell and gene therapy companies, financing rounds, named investors and market transactions with links to cited evidence."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/investments`}>{fa ? "English" : "فارسی"}</Link>
    </header>

    {!available && <section className="intel-record" role="status" aria-live="polite" style={{ marginTop: 18, borderColor: "var(--danger, #b45309)" }}>
      <h2>{fa ? "داده‌های سرمایه‌گذاری فعلاً قابل بارگذاری نیستند" : "Investment data is temporarily unavailable"}</h2>
      <p>{fa
        ? "این وضعیت به معنی صفر بودن سرمایه‌گذاران یا معاملات نیست؛ پایگاه داده پاسخ نداده یا دسترسی آن موقتاً برقرار نیست. لطفاً بعداً دوباره تلاش کنید."
        : "This does not mean there are zero investors or deals. The database could not be queried, so the empty lists below are not a valid zero-result signal. Please retry later."}</p>
    </section>}

    <section className="intel-record" style={{marginTop:18,display:"flex",justifyContent:"space-between",alignItems:"center",gap:16,flexWrap:"wrap"}}>
      <div><h2>{fa ? "پروژه سلولی یا ژن‌درمانی برای جذب سرمایه دارید؟" : "Have a cell or gene therapy project seeking investment?"}</h2><p>{fa ? "پروپوزال پروژه، مرحله توسعه، نیاز مالی و راه ارتباطی عمومی را برای بررسی PCELL ثبت کنید." : "Submit your project, development stage, funding target and public contact route for PCELL review."}</p></div>
      <Link className="intel-lang" href={`/${lang}/opportunities#submit-opportunity`}>{fa ? "ثبت طرح سرمایه‌پذیر ↗" : "Submit an investable project ↗"}</Link>
    </section>
    <form className="intel-search" action={`/${lang}/investments`} method="get">
      <label>{fa ? "جست‌وجوی شرکت، سرمایه‌گذار یا رویداد" : "Search company, investor or event"}
        <input name="q" defaultValue={query} placeholder={fa ? "مثلاً CAR-T، Novartis، Series A" : "e.g. CAR-T, Novartis, Series A"} />
      </label>
      <button type="submit">{fa ? "جست‌وجو" : "Search"}</button>
    </form>

    <div className="feed-filters" aria-label={fa ? "جست‌وجوی سریع حوزه‌ها" : "Quick focus filters"}>
      {[["CAR-T","CAR-T"],["gene therapy",fa ? "ژن‌درمانی" : "Gene therapy"],["stem cell",fa ? "سلول بنیادی" : "Stem cell"],["Series A","Series A"],["grant",fa ? "گرنت" : "Grants"],["acquisition",fa ? "ادغام و تملک" : "M&A"]].map(([value,label]) => <Link key={value} className={query.toLowerCase()===value.toLowerCase()?"filter-active":""} href={`/${lang}/investments?q=${encodeURIComponent(value)}`}>{label}</Link>)}
      <Link href={`/${lang}/investments`}>{fa ? "پاک‌کردن فیلتر" : "Clear filter"}</Link>
    </div>

    <section className="intel-stats">
      <div><span>{fa ? "سرنخ‌های مالی و معاملاتی" : "Financing & deal signals"}</span><strong>{available ? signals.length : "—"}</strong></div>
      <div><span>{fa ? "سرمایه‌گذاران شناسایی‌شده" : "Named investors"}</span><strong>{available ? investors.length : "—"}</strong></div>
      <div><span>{fa ? "شرکت‌های دارای سیگنال" : "Companies with signals"}</span><strong>{available ? companies.length : "—"}</strong></div>
      <div><span>{fa ? "وضعیت داده" : "Data readiness"}</span><strong>{readiness}</strong></div>
    </section>

    <section className="intel-record" style={{ marginTop: 18 }}>
      <div className="intel-record-meta">
        <b>{fa ? "سلامت اجرای گردآورنده FundingData" : "FundingData collector health"}</b>
        <span>{readiness}</span>
      </div>
      {fundingDataRun ? <>
        <div className="pipeline-meta">
          <span><b>{fa ? "آخرین تلاش ثبت‌شده:" : "Latest recorded attempt:"}</b> {date(fundingDataRun.finished_at)}</span>
          <span><b>{fa ? "وضعیت:" : "Status:"}</b> {fundingDataRun.status === "success" ? (fa ? "موفق" : "Success") : (fa ? "ناموفق" : "Failed")}</span>
          <span><b>{fa ? "رکوردهای دریافتی در این درخواست:" : "Records seen in this request:"}</b> {fundingDataRun.records_seen}</span>
          <span><b>{fa ? "رکوردهای تازه درج‌شده:" : "New records inserted:"}</b> {fundingDataRun.records_inserted}</span>
        </div>
        {fundingDataRun.status !== "success" && <p className="intel-disclaimer">{fa
          ? "درخواست اخیر با خطا پایان یافته است؛ برای جزئیات فنی، گزارش اجرای GitHub Actions را بررسی کنید."
          : "The latest request failed; consult the GitHub Actions run log for technical details."}</p>}
      </> : <p className="intel-sub">{!available
        ? (fa ? "به دلیل در دسترس نبودن پایگاه داده، وضعیت اجرای گردآورنده نیز قابل بررسی نیست." : "Collector health cannot be checked while the database is unavailable.")
        : (fa
          ? "هنوز تلاش API برای FundingData در جدول سلامت ثبت نشده است. وجود کلید به‌تنهایی اتصال موفق را ثابت نمی‌کند."
          : "No FundingData API attempt is recorded yet. A configured key alone does not prove a successful connection.")}</p>}
      <p className="intel-disclaimer">{fa
        ? "این وضعیت فقط آخرین اجرای ثبت‌شدهٔ گردآورنده را نشان می‌دهد، نه تضمین کامل بودن همه دورهای تأمین مالی. کلید API در محیط اجرای گردآورنده نگهداری می‌شود و برای وب‌سایت عمومی لازم نیست؛ سوابق FundingData باید با اطلاعیه ناشر اصلی تطبیق داده شوند."
        : "This reports only the latest recorded collector run, not completeness of all financing rounds. The API key belongs in the collector environment, not the public web runtime; FundingData records should be checked against the original publisher announcement."}</p>
    </section>

    <div className="intel-section-head" style={{ marginTop: 32 }}>
      <div><p className="eyebrow">RESEARCH FUNDERS · AWARDED GRANTS & EU PROJECTS</p><h2>{fa ? "نهادهای تأمین مالی و پروژه‌های پژوهشی تأمین‌شده" : "Research funders & funded projects"}</h2></div>
    </div>
    <p className="intel-sub">{fa
      ? "این بخش پروژه‌های تأمین‌مالی‌شده اتحادیه اروپا، گرنت‌های اعطاشده NIH و شواهد دارای نام تأمین‌کننده مالی را نمایش می‌دهد؛ این رکوردها فراخوان باز یا فرصت درخواست فعال نیستند و به منبع اصلی پیوند دارند."
      : "This section lists EU-funded research projects, NIH awarded research projects and cited funder evidence. These are not open calls or active application opportunities; each item links to its original source record."}</p>
    {!available
      ? <div className="intel-empty">{fa ? "اطلاعات تأمین‌کنندگان مالی موقتاً در دسترس نیست." : "Funder data is temporarily unavailable."}</div>
      : funders.length === 0
      ? <div className="intel-empty">{fa ? "هنوز رکورد پروژه تأمین‌شده یا گرنت اعطاشده مرتبط با CGT در منابع متصل پیدا نشده است." : "No CGT-relevant funded-project or awarded-grant records are currently indexed from the connected sources."}</div>
      : <div className="trial-intel-grid">{funders.map((funder) => <article className="intel-record" key={funder.funder_name}>
          <div className="intel-record-meta"><span>{fa ? "تأمین‌کننده مالی پژوهش" : "Research funder"}</span><span>{funder.record_count} {fa ? "رکورد تأمین مالی" : "funding records"}</span></div>
          <h3>{funder.funder_name}</h3>
          {funder.latest_activity && <p className="feed-source">{fa ? "آخرین دریافت/به‌روزرسانی رکورد: " : "Latest record refresh: "}{date(funder.latest_activity)}</p>}
          {funder.evidence.slice(0, 3).map((item, index) => <p key={index}><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title || (fa ? "رکورد پروژه/گرنت" : "Project / award record")} ↗</a>{item.source ? <span className="feed-source"> · {item.source}</span> : null}</p>)}
        </article>)}</div>}

    <div className="intel-section-head">
      <div><p className="eyebrow">INVESTOR DIRECTORY</p><h2>{fa ? "سرمایه‌گذاران فعال در رکوردهای موجود" : "Investors in indexed records"}</h2></div>
    </div>
    {!available
      ? <div className="intel-empty">{fa ? "فهرست سرمایه‌گذاران تا زمان بازیابی اتصال قابل ارزیابی نیست." : "The investor directory cannot be evaluated until the connection is restored."}</div>
      : investors.length === 0
      ? <div className="intel-empty">{fa ? "نام سرمایه‌گذاری در رکوردهای فعلی پیدا نشد. پس از همگام‌سازی FundingData یا ثبت شواهد جدید، این فهرست تکمیل می‌شود." : "No investor names were found in the current indexed records. This directory grows after FundingData syncs or new cited evidence is collected."}</div>
      : <div className="trial-intel-grid">{investors.map((investor) => <article className="intel-record" key={investor.investor_name}>
          <div className="intel-record-meta"><span>{investor.lead_investor ? (fa ? "سرمایه‌گذار پیشرو در دور تأمین مالی" : "Lead investor in cited financing") : (fa ? "سرمایه‌گذار نام‌برده‌شده" : "Named investor")}</span><span>{investor.mention_count} {fa ? "شاهد" : "mentions"}</span></div>
          <h3><Link href={`/${lang}/investors/${investor.investor_name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`}>{investor.investor_name}</Link></h3>
          <div className="pipeline-meta">
            <span><b>{fa ? "شرکت‌ها:" : "Companies:"}</b> {investor.company_count}</span>
            {investor.latest_activity && <span><b>{fa ? "آخرین مشاهده:" : "Last observed:"}</b> {date(investor.latest_activity)}</span>}
          </div>
          {investor.companies.length > 0 && <p>{investor.companies.slice(0, 6).join(" · ")}</p>}
          {investor.evidence.slice(0, 2).map((item, index) => <p key={index}><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a></p>)}
        </article>)}</div>}

    <div className="intel-section-head" style={{ marginTop: 32 }}>
      <div><p className="eyebrow">COMPANY FINANCING MAP</p><h2>{fa ? "شرکت‌های دارای سابقه تأمین مالی یا معامله" : "Companies with financing or deal evidence"}</h2></div>
    </div>
    {!available
      ? <div className="intel-empty">{fa ? "اطلاعات شرکت‌ها تا زمان بازیابی اتصال قابل ارزیابی نیست." : "Company data cannot be evaluated until the connection is restored."}</div>
      : companies.length === 0
      ? <div className="intel-empty">{fa ? "شرکتی در رکوردهای فعلی ثبت نشده است." : "No companies are present in the current indexed records."}</div>
      : <div className="trial-intel-grid">{companies.map((company) => <article className="intel-record" key={company.company}>
          <div className="intel-record-meta"><span>{fa ? "شرکت" : "Company"}</span><span>{company.signal_count} {fa ? "سیگنال" : "signals"}</span></div>
          <h3><Link href={`/${lang}/companies/${encodeURIComponent(companySlug(company.company))}`}>{company.company}</Link></h3>
          {company.latest_activity && <p>{fa ? "آخرین مشاهده: " : "Last observed: "}{date(company.latest_activity)}</p>}
          {company.investors.length > 0 && <p><b>{fa ? "سرمایه‌گذاران ثبت‌شده:" : "Named investors:"}</b> {company.investors.slice(0, 8).join(" · ")}</p>}
          {company.evidence.slice(0, 2).map((item, index) => <p key={index}><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a></p>)}
        </article>)}</div>}

    <div className="intel-section-head" style={{ marginTop: 32 }}>
      <div><p className="eyebrow">FUNDING · M&A · PARTNERSHIPS</p><h2>{fa ? "آخرین سیگنال‌های تأمین مالی و معاملات" : "Latest financing and deal signals"}</h2></div>
    </div>
    {!available
      ? <div className="intel-empty">{fa ? "سیگنال‌های مالی تا زمان بازیابی اتصال قابل ارزیابی نیستند." : "Financing signals cannot be evaluated until the connection is restored."}</div>
      : signals.length === 0
      ? <div className="intel-empty">{fa ? "هنوز سیگنال منطبق با جست‌وجو ثبت نشده است." : "No signals match this search yet."}</div>
      : signals.map((r) => <article className="intel-record" key={r.id}>
          <div className="intel-record-meta"><span>{r.source_name || "Discovery feed"}</span>{r.published_at && <time>{date(r.published_at)}</time>}</div>
          <h3><a href={r.original_url} target="_blank" rel="noopener noreferrer">{r.title_en}</a></h3>
          {r.company && <p><b>{fa ? "شرکت:" : "Company:"}</b> {r.company}</p>}
          {r.summary_en && <p>{r.summary_en.slice(0, 650)}{r.summary_en.length > 650 ? "…" : ""}</p>}
          <div className="pipeline-meta">{(r.tags || []).filter((tag) => /^(event-type:|event-class:|financing-stage:|financing-instrument:|financing-sector:|company-geo:|tech:|investor-mention:|funder-mention:|funder-id:|funder-award-id:|award-id:)/.test(tag)).slice(0, 10).map((tag) => { const [key, ...rest] = tag.split(":"); const value = rest.join(":"); const labels: Record<string,string> = { "event-type": fa ? "نوع رویداد" : "Event", "event-class": fa ? "طبقه رویداد" : "Class", "financing-stage": fa ? "مرحله" : "Stage", "financing-instrument": fa ? "ابزار" : "Instrument", "financing-sector": fa ? "بخش" : "Sector", "company-geo": fa ? "جغرافیا" : "Geography", "tech": fa ? "فناوری" : "Technology", "investor-mention": fa ? "سرمایه‌گذار نام‌برده" : "Named investor" }; return <span key={tag}><b>{labels[key] || key}:</b> {value}</span>; })}</div>
        </article>)}

    <p className="intel-disclaimer">{fa
      ? "این دایرکتوری از نام‌هایی ساخته شده که در رکوردهای عمومی دارای منبع ذکر شده‌اند؛ تعداد اشاره‌ها معادل تعداد سرمایه‌گذاری قطعی نیست. مبالغ و مراحل تأمین مالی باید در اطلاعیه رسمی شرکت یا پرونده قانونی بررسی شوند. داده‌های FundingData تجمیعی‌اند و منبع اصلی هر رکورد در پیوند شواهد نمایش داده می‌شود."
      : "This directory is built from names appearing in cited public records; mention counts are not confirmed deal counts. Funding amounts and stages should be checked against company announcements or regulatory filings. FundingData is an aggregator, and each record links to its cited source."}</p>
  </main>;
}
