"use client";

import { useMemo } from "react";
import type { AtlasTrial } from "@/lib/atlas";

type Props = { trials: AtlasTrial[]; lang: "fa" | "en" };

const areaRules: Array<{ key: string; fa: string; en: string; terms: string[] }> = [
  { key: "oncology", fa: "انکولوژی و بدخیمی‌ها", en: "Oncology & malignancies", terms: ["cancer", "tumor", "tumour", "leukemia", "leukaemia", "lymphoma", "myeloma", "carcinoma", "sarcoma", "oncolog"] },
  { key: "hematology", fa: "بیماری‌های خونی", en: "Hematologic disorders", terms: ["hematolog", "haematolog", "sickle cell", "thalassemia", "hemophilia", "anaemia", "anemia"] },
  { key: "autoimmune", fa: "خودایمنی و التهاب", en: "Autoimmune & inflammatory", terms: ["autoimmune", "lupus", "arthritis", "multiple sclerosis", "crohn", "ulcerative colitis", "inflammatory"] },
  { key: "neurology", fa: "نورولوژی و نورودژنراتیو", en: "Neurology & neurodegeneration", terms: ["parkinson", "alzheimer", "stroke", "spinal cord", "neurolog", "amyotrophic", "multiple sclerosis"] },
  { key: "cardiovascular", fa: "قلب و عروق", en: "Cardiovascular", terms: ["cardiac", "heart", "myocardial", "cardiovascular", "ischemic", "ischaemic"] },
  { key: "metabolic", fa: "متابولیک و دیابت", en: "Metabolic & diabetes", terms: ["diabetes", "metabolic", "pancrea", "obesity"] },
  { key: "musculoskeletal", fa: "استخوان، مفصل و عضله", en: "Bone, joint & muscle", terms: ["osteoarthritis", "bone", "cartilage", "tendon", "muscle", "orthopedic", "orthopaedic"] },
  { key: "other", fa: "سایر / طبقه‌بندی‌نشده", en: "Other / unclassified", terms: [] },
];

const phases = ["EARLY_PHASE1", "PHASE1", "PHASE2", "PHASE3", "PHASE4", "NA"];
const phaseName = (phase: string, fa: boolean) => {
  const labels: Record<string, string> = { EARLY_PHASE1: fa ? "فاز اولیه ۱" : "Early phase 1", PHASE1: fa ? "فاز ۱" : "Phase 1", PHASE2: fa ? "فاز ۲" : "Phase 2", PHASE3: fa ? "فاز ۳" : "Phase 3", PHASE4: fa ? "فاز ۴" : "Phase 4", NA: fa ? "نامشخص / بدون فاز" : "Not applicable / unknown" };
  return labels[phase] ?? phase;
};

function getArea(trial: AtlasTrial) {
  const text = `${trial.title} ${trial.conditions.join(" ")}`.toLowerCase();
  return areaRules.find((area) => area.terms.length && area.terms.some((term) => text.includes(term)))?.key ?? "other";
}

