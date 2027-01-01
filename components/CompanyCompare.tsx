"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { CompanyProfile } from "@/lib/intelligence";
import { companyEvidenceShare } from "@/lib/company-intelligence-utils.mjs";

type Props = { companies: CompanyProfile[]; lang: "fa" | "en" };
const slug = (name: string) => encodeURIComponent(name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));

export default function CompanyCompare({ companies, lang }: Props) {
  const fa = lang === "fa";
  const [selected, setSelected] = useState<string[]>([]);
  const number = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const date = useMemo(() => new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" }), [fa]);
  const chosen = useMemo(() => selected.map((key) => companies.find((company) => (company.entity_key || company.company) === key)).filter((company): company is CompanyProfile => Boolean(company)), [companies, selected]);
  const toggle = (key: string) => setSelected((current) => current.includes(key) ? current.filter((item) => item !== key) : current.length < 5 ? [...current, key] : current);
  const exportCsv = () => {
    const headers = [fa ? "شاخص" : "Metric", ...chosen.map((company) => company.company)];
    const rows = [
      [fa ? "کل سیگنال‌های نمایه‌شده" : "Total indexed signals", ...chosen.map((company) => company.total_signals)],
      [fa ? "رکوردهای کارآزمایی" : "Clinical-trial records", ...chosen.map((company) => company.trials)],
      [fa ? "رکوردهای پتنت" : "Patent records", ...chosen.map((company) => company.patents)],
      [fa ? "سیگنال‌های نظارتی" : "Regulatory signals", ...chosen.map((company) => company.regulatory)],
      [fa ? "رکوردهای خبر/شرکت" : "News / company records", ...chosen.map((company) => company.news)],
      [fa ? "سهم کارآزمایی از کل رکوردها (%)" : "Trial records (% of total)", ...chosen.map((company) => companyEvidenceShare(company.trials, company.total_signals) ?? "")],
      [fa ? "سهم پتنت از کل رکوردها (%)" : "Patent records (% of total)", ...chosen.map((company) => companyEvidenceShare(company.patents, company.total_signals) ?? "")],
      [fa ? "سهم نظارتی از کل رکوردها (%)" : "Regulatory records (% of total)", ...chosen.map((company) => companyEvidenceShare(company.regulatory, company.total_signals) ?? "")],
      [fa ? "آخرین فعالیت" : "Latest indexed activity", ...chosen.map((company) => company.latest_at ?? "")],
      [fa ? "رکوردهای دارای نام منبع (%)" : "Records with named source (%)", ...chosen.map((company) => company.total_signals > 0 && company.source_attributed_signals != null ? Math.round(company.source_attributed_signals / company.total_signals * 100) : "")],
      [fa ? "رکوردهای دارای تاریخ (%)" : "Records with publication date (%)", ...chosen.map((company) => company.total_signals > 0 && company.dated_signals != null ? Math.round(company.dated_signals / company.total_signals * 100) : "")],
    ];
    const safeCell = (value: string | number | null) => {
      let text = String(value ?? "");
      if (/^\s*[=+\-@]/.test(text)) text = "'" + text;
      return '"' + text.replace(/"/g, '""') + '"';
    };
    const csv = [headers, ...rows].map((row) => row.map((value) => safeCell(value)).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "pcell-company-comparison.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const metrics: { key: keyof CompanyProfile; label: string }[] = [
    { key: "total_signals", label: fa ? "کل سیگنال‌های نمایه‌شده" : "Total indexed signals" },
    { key: "trials", label: fa ? "رکوردهای کارآزمایی" : "Clinical-trial records" },
    { key: "patents", label: fa ? "رکوردهای پتنت" : "Patent records" },
    { key: "regulatory", label: fa ? "سیگنال‌های نظارتی" : "Regulatory signals" },
    { key: "news", label: fa ? "رکوردهای خبر/شرکت" : "News / company records" },
  ];
  return (
    <section className="company-compare" aria-label={fa ? "مقایسه شواهد سازمان‌ها" : "Organization evidence comparison"}>
      <div className="company-compare-heading">
        <div><p className="eyebrow">COMPETITIVE INTELLIGENCE</p><h2>{fa ? "مقایسه پوشش شواهد سازمان‌ها" : "Organization evidence coverage comparison"}</h2>
          <p>{fa ? "دو تا پنج سازمان را انتخاب کنید تا پوشش رکوردهای نمایه‌شده را کنار هم ببینید؛ این مقایسه رتبه‌بندی تجاری یا علمی نیست." : "Select 2–5 organizations to compare indexed-record coverage; this is not a commercial or scientific ranking."}</p></div>
        <span>{number.format(chosen.length)} / 5</span>
      </div>
      <div className="company-compare-picker" role="group" aria-label={fa ? "انتخاب سازمان‌ها" : "Choose organizations"}>
        {companies.map((company) => {
          const key = company.entity_key || company.company;
          const active = selected.includes(key);
          return <button key={key} type="button" className={active ? "is-selected" : ""} onClick={() => toggle(key)} aria-pressed={active} disabled={!active && selected.length >= 5}>
            <span aria-hidden="true">{active ? "✓" : "+"}</span>{company.company}
          </button>;
        })}
      </div>
      {chosen.length < 2 ? <div className="company-compare-empty">{fa ? "برای شروع، حداقل دو سازمان را انتخاب کنید." : "Choose at least two organizations to start comparing."}</div> : <>
        <div className="company-compare-table-wrap" role="region" aria-label={fa ? "جدول مقایسه" : "Comparison table"} tabIndex={0}>
          <table className="company-compare-table">
            <thead><tr><th>{fa ? "شاخص" : "Metric"}</th>{chosen.map((company) => <th key={company.entity_key || company.company}><Link href={`/${lang}/companies/${slug(company.company)}`}>{company.company}</Link></th>)}</tr></thead>
            <tbody>
              {metrics.map((metric) => <tr key={metric.key}><th scope="row">{metric.label}</th>{chosen.map((company) => { const count = Number(company[metric.key] || 0); const share = metric.key === "total_signals" ? null : companyEvidenceShare(count, company.total_signals); return <td key={company.entity_key || company.company}><strong>{number.format(count)}</strong>{share !== null && <small className="company-compare-share">{number.format(share)}% {fa ? "از کل رکوردها" : "of indexed records"}</small>}</td>; })}</tr>)}
              <tr><th scope="row">{fa ? "آخرین فعالیت ثبت‌شده" : "Latest indexed activity"}</th>{chosen.map((company) => <td key={company.entity_key || company.company}>{company.latest_at ? date.format(new Date(company.latest_at)) : fa ? "نامشخص" : "Not available"}</td>)}</tr>
              <tr><th scope="row">{fa ? "پوشش نام منبع" : "Named-source coverage"}</th>{chosen.map((company) => { const value = company.total_signals > 0 && company.source_attributed_signals != null ? Math.round(company.source_attributed_signals / company.total_signals * 100) : null; return <td key={company.entity_key || company.company}>{value === null ? (fa ? "نامشخص" : "Not available") : number.format(value) + "%"}</td>; })}</tr>
              <tr><th scope="row">{fa ? "پوشش تاریخ انتشار" : "Publication-date coverage"}</th>{chosen.map((company) => { const value = company.total_signals > 0 && company.dated_signals != null ? Math.round(company.dated_signals / company.total_signals * 100) : null; return <td key={company.entity_key || company.company}>{value === null ? (fa ? "نامشخص" : "Not available") : number.format(value) + "%"}</td>; })}</tr>
              <tr><th scope="row">{fa ? "تازگی آخرین رکورد" : "Latest-record freshness"}</th>{chosen.map((company) => { const timestamp = company.latest_at ? new Date(company.latest_at).getTime() : NaN; const age = Number.isFinite(timestamp) ? Math.max(0, Math.floor((Date.now() - timestamp) / 86400000)) : null; const label = age === null ? (fa ? "نامشخص" : "Not available") : age <= 30 ? (fa ? "تازه · ۳۰ روز اخیر" : "Recent · ≤30 days") : age <= 90 ? (fa ? "متوسط · ۳۱ تا ۹۰ روز" : "Aging · 31–90 days") : (fa ? "قدیمی · بیش از ۹۰ روز" : "Stale · >90 days"); return <td key={company.entity_key || company.company}>{label}</td>; })}</tr>
            </tbody>
          </table>
        </div>
        <section className="company-compare-scorecard" aria-label={fa ? "نمایه مقایسه شواهد" : "Evidence comparison scorecard"}>
          <div className="company-compare-scorecard-head">
            <div>
              <p className="eyebrow">EVIDENCE FOOTPRINT</p>
              <h3>{fa ? "نمایه شواهد به تفکیک دسته" : "Indexed evidence by category"}</h3>
              <p>{fa ? "نوارها هر شرکت را نسبت به بیشترین تعداد در همین انتخاب‌ها مقایسه می‌کنند؛ امتیاز کیفیت یا رتبه‌بندی شرکت نیستند." : "Bars compare each company with the highest count in this selection. They are not quality scores or company rankings."}</p>
            </div>
          </div>
          <div className="company-compare-scorecard-grid">
            {metrics.map((metric) => {
              const values = chosen.map((company) => Number(company[metric.key] ?? 0));
              const max = Math.max(0, ...values);
              return <article className="company-compare-scorecard-metric" key={metric.key}>
                <h4>{metric.label}</h4>
                {chosen.map((company) => {
                  const value = Number(company[metric.key] ?? 0);
                  const width = max > 0 ? Math.round((value / max) * 100) : 0;
                  return <div className="company-compare-scorecard-row" key={company.entity_key || company.company}>
                    <div className="company-compare-scorecard-label"><span>{company.company}</span><strong>{number.format(value)}</strong></div>
                    <div className="company-compare-scorecard-track" role="img" aria-label={company.company + ": " + value + " " + (fa ? "رکورد" : "records") + ", " + width + "% of selected maximum"}>
                      <span style={{ width: width + "%" }} />
                    </div>
                  </div>;
                })}
              </article>;
            })}
          </div>
        </section>
        <section className="company-compare-traceability">
          <div className="company-compare-scorecard-head">
            <p className="eyebrow">{fa ? "DATA TRACEABILITY" : "DATA TRACEABILITY"}</p>
            <h3>{fa ? "پوشش منشأ و تاریخ رکوردها" : "Source and date coverage"}</h3>
            <p>{fa ? "درصدها از تعداد رکوردهای نمایه‌شده هر شرکت محاسبه می‌شوند؛ نام منبع یا تاریخ ثبت‌شده، به‌تنهایی اعتبار علمی رکورد را تضمین نمی‌کند." : "Percentages use each company’s indexed-record count as the denominator. A named source or date alone does not establish scientific validity."}</p>
          </div>
          <div className="company-compare-traceability-grid">
            {chosen.map((company) => {
              const sourcePct = company.total_signals > 0 && company.source_attributed_signals != null ? Math.round(company.source_attributed_signals / company.total_signals * 100) : null;
              const datedPct = company.total_signals > 0 && company.dated_signals != null ? Math.round(company.dated_signals / company.total_signals * 100) : null;
              return <article key={company.entity_key || company.company}>
                <h4>{company.company}</h4>
                <div><span>{fa ? "نام منبع" : "Named source"}</span><strong>{sourcePct === null ? "—" : number.format(sourcePct) + "%"}</strong></div>
                <div className="company-compare-scorecard-track"><span style={{ width: (sourcePct ?? 0) + "%" }} /></div>
                <div><span>{fa ? "تاریخ انتشار" : "Publication date"}</span><strong>{datedPct === null ? "—" : number.format(datedPct) + "%"}</strong></div>
                <div className="company-compare-scorecard-track"><span style={{ width: (datedPct ?? 0) + "%" }} /></div>
              </article>;
            })}
          </div>
        </section>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="company-compare-reset" onClick={exportCsv}>{fa ? "خروجی CSV" : "Export CSV"} ↓</button>
          <button type="button" className="company-compare-reset" onClick={() => setSelected([])}>{fa ? "پاک‌کردن انتخاب‌ها" : "Clear selection"}</button>
        </div>
      </>}
      <p className="company-compare-note">{fa ? "درصدهای جدول سهم هر دسته از کل رکوردهای نمایه‌شده همان شرکت‌اند؛ دسته‌ها ممکن است هم‌پوشانی داشته باشند. نوارهای نمایه فقط نسبت تعداد رکورد هر دسته به بیشترین مقدار در شرکت‌های انتخاب‌شده را نشان می‌دهند. درصدهای ردیابی‌پذیری وجود نام منبع یا تاریخ انتشار را نشان می‌دهند و تازگی بر اساس آخرین تاریخ انتشار نمایه‌شده است، نه زمان آخرین اجرای گردآورنده. این شاخص‌ها پوشش داده‌های نمایه‌شده PCELL هستند، نه سهم بازار، ارزش‌گذاری، مالکیت فعلی پتنت، کیفیت شواهد یا برتری علمی/بالینی. صفر به معنی نبود رکورد در مجموعه بارگذاری‌شده است، نه اثبات نبود فعالیت واقعی." : "Table percentages show each category as a share of that company’s indexed records; categories may overlap. Scorecard bars show each category count relative to the highest count among selected companies. Traceability percentages indicate whether a record has a named source or publication date; freshness uses the latest indexed publication date and is not a measure of collector uptime. These are PCELL indexed-data coverage indicators, not market share, valuation, current patent ownership, evidence quality, or scientific/clinical superiority. Zero means no record in the loaded dataset, not proof of no real-world activity."}</p>
    </section>
  );
}
