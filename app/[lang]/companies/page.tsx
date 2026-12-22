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
  const title = fa ? "شرکت‌های سلول‌درمانی و ژن‌درمانی | PCELL" : "Cell & Gene Therapy Companies | PCELL";
  const description = fa ? "شرکت‌های فعال در سلول‌درمانی و ژن‌درمانی را از طریق پژوهش‌ها، کارآزمایی‌های بالینی و سیگنال‌های نظارتی و صنعتی دنبال کنید." : "Explore organizations active in cell and gene therapy through indexed research, clinical-trial, regulatory and industry signals.";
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
  const fmt=new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium"});
  return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
    <header className="intel-header">
      <div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link>
      <p className="eyebrow">PCELL / INTELLIGENCE</p>
      <h1>{fa?"پایش شرکت‌های سلول‌درمانی و ژن‌درمانی":"Cell & Gene Therapy Companies"}</h1>
      <p className="intel-sub">{fa?"ردیابی شواهد مستند شرکت‌ها در سلول‌درمانی و ژن‌درمانی؛ رکوردهای فاقد ارتباط درمانی صریح وارد این فهرست نمی‌شوند":"Track company-linked cell- and gene-therapy research, clinical-trial and regulatory signals. Records without explicit CGT relevance are excluded."}</p></div>
      <Link className="intel-lang" href={`/${fa?"en":"fa"}/companies`}>{fa?"English":"فارسی"}</Link>
    </header>
    {!available?<section className="intel-record" role="status"><h2>{fa?"فهرست شرکت‌ها موقتاً در دسترس نیست":"Company directory temporarily unavailable"}</h2><p>{fa?"پایگاه داده در حال حاضر پاسخ‌گو نیست. این وضعیت به معنی نبود شرکت یا رکورد نیست؛ پس از بازیابی منبع دوباره تلاش کنید.":"The database is currently unavailable. This does not mean that no companies or records exist. Please retry when the source recovers."}</p></section>:null}
    <section className="intel-stats">
      <div><span>{fa?"شرکت‌های دارای شواهد سلول‌درمانی یا ژن‌درمانی":"CGT organizations with indexed records"}</span><strong>{available?companies.length:"—"}</strong></div>
      <div><span>{fa?"سیگنال‌های گردآوری‌شده":"Indexed signals"}</span><strong>{available?totalSignals:"—"}</strong></div>
      <div><span>{fa?"رکوردهای کارآزمایی":"Trial records"}</span><strong>{available?totalTrials:"—"}</strong></div>
    </section>
    {available?<CompanyCompare companies={companies} lang={lang as "fa" | "en"} />:null}
    <div className="intel-section-head"><div><p className="eyebrow">COMPANY MONITOR</p><h2>{fa?"فهرست سازمان‌ها":"Tracked CGT organizations"}</h2></div><span>{fa?"مرتب‌شده بر اساس تعداد رکورد":"Ranked by indexed records"}</span></div>
    {available?<CompanyDirectory companies={companies} lang={lang as "fa" | "en"} />:null}
  </main>;
}
