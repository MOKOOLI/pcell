import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getCompanyProfiles, companySlug } from "@/lib/intelligence";

export const revalidate = 600;
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export default async function Companies({ params }: { params: Promise<{lang:string}> }) {
  const {lang}=await params;
  if(!langs.includes(lang as Lang)) notFound();
  const fa=lang==="fa";
  const companies=await getCompanyProfiles();
  const totalTrials=companies.reduce((n,c)=>n+c.trials,0);
  const totalSignals=companies.reduce((n,c)=>n+c.total_signals,0);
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
    <div className="intel-section-head"><div><p className="eyebrow">{fa?"COMPANY MONITOR":"COMPANY MONITOR"}</p><h2>{fa?"فهرست سازمان‌ها":"Tracked organizations"}</h2></div><span>{fa?"مرتب‌شده بر اساس تعداد رکورد":"Ranked by indexed records"}</span></div>
    {companies.length===0 ? <div className="intel-empty">{fa?"هنوز داده شرکتی در پایگاه ثبت نشده است. پس از اجرای گردآورنده‌ها، این صفحه به‌صورت خودکار تکمیل می‌شود.":"No company-linked records have been indexed yet. This directory populates automatically as collectors run."}</div> :
    <section className="company-grid">{companies.map((c,i)=><Link className="company-card" key={c.company} href={`/${lang}/companies/${companySlug(c.company)}`}>
      <div className="company-card-top"><span className="company-rank">{String(i+1).padStart(2,"0")}</span><span className="company-arrow">↗</span></div>
      <h3>{c.company}</h3>
      <div className="company-metrics"><span><b>{c.trials}</b>{fa?" کارآزمایی":" trials"}</span><span><b>{c.regulatory}</b>{fa?" محصول/مجوز":" regulatory"}</span><span><b>{c.news}</b>{fa?" خبر":" news"}</span></div>
      <p className="company-latest">{c.latest_title || (fa?"بدون عنوان آخرین رکورد":"No recent record title")}</p>
      <span className="company-count">{c.total_signals} {fa?"رکورد مرتبط":"linked records"}</span>
    </Link>)}</section>}
    <p className="intel-disclaimer">{fa?"تعداد رکوردها نشان‌دهنده حجم داده‌های منبع است و به معنی تأیید کیفیت، اثربخشی یا ارزش تجاری محصولات نیست.":"Record counts reflect indexed source coverage, not validation of efficacy, commercial value or clinical success."}</p>
  </main>;
}
