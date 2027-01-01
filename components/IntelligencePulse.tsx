"use client";

import { useMemo, useState } from "react";

type PulseItem = {
  id: number;
  title_en: string;
  title_fa: string | null;
  source_type: string;
  source_name: string | null;
  published_at: string | null;
  original_url: string;
};

type Props = { items: PulseItem[]; lang: "fa" | "en"; asOf: string | null };

const ranges = ["7d", "30d", "90d", "all"] as const;
type Range = (typeof ranges)[number];

export default function IntelligencePulse({ items, lang, asOf }: Props) {
  const fa = lang === "fa";
  const [range, setRange] = useState<Range>("30d");
  const labels: Record<string, string> = fa
    ? { clinical_trial: "کارآزمایی", patent: "پتنت", journal: "مقاله", company: "شرکت", news: "خبر" }
    : { clinical_trial: "Clinical trials", patent: "Patents", journal: "Research", company: "Companies", news: "News" };
  const rangeLabels: Record<Range, string> = fa
    ? { "7d": "۷ روز", "30d": "۳۰ روز", "90d": "۹۰ روز", all: "کل رکوردهای تاریخ‌دار در نمونه فعلی" }
    : { "7d": "7 days", "30d": "30 days", "90d": "90 days", all: "All dated records in sample" };

  const data = useMemo(() => {
    const end = asOf ? new Date(asOf) : new Date(0);
    const dated = items
      .map((item) => ({ ...item, date: item.published_at ? new Date(item.published_at) : null }))
      .filter((item) => item.date && !Number.isNaN(item.date.getTime()))
      .sort((a, b) => a.date!.getTime() - b.date!.getTime());
    const days = range === "7d" ? 7 : range === "30d" ? 30 : range === "90d" ? 90 : 0;
    const earliestPublishedBySnapshot = dated.find((item) => item.date! <= end)?.date;
    const start = days ? new Date(end.getTime() - (days - 1) * 86400000) : earliestPublishedBySnapshot ?? end;
    const selected = dated.filter((item) => item.date! <= end && (!days || item.date! >= start));
    const bucketCount = 12;
    const span = Math.max(1, end.getTime() - start.getTime() + 86400000);
    const buckets = Array.from({ length: bucketCount }, (_, index) => {
      const from = start.getTime() + (span * index) / bucketCount;
      const to = start.getTime() + (span * (index + 1)) / bucketCount;
      const count = selected.filter((item) => {
        const time = item.date!.getTime();
        return time >= from && (index === bucketCount - 1 ? time <= to : time < to);
      }).length;
      return { count, label: new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { month: "short", day: "numeric" }).format(new Date(from)) };
    });
    const max = Math.max(1, ...buckets.map((bucket) => bucket.count));
    const categories = Object.keys(labels).map((key) => ({
      key,
      label: labels[key],
      count: selected.filter((item) => item.source_type === key).length,
    })).filter((entry) => entry.count > 0).sort((a, b) => b.count - a.count);
    const latest = [...items].filter((item) => {
      if (!item.published_at) return false;
      const publishedAt = new Date(item.published_at);
      return !Number.isNaN(publishedAt.getTime()) && publishedAt <= end;
    }).sort((a, b) => new Date(b.published_at!).getTime() - new Date(a.published_at!).getTime()).slice(0, 5);
    return { selected, buckets, max, categories, latest, datedCount: dated.length };
  }, [items, range, asOf, fa]);

  const total = data.selected.length;
  const trialCount = data.selected.filter((item) => item.source_type === "clinical_trial").length;
  const sourceCount = new Set(data.selected.map((item) => item.source_name).filter(Boolean)).size;
  const fmt = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const dateFmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { month: "short", day: "numeric" });

  return (
    <section className="pulse-section" aria-labelledby="pulse-title">
      <div className="pulse-heading">
        <div>
          <span className="section-overline">{fa ? "پایش سیگنال‌های علمی" : "CELL THERAPY SIGNALS"}</span>
          <h2 id="pulse-title">{fa ? "نبض تحولات علمی" : "Intelligence activity pulse"}</h2>
          <p>{fa ? "تحلیل تعاملی رکوردهای دریافت‌شده در نمونه فعلی پایگاه" : "Interactive analysis of records in the currently loaded index sample."}</p>
        </div>
        <div className="pulse-asof"><i />{fa ? "آخرین دریافت در نمونه" : "Latest fetch in sample"}<b>{asOf ? dateFmt.format(new Date(asOf)) : (fa ? "نامشخص" : "Unknown")}</b></div>
      </div>

      <div className="pulse-range" role="group" aria-label={fa ? "بازه زمانی" : "Time range"}>
        {ranges.map((value) => (
          <button key={value} type="button" className={range === value ? "is-active" : ""} onClick={() => setRange(value)} aria-pressed={range === value}>
            {rangeLabels[value]}
          </button>
        ))}
      </div>

      <div className="pulse-layout">
        <div className="pulse-main-panel">
          <div className="pulse-kpis">
            <div><span>{fa ? "رکوردهای این بازه" : "Records in range"}</span><strong>{fmt.format(total)}</strong></div>
            <div><span>{fa ? "مطالعات بالینی" : "Clinical trials"}</span><strong>{fmt.format(trialCount)}</strong></div>
            <div><span>{fa ? "منابع متمایز" : "Distinct sources"}</span><strong>{fmt.format(sourceCount)}</strong></div>
          </div>
          <div className="pulse-chart-head">
            <div><b>{fa ? "فعالیت بر اساس تاریخ انتشار" : "Publication-date activity"}</b><small>{fa ? "بر اساس تاریخ انتشار رکوردها" : "Based on record publication dates"}</small></div>
            <span>{fa ? "رکورد / بازه" : "Records / interval"}</span>
          </div>
          <div className="pulse-chart" role="img" aria-label={fa ? "نمودار تعداد رکوردها در طول زمان" : "Record counts over time"}>
            {data.buckets.map((bucket, index) => (
              <div className="pulse-bar-wrap" key={index}>
                <span className="pulse-bar-value">{bucket.count ? fmt.format(bucket.count) : ""}</span>
                <div className="pulse-bar-track"><i style={{ height: `${(bucket.count / data.max) * 100}%` }} /></div>
                <small>{bucket.label}</small>
              </div>
            ))}
          </div>
          <div className="pulse-chart-foot">{fa ? "رکوردهای بدون تاریخ انتشار در نمودار زمانی محاسبه نمی‌شوند." : "Records without a publication date are excluded from the time-series chart."}</div>
        </div>

        <aside className="pulse-side-panel">
          <div className="pulse-side-title"><b>{fa ? "ترکیب حوزه‌ها" : "Signal composition"}</b><span>{fa ? "سهم از رکوردهای تاریخ‌دار" : "Share of dated records"}</span></div>
          {data.categories.length ? data.categories.map((entry) => (
            <div className="pulse-category" key={entry.key}>
              <div><span>{entry.label}</span><b>{fmt.format(entry.count)}</b></div>
              <div className="pulse-category-track"><i style={{ width: `${total ? (entry.count / total) * 100 : 0}%` }} /></div>
            </div>
          )) : <p className="pulse-empty">{fa ? "برای این بازه داده تاریخ‌دار کافی نیست." : "No dated records are available for this range."}</p>}
          <div className="pulse-sample-note">{fa ? `مبنای تحلیل: ${fmt.format(items.length)} رکورد اخیر بارگذاری‌شده` : `Analysis sample: ${fmt.format(items.length)} most recently loaded records`}</div>
        </aside>
      </div>

      <div className="pulse-latest">
        <div className="pulse-latest-head"><b>{fa ? "آخرین رکوردهای دارای تاریخ انتشار" : "Latest published records"}</b><span>{fa ? "از پایگاه فعلی" : "From current index"}</span></div>
        <div className="pulse-latest-list">
          {data.latest.map((item) => (
            <a href={item.original_url} target="_blank" rel="noopener noreferrer" key={item.id}>
              <span className="pulse-signal-dot" />
              <span className="pulse-signal-copy"><b>{fa && item.title_fa ? item.title_fa : item.title_en}</b><small>{labels[item.source_type] || item.source_type} · {item.source_name || "PCELL"}</small></span>
              <span className="pulse-signal-date">{item.published_at ? dateFmt.format(new Date(item.published_at)) : "—"}</span>
              <span className="pulse-signal-arrow">↗</span>
            </a>
          ))}
        </div>
      </div>
      <p className="pulse-disclaimer">{fa ? "این داشبورد، فعالیت نمونه رکوردهای بارگذاری‌شده را نمایش می‌دهد؛ به‌معنای پایش لحظه‌ای کل جهان یا پوشش کامل منابع نیست." : "This dashboard summarizes the currently loaded record sample; it does not represent real-time global surveillance or exhaustive source coverage."}</p>
    </section>
  );
}