export default function AtlasTrendInsights({ trials, lang }: Props) {
  const fa = lang === "fa";
  const number = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const metrics = useMemo(() => {
    const now = new Date();
    const recentCutoff = new Date(now); recentCutoff.setDate(now.getDate() - 365);
    const priorCutoff = new Date(now); priorCutoff.setDate(now.getDate() - 730);
    const dated = trials.map((trial) => ({ trial, date: trial.firstPosted ? new Date(`${trial.firstPosted}T00:00:00Z`) : null }))
      .filter((item): item is { trial: AtlasTrial; date: Date } => !!item.date && !Number.isNaN(item.date.getTime()));
    const recent = dated.filter((item) => item.date >= recentCutoff);
    const prior = dated.filter((item) => item.date >= priorCutoff && item.date < recentCutoff);
    const countryCounts = (items: typeof dated) => {
      const counts = new Map<string, number>();
      items.forEach(({ trial }) => {
        const countries = new Set(trial.locations.map((location) => location.country).filter(Boolean));
        countries.forEach((country) => counts.set(country, (counts.get(country) ?? 0) + 1));
      });
      return counts;
    };
    const recentCountries = countryCounts(recent);
    const priorCountries = countryCounts(prior);
    const countries = [...recentCountries.entries()].map(([name, current]) => {
      const previous = priorCountries.get(name) ?? 0;
      const delta = previous ? ((current - previous) / previous) * 100 : current ? 100 : 0;
      return { name, current, previous, delta };
    }).sort((a, b) => b.current - a.current).slice(0, 6);
    const areaCounts = new Map<string, number>();
    trials.forEach((trial) => { const area = getArea(trial); areaCounts.set(area, (areaCounts.get(area) ?? 0) + 1); });
    const areas = [...areaCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    const phaseCounts = new Map<string, number>();
    trials.forEach((trial) => trial.phase.forEach((phase) => phaseCounts.set(phase, (phaseCounts.get(phase) ?? 0) + 1)));
    const maxPhase = Math.max(1, ...phaseCounts.values());
    return { recentCount: recent.length, priorCount: prior.length, countries, areas, phaseCounts, maxPhase, datedCount: dated.length };
  }, [trials]);

  const areaLabel = (key: string) => areaRules.find((area) => area.key === key)?.[fa ? "fa" : "en"] ?? key;
  const deltaLabel = (delta: number, previous: number) => previous === 0 ? (fa ? "مبنای مقایسه ندارد" : "No prior baseline") : `${delta > 0 ? "+" : ""}${Math.round(delta)}%`;

  return (
    <section className="atlas-trends" dir={fa ? "rtl" : "ltr"}>
      <div className="atlas-trends-head">
        <div><span className="section-overline">{fa ? "RESEARCH MOMENTUM & PIPELINE" : "RESEARCH MOMENTUM & PIPELINE"}</span>
          <h2>{fa ? "نبض روندهای توسعه سلول‌درمانی" : "Cell therapy trend intelligence"}</h2>
          <p>{fa ? "تحلیل اکتشافی از نمونه مطالعات بازیابی‌شده؛ برای کشف سیگنال‌ها، نه رتبه‌بندی قطعی بازار." : "Exploratory signals from the retrieved study sample — designed for discovery, not definitive market rankings."}</p>
        </div>
        <span className="atlas-trends-sample">{number.format(trials.length)} {fa ? "مطالعه در نمونه" : "studies in sample"}</span>
      </div>

      <div className="atlas-trend-grid">
        <article className="atlas-trend-card atlas-momentum-card">
          <div className="atlas-trend-card-head"><b>{fa ? "شتاب ثبت مطالعات" : "Study registration momentum"}</b><span>{fa ? "۱۲ ماه اخیر در برابر ۱۲ ماه قبل" : "Latest 12 months vs previous 12 months"}</span></div>
          <div className="atlas-momentum-values">
            <div><small>{fa ? "۱۲ ماه اخیر" : "Latest 12 months"}</small><strong>{number.format(metrics.recentCount)}</strong></div>
            <div><small>{fa ? "۱۲ ماه قبل" : "Previous 12 months"}</small><strong>{number.format(metrics.priorCount)}</strong></div>
          </div>
          <div className="atlas-momentum-track"><i style={{ width: `${Math.min(100, metrics.recentCount / Math.max(1, metrics.recentCount + metrics.priorCount) * 100)}%` }} /></div>
          <p>{fa ? `تاریخ ثبت اولیه برای ${number.format(metrics.datedCount)} مطالعه در دسترس بود.` : `First-posted dates were available for ${number.format(metrics.datedCount)} studies.`}</p>
        </article>

        <article className="atlas-trend-card">
          <div className="atlas-trend-card-head"><b>{fa ? "حوزه‌های درمانی پرتکرار" : "Most represented therapeutic areas"}</b><span>{fa ? "بر اساس عنوان و شرایط ثبت‌شده" : "Classified from titles & conditions"}</span></div>
          <div className="atlas-trend-bars">{metrics.areas.map(([key, count]) => <div className="atlas-trend-bar-row" key={key}><span>{areaLabel(key)}</span><div><i style={{ width: `${count / Math.max(1, ...metrics.areas.map((item) => item[1])) * 100}%` }} /></div><b>{number.format(count)}</b></div>)}</div>
        </article>

        <article className="atlas-trend-card">
          <div className="atlas-trend-card-head"><b>{fa ? "مقایسه مراحل توسعه بالینی" : "Clinical development phase mix"}</b><span>{fa ? "تعداد مطالعات یکتا در نمونه" : "Unique studies in retrieved sample"}</span></div>
          <div className="atlas-phase-bars">{phases.map((phase) => { const count = metrics.phaseCounts.get(phase) ?? 0; return <div className="atlas-phase-row" key={phase}><span>{phaseName(phase, fa)}</span><div><i style={{ width: `${count / metrics.maxPhase * 100}%` }} /></div><b>{number.format(count)}</b></div>; })}</div>
        </article>

        <article className="atlas-trend-card atlas-country-trend-card">
          <div className="atlas-trend-card-head"><b>{fa ? "کشورهای فعال در ثبت‌های جدید" : "Countries in recent registrations"}</b><span>{fa ? "بر اساس تاریخ ثبت اولیه" : "By first-posted date"}</span></div>
          {metrics.countries.length ? <div className="atlas-country-trends">{metrics.countries.map((country) => <div className="atlas-country-trend" key={country.name}><span>{country.name}</span><b>{number.format(country.current)}</b><small className={country.delta > 0 && country.previous > 0 ? "positive" : country.delta < 0 ? "negative" : ""}>{deltaLabel(country.delta, country.previous)}</small></div>)}</div> : <p className="atlas-trend-empty">{fa ? "تاریخ ثبت کافی برای تحلیل روند کشورها موجود نیست." : "Not enough dated records to estimate country trends."}</p>}
        </article>
      </div>
      <p className="atlas-trends-note">{fa ? "محدودیت روش‌شناختی: ClinicalTrials.gov یک رجیستری واحد است؛ نمونه فعلی از چهار عبارت جست‌وجو و حداکثر ۲۵۰ رکورد برای هر عبارت ساخته شده و فقط مطالعات دارای حداقل یک مرکز ژئوکدشده وارد اطلس شده‌اند. طبقه‌بندی حوزه درمانی بر پایه کلیدواژه‌های عنوان/شرایط است. درصد تغییر کشورها فقط در صورت وجود داده هر دو بازه محاسبه می‌شود و به‌دلیل نمونه‌گیری محدود، نماینده کل فعالیت جهانی نیست." : "Method note: this is one registry (ClinicalTrials.gov), using four search terms with up to 250 records per term; only trials with at least one geocoded site enter the atlas. Therapeutic areas are keyword-classified from titles/conditions. Country change is estimated only where both periods have data and is not representative of all global activity."}</p>
    </section>
  );
}
