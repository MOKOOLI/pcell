import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getCompanyProfilesWithStatus } from "@/lib/intelligence";
import CompanyDirectory from "@/components/CompanyDirectory";
import CompanyCompare from "@/components/CompanyCompare";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  const title = fa ? "سازمان‌ها و شرکت‌های سلول‌درمانی و ژن‌درمانی | PCELL" : "Cell & Gene Therapy Organizations | PCELL";
  const description = fa
    ? "شرکت‌ها، مؤسسات پژوهشی، دانشگاه‌ها و مراکز درمانی دارای شواهد نمایه‌شده در حوزه سلول‌درمانی و ژن‌درمانی را با منشأ داده و محدودیت‌های پوشش بررسی کنید."
    : "Explore companies, research institutes, universities and clinical centres with indexed cell- and gene-therapy evidence, including source provenance and coverage limits.";
  const canonical = `/${lang}/companies`;
  return { title, description, alternates: { canonical, languages: { fa: "/fa/companies", en: "/en/companies" } }, openGraph: { type: "website", siteName: "PCELL", title, description, url: `https://gcelltherapy.ir${canonical}`, locale: fa ? "fa_IR" : "en_US" }, twitter: { card: "summary_large_image", title, description } };
}

export const revalidate = 600;
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export default async function Companies({ params }: { params: Promise<{lang:string}> }) {
  const {lang}=await params;
  if(!langs.includes(lang as Lang)) notFound();
  const fa=lang==="fa";
  const {companies,available}=await getCompanyProfilesWithStatus();
  const totalTrials=companies.reduce((n,c)=>n+c.trials,0);
  const totalSignals=companies.reduce((n,c)=>n+c.total_signals,0);
  return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
    <header className="intel-header">
      <div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link>
      <p className="eyebrow">PCELL / ORGANIZATION INTELLIGENCE</p>
      <h1>{fa?"سازمان‌ها و شرکت‌های فعال در سلول‌درمانی و ژن‌درمانی":"Cell & Gene Therapy Organizations"}</h1>
      <p className="intel-sub">{fa?"این فهرست می‌تواند شامل شرکت‌ها، دانشگاه‌ها، مؤسسات پژوهشی، بیمارستان‌ها و نهادهای عمومی باشد؛ ورود هر سازمان بر پایه پیوند شواهد نمایه‌شده است و به‌تنهایی اثبات‌کننده مالکیت محصول یا فعالیت تجاری نیست.":"This evidence-linked directory may include companies, universities, research institutes, hospitals and public agencies. Inclusion alone does not establish product ownership or commercial activity."}</p></div>
      <Link className="intel-lang" href={`/${fa?"en":"fa"}/companies`}>{fa?"English":"فارسی"}</Link>
    </header>
    {!available?<section className="intel-record" role="status"><h2>{fa?"فهرست سازمان‌ها موقتاً در دسترس نیست":"Organization directory temporarily unavailable"}</h2><p>{fa?"پایگاه داده در حال حاضر پاسخ‌گو نیست. این وضعیت به معنی نبود سازمان یا رکورد نیست؛ پس از بازیابی منبع دوباره تلاش کنید.":"The database is currently unavailable. This does not mean that no organizations or records exist. Please retry when the source recovers."}</p></section>:null}
    <section className="intel-stats">
      <div><span>{fa?"سازمان‌های دارای شواهد CGT":"Organizations with indexed CGT evidence"}</span><strong>{available?companies.length:"—"}</strong></div>
      <div><span>{fa?"پیوندهای سیگنال به سازمان‌ها":"Organization–signal links (may overlap)"}</span><strong>{available?totalSignals:"—"}</strong></div>
      <div><span>{fa?"پیوندهای کارآزمایی به سازمان‌ها":"Organization–trial links (may overlap)"}</span><strong>{available?totalTrials:"—"}</strong></div>
    </section>
    <p className="intel-disclaimer">{fa?"جمع تعداد رکوردهای سازمان‌ها ممکن است یک رکورد مشترک را برای چند سازمان بشمارد؛ این مجموع، تعداد مطالعات یکتای جهانی نیست.":"Summed organization links may count the same source record for multiple organizations; these totals are not unique global study counts."}</p>
    {available?<CompanyCompare companies={companies} lang={lang as "fa" | "en"} />:null}
    <div className="intel-section-head"><div><p className="eyebrow">ORGANIZATION MONITOR</p><h2>{fa?"فهرست سازمان‌های دارای شواهد":"Organizations with indexed evidence"}</h2></div><span>{fa?"مرتب‌سازی بر اساس حجم شواهد نمایه‌شده":"Sorted by indexed evidence volume — not performance"}</span></div>
    {available?<CompanyDirectory companies={companies} lang={lang as "fa" | "en"} />:null}
  </main>;
}
