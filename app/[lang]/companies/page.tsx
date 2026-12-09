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
    <div className="intel-section-head"><div><p className="eyebrow">COMPANY MONITOR</p><h2>{fa?"فهرست سازمان‌ها":"Tracked organizations"}</h2></div><span>{fa?"مرتب‌شده بر اساس تعداد رکورد":"Ranked by indexed records"}</span></div>
    {companies.length===0 ? <div className="intel-empty">{fa?"هنوز داده شرکتی در پایگاه ثبت نشده است. پس از اجرای گردآورنده‌ها، این صفحه به‌صورت خودکار تکمیل می‌شود.":"No company-linked records have been indexed yet. This directory populates automatically as collectors run."}</div> :
    <section className="company-grid">{companies.map((c,i)=><Link className="company-card" key={c.company} href={`/${lang}/companies/${companySlug(c.company)}`}>
      <div className="company-card-top"><span className="company-rank">{String(i+1).padStart(2,"0")}</span><span className="company-arrow">↗</span></div>
      <h3>{c.company}</h3>
      <div className="company-metrics"><span><b>{c.trials}</b>{fa?" کارآزمایی":" trials"}</span><span><b>{c.patents}</b>{fa?" پتنت":" patents"}</span><span><b>{c.regulatory}</b>{fa?" رکورد نظارتی":" regulatory"}</span><span><b>{c.news}</b>{fa?" خبر/شرکت":" news/company"}</span></div>
      <p className="company-latest">{c.latest_title || (fa?"بدون عنوان آخرین رکورد":"No recent record title")}</p>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,marginTop:10}}>
       <span className="company-count">{c.total_signals} {fa?"رکورد مرتبط":"linked records"}</span>
       <span style={{fontSize:".68rem",color:"#91a8b5"}}>{c.latest_at?fmt.format(new Date(c.latest_at)):fa?"بدون تاریخ":"No date"}</span>
      </div>
    </Link>)}</section>}
    <p className="intel-disclaimer">{fa?"رتبه‌بندی بر اساس تعداد رکوردهای منتشرشده در پایگاه است، نه سهم بازار یا عملکرد شرکت. شمار خبر/شرکت نیز از نوع منبع داده استخراج می‌شود و شاخص مستقل فعالیت تجاری نیست.":"Ranking is based on published indexed records, not market share or company performance. News/company counts reflect source-type labels and are not an independent measure of commercial activity."}</p>
  </main>;
}
