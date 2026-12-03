import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getIranPipelineStudies } from "@/lib/intelligence";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function IranIntelligence({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const nf = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const studies = await getIranPipelineStudies();
  const active = new Set(["RECRUITING", "NOT_YET_RECRUITING", "ACTIVE_NOT_RECRUITING", "ENROLLING_BY_INVITATION"]);
  const activeCount = studies.filter(s => s.trial_status && active.has(s.trial_status.toUpperCase())).length;
  const sponsors = [...new Set(studies.map(s => s.company?.trim()).filter((v): v is string => Boolean(v)))].sort((a,b)=>a.localeCompare(b));
  const conditions = new Map<string, number>();
  const modalities = new Map<string, number>();
  for (const study of studies) {
    for (const item of study.conditions ?? []) {
      const key = item.trim();
      if (key) conditions.set(key, (conditions.get(key) ?? 0) + 1);
    }
    for (const tag of study.tags ?? []) {
      if (tag.startsWith("tech:")) modalities.set(tag.slice(5).toUpperCase().replace(/-/g," "), (modalities.get(tag.slice(5).toUpperCase().replace(/-/g," ")) ?? 0) + 1);
    }
  }
  const topConditions = [...conditions.entries()].sort((a,b)=>b[1]-a[1]).slice(0,10);
  const topModalities = [...modalities.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8);
  const dateFmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle:"medium" });
  const label = (v: string | null | undefined, fallback: string) => v?.trim() || fallback;

  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / IRAN INTELLIGENCE</p>
        <h1>{fa ? "هوشمندی صنعت سلول‌درمانی ایران" : "Iran Cell Therapy Intelligence"}</h1>
        <p className="intel-sub">{fa
          ? "پایش شواهد بالینی، حامیان مطالعات، فناوری‌ها و نشانه‌های توسعه صنعت سلول‌درمانی در ایران"
          : "A source-linked view of Iran-based clinical studies, sponsors, modalities and emerging industry signals."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/iran`}>{fa ? "English" : "فارسی"}</Link>
    </header>

    <section className="intel-stats">
      <div><span>{fa ? "مطالعات دارای محل اجرا در ایران" : "Studies with an Iran site"}</span><strong>{nf.format(studies.length)}</strong></div>
      <div><span>{fa ? "مطالعات با وضعیت فعال/در حال جذب" : "Active / recruiting status"}</span><strong>{nf.format(activeCount)}</strong></div>
      <div><span>{fa ? "حامیان نام‌گذاری‌شده" : "Named lead sponsors"}</span><strong>{nf.format(sponsors.length)}</strong></div>
      <div><span>{fa ? "اندیکاسیون‌های ثبت‌شده" : "Reported conditions"}</span><strong>{nf.format(conditions.size)}</strong></div>
    </section>

    <section className="intel-section-head">
      <div><p className="eyebrow">IRAN PIPELINE RADAR</p><h2>{fa ? "تصویر توسعه بالینی" : "Clinical development snapshot"}</h2></div>
      <span>{fa ? "بر پایه رکوردهای دارای محل مطالعه در ایران" : "Based on records listing an Iranian study location"}</span>
    </section>

    <div className="company-grid">
      <article className="company-card">
        <p className="eyebrow">{fa ? "فناوری‌های شناسایی‌شده" : "IDENTIFIED MODALITIES"}</p>
        {topModalities.length ? topModalities.map(([name,count]) => <div key={name} style={{display:"flex",justifyContent:"space-between",gap:12,padding:"8px 0",borderBottom:"1px solid rgba(148,163,184,.13)"}}><b>{name}</b><span>{nf.format(count)}</span></div>) : <p>{fa ? "پس از اجرای گردآورنده ایران، داده‌ها نمایش داده می‌شوند." : "Modality tags will appear after the Iran-focused collector run."}</p>}
      </article>
      <article className="company-card">
        <p className="eyebrow">{fa ? "اندیکاسیون‌های پرتکرار" : "MOST REPORTED CONDITIONS"}</p>
        {topConditions.length ? topConditions.map(([name,count]) => <div key={name} style={{display:"flex",justifyContent:"space-between",gap:12,padding:"8px 0",borderBottom:"1px solid rgba(148,163,184,.13)"}}><b>{name}</b><span>{nf.format(count)}</span></div>) : <p>{fa ? "هنوز اندیکاسیونی در رکوردهای ایران ثبت نشده است." : "No condition data is available in the Iran records yet."}</p>}
      </article>
    </div>

    <section className="intel-section-head">
      <div><p className="eyebrow">SPONSOR LANDSCAPE</p><h2>{fa ? "حامیان مطالعات ثبت‌شده" : "Sponsors of indexed studies"}</h2></div>
      <span>{fa ? "حامی مطالعه لزوماً مالک محصول نیست" : "Study sponsorship does not establish product ownership"}</span>
    </section>
    {sponsors.length ? <section className="company-grid">{sponsors.map((name) => {
      const rows = studies.filter(s => s.company?.trim() === name);
      return <article className="company-card" key={name}>
        <h3>{name}</h3>
        <div className="company-metrics"><span><b>{nf.format(rows.length)}</b>{fa ? " مطالعه" : " studies"}</span><span><b>{nf.format(rows.filter(s=>s.trial_status && active.has(s.trial_status.toUpperCase())).length)}</b>{fa ? " فعال/در حال جذب" : " active/recruiting"}</span></div>
        <p className="company-latest">{rows.slice(0,2).map(s=>s.title_en).join(" · ")}</p>
      </article>;
    })}</section> : <div className="intel-empty">{fa ? "هنوز مطالعه‌ای با محل اجرای ایران در پایگاه ایندکس نشده است. پس از اجرای گردآورنده اختصاصی ایران، این بخش به‌روزرسانی می‌شود." : "No Iran-located cell-therapy studies are indexed yet. This panel updates after the dedicated Iran collector pass runs."}</div>}

    <section className="intel-section-head">
      <div><p className="eyebrow">SOURCE-LINKED RECORDS</p><h2>{fa ? "مطالعات بالینی ایران" : "Iran-based clinical studies"}</h2></div>
      <span>{nf.format(studies.length)} {fa ? "رکورد" : "records"}</span>
    </section>
    {studies.length ? <section className="company-grid">{studies.slice(0,80).map(study=><article className="company-card" key={study.external_id || study.id}>
      <div className="company-card-top"><span className="company-rank">{label(study.trial_phase, fa ? "فاز گزارش نشده" : "Phase not reported")}</span><span className="company-arrow">↗</span></div>
      <h3>{study.title_en}</h3>
      <div className="company-metrics"><span><b>{label(study.trial_status, fa ? "نامشخص" : "Not reported")}</b></span><span><b>{label(study.company, fa ? "حامی نامشخص" : "Sponsor not reported")}</b></span></div>
      <p className="company-latest">{(study.conditions ?? []).slice(0,4).join(" · ") || (fa ? "اندیکاسیون گزارش نشده" : "No condition reported")}</p>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,marginTop:10}}>
        <span className="company-count">{study.external_id || "Registry ID unavailable"}</span>
        <a className="back-link" href={study.original_url} target="_blank" rel="noreferrer">{fa ? "منبع رسمی ↗" : "Official source ↗"}</a>
      </div>
    </article>)}</section> : null}

    <p className="intel-disclaimer">{fa
      ? "روش‌شناسی: رکوردها از ClinicalTrials.gov و بر اساس درج ایران در مکان اجرای مطالعه بازیابی می‌شوند. پوشش به جست‌وجو و داده‌های ثبت‌شده وابسته است و لزوماً همه مطالعات IRCT یا پروژه‌های داخلی را شامل نمی‌شود. وضعیت مطالعه و اطلاعات آن باید در منبع اصلی بررسی شود. این داشبورد شاخص سهم بازار، تأیید درمان یا اثربخشی بالینی نیست."
      : "Methodology: records are retrieved from ClinicalTrials.gov when Iran is listed as a study location. Coverage depends on registry indexing and does not necessarily include all IRCT-only or domestic projects. Verify status and details at the source. This dashboard is not a market-share measure, regulatory approval, or evidence of clinical efficacy."}</p>
    <p className="intel-disclaimer"><a href="https://clinicaltrials.gov/search?locStr=Iran&aggFilters=studyType:INT" target="_blank" rel="noreferrer">{fa ? "جست‌وجوی مستقیم در ClinicalTrials.gov ↗" : "Open Iran registry search ↗"}</a></p>
  </main>;
}
