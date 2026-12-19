import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";

export const dynamic = "force-dynamic";

type InvestorEvidence = {
  title: string;
  url: string;
  company: string | null;
  source: string | null;
  published_at: string | null;
  summary: string | null;
};

type InvestorProfile = {
  investor_name: string;
  mention_count: number;
  lead_investor_record_count: number;
  lead_investor: boolean;
  company_count: number;
  companies: string[];
  latest_activity: string | null;
  evidence: InvestorEvidence[];
};

function slugifyInvestor(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function getInvestorProfile(slug: string): Promise<InvestorProfile | null> {
  if (!process.env.DATABASE_URL) return null;
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      WITH mentions AS (
        SELECT
          substring(tag FROM length('investor-mention:') + 1) AS investor_name,
          n.id, n.title_en, n.summary_en, n.original_url, n.company,
          n.source_name, n.published_at,
          (n.tags @> ARRAY['lead-investor:' || substring(tag FROM length('investor-mention:') + 1)]::text[]) AS lead_investor
        FROM news_items n
        CROSS JOIN LATERAL unnest(COALESCE(n.tags, ARRAY[]::text[])) AS tag
        WHERE n.status = 'published'
          AND tag LIKE 'investor-mention:%'
          AND (
          COALESCE(n.tags, ARRAY[]::text[]) && ARRAY['tech:car-t','tech:tcr-t','tech:til','tech:nk','tech:nkt','tech:msc','tech:ipsc','tech:hsc','tech:hspc','tech:treg','tech:gamma-delta-t','tech:dendritic-cell','tech:gene-modified-cell','tech:cell-manufacturing','tech:gene-therapy','tech:aav-vector','tech:lentiviral-vector','tech:retroviral-vector','tech:adenoviral-vector','tech:non-viral-delivery','tech:crispr','tech:base-editing','tech:prime-editing','tech:genome-editing','tech:gene-replacement','tech:gene-silencing']::text[]
          OR concat_ws(' ', n.title_en, n.summary_en,
            array_to_string(n.conditions, ' '), array_to_string(n.interventions, ' ')) ~*
            '(cell[- ]based therap|cell therap|adoptive cell|\\mcar[ -]?t\\M|\\mtcr[ -]?t\\M|tumou?r infiltrating lymphocyte|natural killer cell|mesenchymal (stem|stromal) cell|hematopoietic stem cell|haematopoietic stem cell|induced pluripotent stem cell|regulatory t cell|dendritic cell vaccin|exosome therap|extracellular vesicle therap|gene[- ]therap|genetic medicine|gene transfer|gene replacement|gene augmentation|gene silencing|genome editing|gene editing|crispr|aav|adeno[- ]associated virus|lentiviral vector|retroviral vector|adenoviral vector|non[- ]viral gene delivery|base editing|prime editing|zinc finger nucleases?|talens?|سلول[\\s‌-]*درمانی|ژن[\\s‌-]*درمانی|ویرایش ژن|درمان ژنی)'
        )
          AND length(substring(tag FROM length('investor-mention:') + 1)) > 1
          AND trim(both '-' from regexp_replace(
            lower(substring(tag FROM length('investor-mention:') + 1)),
            '[^a-z0-9]+', '-', 'g'
          )) = ${slug}
      ),
      summary AS (
        SELECT
          investor_name,
          COUNT(DISTINCT id)::int AS mention_count,
          COUNT(DISTINCT id) FILTER (WHERE lead_investor)::int AS lead_investor_record_count,
          BOOL_OR(lead_investor) AS lead_investor,
          COUNT(DISTINCT company)::int AS company_count,
          COALESCE(ARRAY_AGG(DISTINCT company) FILTER (WHERE company IS NOT NULL), ARRAY[]::text[]) AS companies,
          MAX(published_at)::text AS latest_activity
        FROM mentions
        GROUP BY investor_name
      ),
      recent_evidence AS (
        SELECT title_en, original_url, company, source_name, published_at, summary_en
        FROM mentions
        WHERE original_url IS NOT NULL
        ORDER BY published_at DESC NULLS LAST, id DESC
        LIMIT 50
      )
      SELECT
        summary.investor_name,
        summary.mention_count,
        summary.lead_investor_record_count,
        summary.lead_investor,
        summary.company_count,
        summary.companies,
        summary.latest_activity,
        COALESCE(
          (SELECT JSONB_AGG(JSONB_BUILD_OBJECT(
            'title', title_en,
            'url', original_url,
            'company', company,
            'source', source_name,
            'published_at', published_at,
            'summary', summary_en
          )) FROM recent_evidence),
          '[]'::jsonb
        ) AS evidence
      FROM summary
      LIMIT 1
    `;
    return (rows[0] as unknown as InvestorProfile | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const profile = await getInvestorProfile(slug);
  if (!profile) return {};
  const fa = lang === "fa";
  const title = fa
    ? `${profile.investor_name} | شواهد سرمایه‌گذاری در PCELL`
    : `${profile.investor_name} | PCELL Investor Evidence`;
  const description = fa
    ? `سوابق عمومی و منابع منتشرشده‌ای که نام ${profile.investor_name} را در ارتباط با صنعت سلول‌درمانی و ژن‌درمانی ذکر کرده‌اند.`
    : `Publicly cited records mentioning ${profile.investor_name} in the cell and gene therapy ecosystem.`;
  return {
    title,
    description,
    alternates: {
      canonical: `/${lang}/investors/${slug}`,
      languages: { fa: `/fa/investors/${slug}`, en: `/en/investors/${slug}` },
    },
    openGraph: {
      type: "profile",
      siteName: "PCELL",
      title,
      description,
      url: `https://gcelltherapy.ir/${lang}/investors/${slug}`,
      locale: fa ? "fa_IR" : "en_US",
    },
  };
}

