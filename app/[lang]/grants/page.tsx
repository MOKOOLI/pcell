import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getGrantOpportunities } from "@/lib/grants";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

function tagValue(tags: string[] | null, prefix: string) {
  return (tags || []).find((tag) => tag.startsWith(prefix))?.slice(prefix.length) || "";
}
function summaryValue(summary: string | null, label: string) {
  if (!summary) return "";
  const part = summary.split(" · ").find((item) => item.toLowerCase().startsWith(`${label.toLowerCase()}: `));
  return part ? part.slice(label.length + 2).trim() : "";
}
export async function generateMetadata({params}:{params:Promise<{lang:string}>}) {
 const {lang}=await params;
 if(!langs.includes(lang as Lang)) return {};
 const fa=lang==="fa";
 const title=fa?"فرصت‌های گرنت سلول‌درمانی و ژن‌درمانی | PCELL":"Cell & Gene Therapy Grant Opportunities | PCELL";
 const description=fa?"فراخوان‌ها و فرصت‌های رسمی تأمین مالی پژوهش‌های مرتبط با سلول‌درمانی و ژن‌درمانی را کشف کنید.":"Discover official research funding opportunities and grant calls relevant to cell and gene therapy.";
 const canonical=`/${lang}/grants`;
 return {
  title,description,
  alternates:{canonical,languages:{fa:"/fa/grants",en:"/en/grants"}},
  openGraph:{type:"website",siteName:"PCELL",title,description,url:`https://gcelltherapy.ir${canonical}`,locale:fa?"fa_IR":"en_US"},
 };
}

export default async function Grants({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const sp = await searchParams;
  const query = (sp.q || "").trim().slice(0, 120);
  const status = ["posted", "forecasted"].includes(sp.status || "") ? sp.status! : "all";
  const result = await getGrantOpportunities(query, status, 100);
  const grants = result.grants;
  const fmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" });
  const posted = grants.filter((g) => tagValue(g.tags, "opportunity-status:") === "posted").length;
  const forecasted = grants.filter((g) => tagValue(g.tags, "opportunity-status:") === "forecasted").length;

  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / FUNDING INTELLIGENCE</p>
        <h1>{fa ? "رادار فرصت‌های گرنت" : "Cell & Gene Therapy Grant Radar"}</h1>
        <p className="intel-sub">{fa
          ? "فرصت‌های تأمین مالی مرتبط با سلول‌درمانی، ژن‌درمانی، CAR-T، سلول‌های بنیادی و پزشکی بازساختی؛ استخراج‌شده از اطلاعیه‌های رسمی Grants.gov."
          : "Discover US federal funding notices relevant to cell therapy, gene therapy, CAR-T, stem cells and regenerative medicine from the official Grants.gov registry."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/grants`}>{fa ? "English" : "فارسی"}</Link>
    </header>

    <section className="intel-stats">
      <div><span>{fa ? "فرصت‌های نمایش‌داده‌شده" : "Opportunities shown"}</span><strong>{grants.length}</strong></div>
      <div><span>{fa ? "فراخوان‌های منتشرشده" : "Posted notices"}</span><strong>{posted}</strong></div>
      <div><span>{fa ? "فرصت‌های پیش‌بینی‌شده" : "Forecasted opportunities"}</span><strong>{forecasted}</strong></div>
    </section>

    <form className="intel-search" action={`/${lang}/grants`} method="get">
      <label>{fa ? "جست‌وجوی موضوع یا عنوان" : "Search topic or title"}
        <input name="q" defaultValue={query} placeholder={fa ? "مثلاً CAR-T یا stem cell" : "e.g. CAR-T or stem cell"} />
      </label>
      <label>{fa ? "وضعیت فراخوان" : "Notice status"}
        <select name="status" defaultValue={status}>
          <option value="all">{fa ? "همه وضعیت‌ها" : "All statuses"}</option>
          <option value="posted">{fa ? "منتشرشده" : "Posted"}</option>
          <option value="forecasted">{fa ? "پیش‌بینی‌شده" : "Forecasted"}</option>
        </select>
      </label>
      <button type="submit">{fa ? "جست‌وجو" : "Search"}</button>
      <Link href={`/${lang}/grants`} className="back-link">{fa ? "پاک‌کردن" : "Clear"}</Link>
    </form>

    {!result.available
      ? <div className="intel-empty">{fa ? "داده‌های فرصت‌های گرنت در دسترس نیست؛ اتصال پایگاه داده را بررسی کنید." : "Grant data is currently unavailable. Check the database connection."}</div>
      : grants.length === 0
        ? <div className="intel-empty">{fa ? "فرصت منطبقی در داده‌های فعلی یافت نشد. پس از اجرای collector، دوباره بررسی کنید." : "No matching opportunities are currently indexed. Check again after the collector has run."}</div>
        : grants.map((grant) => {
          const statusValue = tagValue(grant.tags, "opportunity-status:");
          const agency = summaryValue(grant.summary_en, "Agency");
          const deadline = summaryValue(grant.summary_en, "Application deadline");
          const award = summaryValue(grant.summary_en, "Award ceiling");
          const floor = summaryValue(grant.summary_en, "Award floor");
          const applicants = summaryValue(grant.summary_en, "Eligible applicants");
          return <article className="intel-record" key={grant.id}>
            <div className="intel-record-meta">
              <span>{agency || "Grants.gov"} · {statusValue || "Status not specified"}</span>
              {grant.published_at && <time>{fmt.format(new Date(grant.published_at))}</time>}
            </div>
            <h3><a href={grant.original_url} target="_blank" rel="noopener noreferrer">{grant.title_en}</a></h3>
            <div className="pipeline-meta">
              {deadline && <span><b>{fa ? "مهلت:" : "Deadline:"}</b> {deadline}</span>}
              {(floor || award) && <span><b>{fa ? "مبلغ جایزه:" : "Award range:"}</b> {floor || "—"} – {award || "—"}</span>}
              {applicants && <span><b>{fa ? "متقاضیان مجاز:" : "Eligible applicants:"}</b> {applicants}</span>}
            </div>
            {grant.summary_en && <p>{grant.summary_en.slice(0, 460)}{grant.summary_en.length > 460 ? "…" : ""}</p>}
            <p className="intel-disclaimer">{fa ? "منبع اصلی: Grants.gov · سطح منبع: " : "Primary source: Grants.gov · Evidence: "}{grant.source_confidence || "primary registry"}</p>
          </article>;
        })}

    <section className="intel-disclaimer" style={{ marginTop: 28, padding: 18, border: "1px solid var(--bd)", borderRadius: 14 }}>
      <strong>{fa ? "اطلاعیه انتساب منبع" : "Grants.gov attribution"}</strong>
      <p>{fa
        ? "این محصول از API وب‌سایت Grants.gov استفاده می‌کند، اما مورد تأیید یا گواهی‌شده توسط وزارت بهداشت و خدمات انسانی ایالات متحده نیست. برای احراز شرایط، مهلت‌ها و مفاد جایزه، اطلاعیه رسمی را بررسی کنید."
        : "This product uses the Grants.gov API but is not endorsed or certified by the U.S. Department of Health and Human Services. Applicants must verify eligibility, deadlines, and award terms in the original notice."}</p>
    </section>
  </main>;
}
