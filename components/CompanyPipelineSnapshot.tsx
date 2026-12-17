"use client";

import { useMemo, useState } from "react";
import type { PipelineStudy } from "@/lib/intelligence";
import { getTrialStatuses, matchesTrialFilters, summarizeTrials, summarizeTrialCompleteness } from "@/lib/pipeline-utils.mjs";

type Props = { trials: PipelineStudy[]; lang: "fa" | "en" };

export default function CompanyPipelineSnapshot({ trials, lang }: Props) {
  const fa = lang === "fa";
  const summary = useMemo(() => summarizeTrials(trials), [trials]);
  const activeCount = summary.active;
  const completeness = useMemo(() => summarizeTrialCompleteness(trials), [trials]);
  const missing = fa ? "گزارش نشده" : "Not reported";
  const date = (value: unknown) => {
    if (typeof value === "string") return value.trim() || missing;
    if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString().slice(0, 10);
    return missing;
  };
  const list = (values: unknown) => {
    if (!Array.isArray(values)) return missing;
    const labels = values.filter((value): value is string => typeof value === "string" && Boolean(value.trim()));
    return labels.length ? labels.join(" · ") : missing;
  };
  const label = (en: string, faText: string) => fa ? faText : en;
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const filteredTrials = useMemo(
    () => trials.filter((trial) => matchesTrialFilters(trial, { query, status: statusFilter })),
    [trials, statusFilter, query],
  );
  const statuses = useMemo(() => getTrialStatuses(trials), [trials]);

  if (!trials.length) return null;

  return (
    <section aria-labelledby="company-pipeline-heading" style={{ margin: "24px 0", border: "1px solid #dbe5e9", borderRadius: 16, padding: 18, background: "#fff", color: "#18313d", boxShadow: "0 8px 24px rgba(18,48,60,.05)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <div>
          <p style={{ margin: 0, color: "#0f8b83", fontSize: 11, fontWeight: 800, letterSpacing: ".12em" }}>CLINICAL PIPELINE</p>
          <h2 id="company-pipeline-heading" style={{ margin: "5px 0", fontSize: 20, color: "#173746" }}>{label("Structured clinical-trial records", "اطلاعات ساختاریافته کارآزمایی‌های بالینی")}</h2>
          <p style={{ margin: 0, color: "#607985", fontSize: 12 }}>{label("Registry fields attached to records linked to this organization.", "فیلدهای ثبت‌شده در رکوردهایی که به این سازمان پیوند خورده‌اند.")}</p>
        </div>
        <span style={{ borderRadius: 999, padding: "6px 10px", background: "#e8f6f4", color: "#087c75", fontSize: 12, fontWeight: 700 }}>{trials.length} {label("records", "رکورد")}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 9, marginBottom: 16 }}>
        <Metric label={label("Active studies", "مطالعات فعال")} value={activeCount} />
        <Metric label={label("Currently recruiting", "در حال جذب شرکت‌کننده")} value={summary.recruiting} />
        <Metric label={label("Reported phases", "فازهای گزارش‌شده")} value={summary.phaseCount} />
        <Metric label={label("With posted results", "دارای نتایج ثبت‌شده")} value={summary.withResults} />
        <Metric label={label("Average field completeness", "میانگین تکمیل فیلدها")} value={completeness.averagePercent} suffix="%" />
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "4px 0 14px" }}>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={label("Search trials, conditions, interventions…", "جست‌وجوی کارآزمایی، بیماری یا مداخله…")} aria-label={label("Search trials", "جست‌وجوی کارآزمایی‌ها")} style={{ flex: "1 1 240px", minWidth: 0, border: "1px solid #d8e4e8", borderRadius: 9, padding: "9px 11px", color: "#18313d", background: "#fff" }} />
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label={label("Filter by trial status", "فیلتر وضعیت مطالعه")} style={{ border: "1px solid #d8e4e8", borderRadius: 9, padding: "9px 11px", color: "#294653", background: "#fff" }}>
          <option value="all">{label("All statuses", "همه وضعیت‌ها")}</option>
          {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
      </div>
      <p aria-live="polite" style={{ margin: "0 0 10px", color: "#718894", fontSize: 11 }}>{label("Showing", "نمایش")} {filteredTrials.length.toLocaleString(fa ? "fa-IR" : "en-US")} {label("of", "از")} {trials.length.toLocaleString(fa ? "fa-IR" : "en-US")} {label("linked records", "رکورد پیوندخورده")}</p>
      <div style={{ display: "grid", gap: 12 }}>
        {filteredTrials.map((trial) => (
          <article key={trial.id} style={{ border: "1px solid #e3ebee", borderRadius: 12, padding: 14, background: "#fbfdfe" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
              <div style={{ minWidth: 0, flex: "1 1 280px" }}>
                <h3 style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: "#173746" }}>{trial.title_en}</h3>
                {trial.external_id && <p style={{ margin: "4px 0 0", color: "#718894", fontSize: 11 }}>{trial.external_id}</p>}
              </div>
              <span style={{ borderRadius: 8, padding: "5px 8px", background: "#eef4f6", color: "#355564", fontSize: 11 }}>{trial.trial_phase || missing}</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: "10px 14px", marginTop: 13 }}>
              <Field label={label("Status", "وضعیت")} value={trial.trial_status || missing} />
              <Field label={label("Study type", "نوع مطالعه")} value={trial.study_type || missing} />
              <Field label={label("Enrollment target", "تعداد هدف جذب")} value={trial.enrollment_count == null ? missing : trial.enrollment_count.toLocaleString(fa ? "fa-IR" : "en-US")} />
              <Field label={label("Start date", "تاریخ شروع")} value={date(trial.start_date)} />
              <Field label={label("Completion date", "تاریخ تکمیل")} value={date(trial.completion_date)} />
              <Field label={label("Results", "نتایج")} value={trial.results_available == null ? missing : trial.results_available ? label("Posted", "ثبت شده") : label("Not indicated", "گزارش نشده")} />
              <Field label={label("Countries", "کشورها")} value={list(trial.countries)} />
              <Field label={label("Conditions", "بیماری‌ها / اندیکاسیون‌ها")} value={list(trial.conditions)} />
              <Field label={label("Interventions", "مداخلات")} value={list(trial.interventions)} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 12, paddingTop: 10, borderTop: "1px solid #e7eef0" }}>
              <span style={{ color: "#718894", fontSize: 10 }}>{label("Link basis", "مبنای پیوند")}: {trial.evidence_field || missing}{trial.evidence_value ? ` · ${trial.evidence_value}` : ""}{trial.link_confidence ? ` · ${trial.link_confidence}` : ""}</span>
              <a href={trial.original_url} target="_blank" rel="noreferrer" style={{ color: "#087f78", fontSize: 12, fontWeight: 700, textDecoration: "none" }}>{label("Open registry record ↗", "مشاهده رکورد اصلی ↗")}</a>
            </div>
          </article>
        ))}
        {filteredTrials.length === 0 && <p style={{ color: "#718894", fontSize: 12 }}>{label("No matching trial records.", "رکوردی با این فیلتر پیدا نشد.")}</p>}
      </div>
      <p style={{ margin: "14px 0 0", color: "#6d818b", fontSize: 11, lineHeight: 1.7 }}>
        {label("These are indexed records linked to the organization, not a verified complete product pipeline. Lead-sponsor attribution does not establish product ownership. Registry coverage is bounded; missing fields are not inferred. Average field completeness measures whether ten selected registry fields are populated; it is not a measure of evidence quality or study quality.", "این‌ها رکوردهای نمایه‌شده و پیوندخورده با سازمان هستند، نه فهرست کامل و تأییدشده محصولات در حال توسعه. نام حامی اصلی اثبات‌کننده مالکیت محصول نیست. پوشش رجیستری محدود است و فیلدهای خالی حدس زده نمی‌شوند. میانگین تکمیل فیلدها فقط پر بودن ده فیلد منتخب رجیستری را می‌سنجد و معیار کیفیت شواهد یا کیفیت مطالعه نیست.")}
      </p>
    </section>
  );
}

function Metric({ label, value, suffix = "" }: { label: string; value: number; suffix?: string }) {
  return <div style={{ border: "1px solid #e1eaed", borderRadius: 10, padding: 10, background: "#f7fafb" }}>
    <span style={{ display: "block", color: "#6b818c", fontSize: 10 }}>{label}</span>
    <strong style={{ display: "block", marginTop: 4, color: "#173746", fontSize: 20 }}>{value}{suffix}</strong>
  </div>;
}

function Field({ label, value }: { label: string; value: string }) {
  return <div style={{ minWidth: 0 }}>
    <span style={{ display: "block", color: "#718894", fontSize: 10, marginBottom: 3 }}>{label}</span>
    <span style={{ display: "block", color: "#294653", fontSize: 11, lineHeight: 1.6, overflowWrap: "anywhere" }}>{value}</span>
  </div>;
}
