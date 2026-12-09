import type { PipelineStudy } from "@/lib/intelligence";

type Props = { signals: PipelineStudy[]; lang: "fa" | "en" };

export default function CompanyPipelineSnapshot({ signals, lang }: Props) {
  const fa = lang === "fa";
  const trials = signals.filter((item) => item.source_type === "clinical_trial");
  const active = new Set(["RECRUITING", "NOT_YET_RECRUITING", "ACTIVE_NOT_RECRUITING", "ENROLLING_BY_INVITATION"]);
  const activeCount = trials.filter((item) => item.trial_status && active.has(item.trial_status.toUpperCase())).length;
  const phases = new Map<string, number>();
  for (const trial of trials) {
    const phase = trial.trial_phase?.trim() || (fa ? "فاز گزارش نشده" : "Phase not reported");
    phases.set(phase, (phases.get(phase) ?? 0) + 1);
  }
  const missing = fa ? "گزارش نشده" : "Not reported";
  const date = (value: string | null | undefined) => value?.trim() || missing;
  const list = (values: string[] | null | undefined) => values?.length ? values.join(" · ") : missing;
  const label = (en: string, faText: string) => fa ? faText : en;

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
        <Metric label={label("Active / recruiting", "فعال / در حال جذب")} value={activeCount} />
        <Metric label={label("Reported phases", "فازهای گزارش‌شده")} value={phases.size} />
        <Metric label={label("With posted results", "دارای نتایج ثبت‌شده")} value={trials.filter((item) => item.results_available === true).length} />
      </div>

      <div style={{ display: "grid", gap: 12 }}>
        {trials.map((trial) => (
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
      </div>
      <p style={{ margin: "14px 0 0", color: "#6d818b", fontSize: 11, lineHeight: 1.7 }}>
        {label("These are indexed records linked to the organization, not a verified complete product pipeline. Lead-sponsor attribution does not establish product ownership. Registry coverage is bounded; missing fields are not inferred.", "این‌ها رکوردهای نمایه‌شده و پیوندخورده با سازمان هستند، نه فهرست کامل و تأییدشده محصولات در حال توسعه. نام حامی اصلی اثبات‌کننده مالکیت محصول نیست. پوشش رجیستری محدود است و فیلدهای خالی حدس زده نمی‌شوند.")}
      </p>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return <div style={{ border: "1px solid #e1eaed", borderRadius: 10, padding: 10, background: "#f7fafb" }}>
    <span style={{ display: "block", color: "#6b818c", fontSize: 10 }}>{label}</span>
    <strong style={{ display: "block", marginTop: 4, color: "#173746", fontSize: 20 }}>{value}</strong>
  </div>;
}

function Field({ label, value }: { label: string; value: string }) {
  return <div style={{ minWidth: 0 }}>
    <span style={{ display: "block", color: "#718894", fontSize: 10, marginBottom: 3 }}>{label}</span>
    <span style={{ display: "block", color: "#294653", fontSize: 11, lineHeight: 1.6, overflowWrap: "anywhere" }}>{value}</span>
  </div>;
}
