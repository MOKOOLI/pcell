import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getFundingIntelligence } from "@/lib/funding-intelligence";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

function formatAmount(amount: number | null, currency: string | null, locale: string) {
  if (amount === null) return null;
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: currency || "USD", maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${amount.toLocaleString(locale)} ${currency || ""}`.trim();
  }
}


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 return localizedPageMetadata({ lang, path: "/funding", titleFa: "هوشمندی تأمین مالی پژوهش‌های سلولی و ژنی | PCELL", titleEn: "Cell & Gene Therapy Funding Intelligence | PCELL", descriptionFa: "فراخوان‌های تأمین مالی، سوابق گرنت و منابع پشتیبانی پژوهش و توسعه در حوزه سلول‌درمانی و ژن‌درمانی.", descriptionEn: "Explore funding calls, awarded-grant history and support for cell and gene therapy research and development." });
}

export default async function Funding({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const sp = await searchParams;
  const query = (sp.q || "").trim().slice(0, 120);
  const data = await getFundingIntelligence(query);
  const locale = fa ? "fa-IR" : "en-US";
  const date = (value: string | null) => value ? new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(value)) : null;
  const statusLabel = (status: string, key: string) => status === "available" ? ((key === "grantsGov" || key === "indexedGlobalAndIranianAwards") ? (fa ? "پرس‌وجوی داده‌های ایندکس‌شده موفق" : "Indexed-record query succeeded") : (fa ? "درخواست منبع موفق" : "Provider request succeeded")) : status === "error" ? (fa ? "خطا" : "Error") : (fa ? "در دسترس نیست" : "Unavailable");

  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / GLOBAL FUNDING INTELLIGENCE</p>
        <h1>{fa ? "رادار جهانی تأمین مالی" : "Global Funding Intelligence"}</h1>
        <p className="intel-sub">{fa
          ? "فقط فرصت‌ها و سوابق مرتبط با سلول‌درمانی و ژن‌درمانی نمایش داده می‌شوند؛ فراخوان‌های باز از گرنت‌های اعطاشده جدا هستند."
          : "Open calls are separated from awarded-grant records, so historical funding is never mistaken for an application opportunity."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/funding`}>{fa ? "English" : "فارسی"}</Link>
    </header>

    <form className="intel-search" action={`/${lang}/funding`} method="get">
      <label>{fa ? "موضوع پژوهش یا فناوری" : "Research or technology topic"}
        <input name="q" defaultValue={query} placeholder={fa ? "مثلاً CAR-T، MSC، AAV، ژن‌درمانی" : "e.g. CAR-T, MSC, AAV, gene therapy"} />
      </label>
      <button type="submit">{fa ? "جست‌وجو در منابع جهانی" : "Search global sources"}</button>
    </form>

    <section className="intel-stats">
      <div><span>{fa ? "فرصت‌های باز ایندکس‌شده" : "Indexed open opportunities"}</span><strong>{data.openOpportunities.length}</strong></div>
      <div><span>{fa ? "سوابق گرنت اعطاشده" : "Awarded-grant records"}</span><strong>{data.awardedGrants.length}</strong></div>
      <div><span>{fa ? "پرس‌وجوهای موفق منابع" : "Successful source queries"}</span><strong>{Object.values(data.providers).filter((provider) => provider.status === "available").length}/{Object.keys(data.providers).length}</strong></div>
    </section>

    <section className="intel-record" style={{ marginTop: 18 }}>
      <div className="intel-record-meta"><b>{fa ? "وضعیت پرس‌وجو و دسترسی به داده" : "Source query and data availability"}</b><time>{date(data.retrievedAt)}</time></div>
      <div className="pipeline-meta">
        {Object.entries(data.providers).map(([key, provider]) => <span key={key}>
          <b>{key === "grantsGov" ? "Grants.gov" : key === "nihReporter" ? "NIH RePORTER" : key === "europePmcGrist" ? "Europe PMC GRIST" : "CORDIS / INSF / indexed global awards"}:</b> {statusLabel(provider.status, key)}
          {"returned" in provider ? ` · ${provider.returned} ${fa ? "رکورد" : "records"}` : ""}
          {provider.message ? <small style={{display:"block",marginTop:4,maxWidth:560}}>{provider.message}</small> : null}
          {provider.errorCode ? <small style={{display:"block",opacity:.75}}>{fa ? "کد تشخیصی:" : "Diagnostic code:"} {provider.errorCode}</small> : null}
        </span>)}
      </div>
    </section>

    <div className="intel-section-head" style={{ marginTop: 30 }}>
      <div><p className="eyebrow">GRANTS.GOV</p><h2>{fa ? "فرصت‌های قابل درخواست" : "Open funding opportunities"}</h2></div>
    </div>
    {data.openOpportunities.length === 0
      ? <div className="intel-empty">{fa ? "در حال حاضر فرصت بازی در رکوردهای ایندکس‌شده Grants.gov وجود ندارد. این به معنی نبود فرصت در کل جهان نیست." : "No open calls are currently indexed from Grants.gov. This does not mean no opportunities exist globally."}</div>
      : data.openOpportunities.map((item) => <article className="intel-record" key={item.id}>
          <div className="intel-record-meta"><span>{item.funder || item.source} · {item.status || (fa ? "وضعیت نامشخص" : "Status not specified")}</span></div>
          <h3><a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">{item.title}</a></h3>
          {item.summary && <p>{item.summary.slice(0, 600)}{item.summary.length > 600 ? "…" : ""}</p>}
          <p className="intel-disclaimer">{fa ? "شرایط، مهلت و واجد شرایط بودن را در فراخوان رسمی بررسی کنید." : "Verify eligibility, deadline and award terms in the official notice."}</p>
        </article>)}

    <div className="intel-section-head" style={{ marginTop: 34 }}>
      <div><p className="eyebrow">NIH REPORTER · EUROPE PMC · CORDIS · INSF</p><h2>{fa ? "سوابق گرنت‌ها و پروژه‌های تأمین‌مالی‌شده" : "Awarded grants & funded research projects"}</h2></div>
    </div>
    <p className="intel-sub">{fa
      ? "این موارد پروژه‌ها و گرنت‌های ثبت‌شده یا اعطاشده از منابع NIH، اروپا و منابع ایندکس‌شده CORDIS و INSF هستند؛ الزاماً فراخوان باز یا فرصت درخواست جدید نیستند."
      : "These include recorded awards and funded projects from NIH and Europe PMC, plus indexed CORDIS and INSF records. They are not necessarily open calls."}</p>
    {data.awardedGrants.length === 0
      ? <div className="intel-empty">{fa ? "از منابع اعطای گرنت در این جست‌وجو رکوردی دریافت نشد." : "No awarded-grant records were returned for this search."}</div>
      : data.awardedGrants.map((item) => <article className="intel-record" key={item.id}>
          <div className="intel-record-meta"><span>{item.funder || item.source} · {item.source}</span>{item.startDate && <time>{date(item.startDate)}</time>}</div>
          <h3><a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">{item.title}</a></h3>
          <div className="pipeline-meta">
            {item.institution && <span><b>{fa ? "مؤسسه:" : "Institution:"}</b> {item.institution}</span>}
            {item.investigator && <span><b>{fa ? "پژوهشگر:" : "Investigator:"}</b> {item.investigator}</span>}
            {formatAmount(item.amount, item.currency, locale) && <span><b>{fa ? "مبلغ ثبت‌شده:" : "Recorded amount:"}</b> {formatAmount(item.amount, item.currency, locale)}</span>}
            {item.endDate && <span><b>{fa ? "پایان:" : "End:"}</b> {date(item.endDate)}</span>}
          </div>
          {item.summary && <p>{item.summary.slice(0, 650)}{item.summary.length > 650 ? "…" : ""}</p>}
        </article>)}

    <p className="intel-disclaimer" style={{ marginTop: 28 }}>
      {fa
        ? "PCELL تجمیع‌کننده داده است، نه مرجع اعطای گرنت. اطلاعات و مبالغ ممکن است ناقص یا با تأخیر باشند. تصمیم درخواست باید بر اساس اطلاعیه اصلی و شرایط رسمی هر تأمین‌کننده انجام شود."
        : "PCELL aggregates public records and is not a grant-making authority. Amounts and records may be incomplete or delayed. Application decisions must rely on the original funder notice and official eligibility terms."}
    </p>
  </main>;
}
