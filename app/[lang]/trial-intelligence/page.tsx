import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { searchTrialIntelligence } from "@/lib/trial-intelligence";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map(lang => ({ lang })); }

export async function generateMetadata({params}:{params:Promise<{lang:string}>}) {
  const {lang}=await params;
  if(!langs.includes(lang as Lang)) return {};
  const fa=lang==="fa";
  const title=fa?"هوشمندی کارآزمایی‌های بالینی | PCELL":"Clinical Trial Intelligence | PCELL";
  const description=fa
    ?"جست‌وجو و بررسی کارآزمایی‌های بالینی سلول‌درمانی و ژن‌درمانی، پیامدهای مطالعه، حامیان و تاریخچه تغییرات با پیوند به ClinicalTrials.gov."
    :"Search cell and gene therapy clinical trials, study outcomes, sponsors and observed registry changes with links to ClinicalTrials.gov.";
  const canonical=`/${lang}/trial-intelligence`;
  return {
    title,description,
    alternates:{canonical,languages:{fa:"/fa/trial-intelligence",en:"/en/trial-intelligence"}},
    openGraph:{type:"website",siteName:"PCELL",title,description,url:`https://gcelltherapy.ir${canonical}`,locale:fa?"fa_IR":"en_US"},
  };
}

export default async function TrialIntelligence({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ q?: string; nct?: string }>;
}) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const sp = await searchParams;
  const query = (sp.q || "").slice(0, 120);
  const nct = (sp.nct || "").trim().toUpperCase();
  const result = await searchTrialIntelligence(query, nct);
  const trial = result.trials[0];
  const fmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" });
  const labels = fa
    ? { title: "هوش کارآزمایی بالینی", sub: "پیامدها، همکاران و تاریخچه تغییرات ثبت‌شده در رجیستری", search: "جست‌وجو بر اساس عنوان، حامی یا NCT", go: "جست‌وجو", outcomes: "پیامدهای مطالعه", primary: "پیامدهای اولیه", secondary: "پیامدهای ثانویه", collaborators: "همکاران پژوهش", history: "تاریخچه تغییرات مشاهده‌شده", empty: "رکوردی مطابق جست‌وجو پیدا نشد.", unavailable: "اتصال پایگاه داده در دسترس نیست.", sponsor: "حامی اصلی", status: "وضعیت", phase: "فاز", timeframe: "بازه زمانی", source: "مشاهده در ClinicalTrials.gov", all: "همه مطالعات" }
    : { title: "Clinical Trial Intelligence", sub: "Registry outcomes, collaborators and observed change history", search: "Search by title, sponsor or NCT ID", go: "Search", outcomes: "Study outcomes", primary: "Primary outcomes", secondary: "Secondary outcomes", collaborators: "Research collaborators", history: "Observed change history", empty: "No matching records found.", unavailable: "Database connection is unavailable.", sponsor: "Lead sponsor", status: "Status", phase: "Phase", timeframe: "Time frame", source: "View on ClinicalTrials.gov", all: "All studies" };
  const OutcomeList = ({ title, items }: { title: string; items: { measure: string; description?: string; timeFrame?: string }[] }) => <section className="trial-intel-panel"><h2>{title}</h2>{items?.length ? <ul>{items.map((o,i)=><li key={i}><b>{o.measure}</b>{o.description&&<p>{o.description}</p>}{o.timeFrame&&<small>{labels.timeframe}: {o.timeFrame}</small>}</li>)}</ul> : <p>—</p>}</section>;
  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link><p className="eyebrow">PCELL / TRIAL INTELLIGENCE</p><h1>{labels.title}</h1><p className="intel-sub">{labels.sub}</p></div><Link className="intel-lang" href={`/${fa ? "en" : "fa"}/trial-intelligence`}>{fa ? "English" : "فارسی"}</Link></header>
    <form method="get" className="intel-search"><label>{labels.search}<input name="q" defaultValue={query} placeholder="NCT01234567 / CAR-T / Sponsor"/></label><button type="submit">{labels.go}</button></form>
    {!result.available ? <div className="intel-empty">{labels.unavailable}</div> : nct && trial ? <>
      <section className="intel-record"><div className="intel-record-meta"><span>{trial.external_id}</span><span>{trial.trial_status || "—"}</span></div><h2>{trial.title_en}</h2><p>{labels.sponsor}: {trial.company || "—"} · {labels.phase}: {trial.trial_phase || "—"}</p><p>{trial.study_type || "—"} · {trial.enrollment_count ?? "—"} {trial.enrollment_type || ""}</p><p><a href={trial.original_url} target="_blank" rel="noopener noreferrer">{labels.source} ↗</a></p></section>
      <div className="trial-intel-grid"><OutcomeList title={labels.primary} items={trial.primary_outcomes || []}/><OutcomeList title={labels.secondary} items={trial.secondary_outcomes || []}/></div>
      <section className="trial-intel-panel"><h2>{labels.collaborators}</h2>{trial.collaborators?.length ? <ul>{trial.collaborators.map((c,i)=><li key={i}><b>{c.name}</b>{c.class&&<small> · {c.class}</small>}</li>)}</ul> : <p>—</p>}</section>
      <section className="trial-intel-panel"><h2>{labels.history}</h2>{result.changes.length ? <ul>{result.changes.map((c,i)=><li key={i}><b>{c.field_name}</b> · {fmt.format(new Date(c.detected_at))}<p>{JSON.stringify(c.old_value)} → {JSON.stringify(c.new_value)}</p></li>)}</ul> : <p>—</p>}</section>
      <Link className="back-link" href={`/${lang}/trial-intelligence`}>← {labels.all}</Link>
    </> : result.trials.length ? result.trials.map(t=><article className="intel-record" key={t.id}><div className="intel-record-meta"><span>{t.external_id}</span><span>{t.trial_status || "—"}</span></div><h2><Link href={`/${lang}/trial-intelligence/${encodeURIComponent(t.external_id.toUpperCase())}`}>{t.title_en}</Link></h2><p>{t.company || "—"} · {t.trial_phase || "—"} · {t.study_type || "—"}</p><p>{(t.primary_outcomes || []).length} {fa ? "پیامد اولیه" : "primary outcomes"} · {(t.collaborators || []).length} {fa ? "همکار" : "collaborators"}</p></article>) : <div className="intel-empty">{labels.empty}</div>}
  </main>;
}