export default async function InvestorDetail({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  if (!langs.includes(lang as Lang) || !/^[a-z0-9-]{1,120}$/.test(slug)) notFound();
  const fa = lang === "fa";
  const investor = await getInvestorProfile(slug);
  if (!investor || slugifyInvestor(investor.investor_name) !== slug) notFound();
  const date = (value: string | null) => value
    ? new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" }).format(new Date(value))
    : null;

  return (
    <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
      <header className="intel-header">
        <div>
          <Link className="back-link" href={`/${lang}/investments?q=${encodeURIComponent(investor.investor_name)}`}>
            ← {fa ? "بازگشت به رادار سرمایه‌گذاری" : "Back to investment radar"}
          </Link>
          <p className="eyebrow">PCELL / INVESTOR EVIDENCE PROFILE</p>
          <h1>{investor.investor_name}</h1>
          <p className="intel-sub">{fa
            ? "نمایه‌ای از اشاره‌های مستند در رکوردهای عمومی؛ نه تأیید مستقل نقش، مبلغ یا قصد سرمایه‌گذاری."
            : "A profile of cited mentions in public records—not independent confirmation of investment role, amount or intent."}</p>
        </div>
        <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/investors/${slug}`}>{fa ? "English" : "فارسی"}</Link>
      </header>

      <section className="intel-stats">
        <div><span>{fa ? "رکوردهای دارای اشاره" : "Records mentioning investor"}</span><strong>{investor.mention_count}</strong></div>
        <div><span>{fa ? "شرکت‌های مرتبط در رکوردها" : "Companies in cited records"}</span><strong>{investor.company_count}</strong></div>
        <div><span>{fa ? "رکوردهای دارای برچسب سرمایه‌گذار پیشرو" : "Records explicitly tagging lead investor"}</span><strong>{investor.lead_investor_record_count}</strong></div>
        <div><span>{fa ? "آخرین مشاهده" : "Latest observed"}</span><strong>{date(investor.latest_activity) || "—"}</strong></div>
        <div><span>{fa ? "شواهد قابل بازبینی" : "Reviewable evidence links"}</span><strong>{investor.evidence.length}</strong></div>
      </section>

      <section className="intel-section-head">
        <div><p className="eyebrow">COMPANY REFERENCES</p><h2>{fa ? "شرکت‌های نام‌برده‌شده در شواهد" : "Companies named in cited records"}</h2></div>
      </section>
      {investor.companies.length
        ? <div className="trial-intel-grid">
            {investor.companies.map((company) => <article className="intel-record" key={company}><h3>{company}</h3></article>)}
          </div>
        : <div className="intel-empty">{fa ? "نام شرکتی در رکوردهای فعلی ثبت نشده است." : "No company names are present in the indexed records."}</div>}

      <section className="intel-section-head" style={{ marginTop: 30 }}>
        <div><p className="eyebrow">PUBLIC SOURCE TRAIL</p><h2>{fa ? "سوابق و منابع عمومی" : "Public records & source trail"}</h2></div>
      </section>
      {investor.evidence.length
        ? investor.evidence.map((item, index) => (
            <article className="intel-record" key={`${item.url}-${index}`}>
              <div className="intel-record-meta">
                <span>{item.source || (fa ? "منبع ثبت‌شده" : "Indexed source")}</span>
                {item.published_at && <time>{date(item.published_at)}</time>}
              </div>
              <h3><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a></h3>
              {item.company && <p><b>{fa ? "شرکت:" : "Company:"}</b> {item.company}</p>}
              {item.summary && <p>{item.summary.slice(0, 700)}{item.summary.length > 700 ? "…" : ""}</p>}
            </article>
          ))
        : <div className="intel-empty">{fa ? "پیوند شواهدی برای این نمایه در دسترس نیست." : "No source links are available for this profile."}</div>}

      <p className="intel-disclaimer" style={{ marginTop: 28 }}>{fa
        ? "برچسب سرمایه‌گذار پیشرو فقط زمانی نمایش داده می‌شود که رکورد منبع این نقش را صریحاً برچسب‌گذاری کرده باشد؛ این برچسب همچنان نیازمند بررسی اطلاعیه اصلی است. تعداد اشاره‌ها معادل تعداد سرمایه‌گذاری قطعی نیست. نام سرمایه‌گذار ممکن است در خبر، فهرست مشارکت‌کنندگان، صندوق، یا زمینه دیگری آمده باشد. نقش، تاریخ، مبلغ، وضعیت معامله و ارتباط با شرکت را فقط از منبع اصلی بررسی کنید."
        : "A lead-investor label is shown only when the indexed source record explicitly carries that role tag; it still requires verification against the original announcement. Mention counts are not confirmed deal counts. An investor name may appear in a news item, participant list, fund reference or another context. Verify role, date, amount, deal status and company relationship in the original source."}</p>
    </main>
  );
}
