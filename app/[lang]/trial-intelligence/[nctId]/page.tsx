import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { searchTrialIntelligence } from "@/lib/trial-intelligence";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ lang: string; nctId: string }>;
};

const loadTrial = cache(async (lang: string, nctId: string) => {
  if (!langs.includes(lang as Lang) || !/^NCT\d{8}$/i.test(nctId)) return null;
  const result = await searchTrialIntelligence("", nctId.toUpperCase());
  if (!result.available || !result.trials[0]) return null;
  return { trial: result.trials[0], changes: result.changes, changesAvailable: result.changesAvailable, registryFallback: Boolean(result.trials[0].registry_fallback) };
});

export async function generateMetadata({ params }: PageProps) {
  const { lang, nctId } = await params;
  if (!langs.includes(lang as Lang) || !/^NCT\d{8}$/i.test(nctId)) return {};
  const record = await loadTrial(lang, nctId);
  if (!record) {
    return {
      title: "Clinical trial record unavailable | PCELL",
      robots: { index: false, follow: true },
    };
  }
  const trial = record.trial;
  const fa = lang === "fa";
  const title = `${trial.title_en} | ${trial.external_id} | PCELL`;
  const description = (trial.summary_en || trial.title_en).replace(/\s+/g, " ").slice(0, 300);
  const canonical = `/${lang}/trial-intelligence/${trial.external_id.toUpperCase()}`;
  return {
    title,
    description: fa
      ? `رکورد کارآزمایی بالینی ${trial.external_id}؛ وضعیت، فاز، حامی، پیامدها و اطلاعات منبع در PCELL.`
      : description,
    alternates: {
      canonical,
      languages: {
        fa: `/fa/trial-intelligence/${trial.external_id.toUpperCase()}`,
        en: `/en/trial-intelligence/${trial.external_id.toUpperCase()}`,
      },
    },
    openGraph: {
      type: "article",
      siteName: "PCELL",
      title,
      description,
      url: `https://gcelltherapy.ir${canonical}`,
      locale: fa ? "fa_IR" : "en_US",
    },
  };
}

export default async function TrialDetailPage({ params }: PageProps) {
  const { lang, nctId } = await params;
  if (!langs.includes(lang as Lang) || !/^NCT\d{8}$/i.test(nctId)) notFound();
  const record = await loadTrial(lang, nctId);
  if (!record) notFound();
  const trial = record.trial;
  const fa = lang === "fa";
  const date = (value: string | null) => value || "—";
  const outcomes = [
    { title: fa ? "پیامدهای اولیه" : "Primary outcomes", items: trial.primary_outcomes || [] },
    { title: fa ? "پیامدهای ثانویه" : "Secondary outcomes", items: trial.secondary_outcomes || [] },
  ];

  return (
    <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
      <header className="intel-header">
        <div>
          <Link className="back-link" href={`/${lang}/trial-intelligence`}>← {fa ? "بازگشت به هوشمندی کارآزمایی‌ها" : "Back to trial intelligence"}</Link>
          <p className="eyebrow">PCELL / CLINICAL TRIAL RECORD</p>
          <h1>{trial.external_id}</h1>
          <p className="intel-sub">{trial.title_en}</p>
        </div>
        <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/trial-intelligence/${trial.external_id.toUpperCase()}`}>{fa ? "English" : "فارسی"}</Link>
      </header>

      {record.registryFallback && <p className="intel-disclaimer">{fa ? "اطلاعات این مطالعه مستقیماً از ClinicalTrials.gov دریافت شده است؛ تاریخچه تغییرات داخلی PCELL در این حالت در دسترس نیست." : "This study record is being served directly from ClinicalTrials.gov. PCELL's internal change history is unavailable in this fallback mode."}</p>}
      <section className="intel-record">
        <div className="intel-record-meta"><span>{trial.external_id}</span><span>{trial.trial_status || "—"}</span></div>
        <h2>{trial.title_en}</h2>
        {trial.summary_en && <p>{trial.summary_en}</p>}
        <div className="pipeline-meta">
          <span>{fa ? "حامی اصلی" : "Lead sponsor"}: {trial.company || "—"}</span>
          <span>{fa ? "فاز" : "Phase"}: {trial.trial_phase || "—"}</span>
          <span>{fa ? "نوع مطالعه" : "Study type"}: {trial.study_type || "—"}</span>
          <span>{fa ? "تعداد شرکت‌کنندگان" : "Enrollment"}: {trial.enrollment_count ?? "—"} {trial.enrollment_type || ""}</span>
          <span>{fa ? "شروع" : "Start"}: {date(trial.start_date_raw)}</span>
          <span>{fa ? "تکمیل" : "Completion"}: {date(trial.completion_date_raw)}</span>
          <span>{fa ? "تکمیل اولیه" : "Primary completion"}: {date(trial.primary_completion_date_raw)}</span>
        </div>
        <p><a href={trial.original_url} target="_blank" rel="noopener noreferrer">{fa ? "مشاهده رکورد اصلی در ClinicalTrials.gov" : "View original record on ClinicalTrials.gov"} ↗</a></p>
      </section>

      <div className="trial-intel-grid">
        {outcomes.map(group => (
          <section className="trial-intel-panel" key={group.title}>
            <h2>{group.title}</h2>
            {group.items.length ? <ul>{group.items.map((item, index) => (
              <li key={index}>
                <b>{item.measure}</b>
                {item.description && <p>{item.description}</p>}
                {item.timeFrame && <small>{fa ? "بازه زمانی" : "Time frame"}: {item.timeFrame}</small>}
                {item.population && <small> · {fa ? "جمعیت" : "Population"}: {item.population}</small>}
              </li>
            ))}</ul> : <p>—</p>}
          </section>
        ))}
      </div>

      <section className="trial-intel-panel">
        <h2>{fa ? "همکاران پژوهش" : "Research collaborators"}</h2>
        {trial.collaborators?.length ? <ul>{trial.collaborators.map((item, index) => <li key={index}><b>{item.name}</b>{item.class && <small> · {item.class}</small>}</li>)}</ul> : <p>—</p>}
      </section>
      <section className="trial-intel-panel">
        <h2>{fa ? "تاریخچه تغییرات مشاهده‌شده در PCELL" : "Changes observed by PCELL"}</h2>
        {!record.changesAvailable ? <p>{fa ? "تاریخچه تغییرات موقتاً در دسترس نیست؛ اطلاعات مطالعه نمایش داده می‌شود." : "Change history is temporarily unavailable; trial details are still shown."}</p> : record.changes.length ? <ul>{record.changes.map((change, index) => (
          <li key={index}>
            <b>{change.field_name}</b>
            <small> · {new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" }).format(new Date(change.detected_at))}</small>
            <p>{JSON.stringify(change.old_value)} → {JSON.stringify(change.new_value)}</p>
          </li>
        ))}</ul> : <p>{fa ? "تغییر ثبت‌شده‌ای در تاریخچه قابل نمایش موجود نیست." : "No recorded change events are currently available for display."}</p>}
      </section>
      <p className="intel-disclaimer">
        {fa
          ? "این صفحه بازتاب داده‌های منتشرشده در منبع ثبت کارآزمایی است و جایگزین ارزیابی علمی، پزشکی یا مشاوره درمانی نیست. وضعیت و جزئیات ممکن است در منبع اصلی به‌روزرسانی شوند."
          : "This page summarizes information published in the trial registry. It is not a substitute for scientific or medical assessment. Status and study details may change in the original registry."}
      </p>
    </main>
  );
}
