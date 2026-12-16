import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getCompanyProfiles } from "@/lib/intelligence";
import CompanyDirectory from "@/components/CompanyDirectory";
import CompanyCompare from "@/components/CompanyCompare";

export const metadata = {
  title: "Cell & Gene Therapy Companies | PCELL",
  description: "Explore organizations active in cell and gene therapy through indexed research, clinical-trial, regulatory and industry signals.",
  alternates: { canonical: "/en/companies", languages: { fa: "/fa/companies", en: "/en/companies" } },
  openGraph: { type: "website", siteName: "PCELL", title: "Cell & Gene Therapy Companies | PCELL", description: "Explore organizations active in cell and gene therapy through indexed research, clinical-trial, regulatory and industry signals." },
};

export const revalidate = 600;
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export default async function Companies({ params }: { params: Promise<{lang:string}> }) {
  const {lang}=await params;
  if(!langs.includes(lang as Lang)) notFound();
  const fa=lang==="fa";
  const companies=await getCompanyProfiles();
  const totalTrials=companies.reduce((n,c)=>n+c.trials,0);
  const totalSignals=companies.reduce((n,c)=>n+c.total_signals,0);
  const fmt=new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium"});
  return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
    <header className="intel-header">
      <div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link>
      <p className="eyebrow">PCELL / INTELLIGENCE</p>
      <h1>{fa?"پایش شرکت‌های سلول‌درمانی":"Cell Therapy Companies"}</h1>
      <p className="intel-sub">{fa?"ردیابی سیگنال‌های علمی، کارآزمایی‌ها و محصولات ثبت‌شده مرتبط با شرکت‌ها":"Track company-linked research, clinical-trial and regulatory signals from indexed sources."}</p></div>
      <Link className="intel-lang" href={`/${fa?"en":"fa"}/companies`}>{fa?"English":"فارسی"}</Link>
    </header>
    <section className="intel-stats">
      <div><span>{fa?"شرکت‌های دارای داده":"Organizations with indexed records"}</span><strong>{companies.length}</strong></div>
      <div><span>{fa?"سیگنال‌های گردآوری‌شده":"Indexed signals"}</span><strong>{totalSignals}</strong></div>
      <div><span>{fa?"رکوردهای کارآزمایی":"Trial records"}</span><strong>{totalTrials}</strong></div>
    </section>
    <CompanyCompare companies={companies} lang={lang as "fa" | "en"} />
    <div className="intel-section-head"><div><p className="eyebrow">COMPANY MONITOR</p><h2>{fa?"فهرست سازمان‌ها":"Tracked organizations"}</h2></div><span>{fa?"مرتب‌شده بر اساس تعداد رکورد":"Ranked by indexed records"}</span></div>
    <CompanyDirectory companies={companies} lang={lang as "fa" | "en"} />
  </main>;
}
