import type { CompanyTrialChangeEvent } from "@/lib/intelligence";
import { classifyTrialChangeEvent, groupTrialChangeFields } from "@/lib/company-intelligence-utils.mjs";

type Props = {
  events: CompanyTrialChangeEvent[];
  available: boolean;
  lang: "fa" | "en";
};

const fieldLabels: Record<string, [string, string]> = {
  title: ["عنوان مطالعه", "Study title"],
  summary: ["خلاصه", "Summary"],
  phase: ["فاز", "Phase"],
  sponsor: ["حامی مطالعه", "Study sponsor"],
  status: ["وضعیت", "Status"],
  study_type: ["نوع مطالعه", "Study type"],
  enrollment_count: ["تعداد جذب", "Enrollment"],
  start_date: ["تاریخ شروع", "Start date"],
  completion_date: ["تاریخ تکمیل", "Completion date"],
  conditions: ["بیماری‌ها/شرایط", "Conditions"],
  interventions: ["مداخلات", "Interventions"],
  countries: ["کشورها", "Countries"],
  results_available: ["نتایج در دسترس", "Results available"],
};

const categoryLabels: Record<string, [string, string]> = {
  status: ["وضعیت مطالعه", "Study status"],
  enrollment: ["جذب نمونه", "Enrollment"],
  timeline: ["زمان‌بندی", "Timeline"],
  outcomes: ["شاخص‌های پیامد", "Outcome measures"],
  collaboration: ["همکاران", "Collaborators"],
  interventions: ["مداخلات", "Interventions"],
  geography: ["موقعیت جغرافیایی", "Geography"],
  results_availability: ["دسترسی به نتایج", "Results availability"],
  trial_design: ["طراحی مطالعه", "Study design"],
  record_metadata: ["فراداده رکورد", "Record metadata"],
  other: ["سایر تغییرات", "Other changes"],
};

function displayValue(value: unknown, empty: string) {
  if (value === null || value === undefined || value === "") return empty;
  if (Array.isArray(value)) return value.length ? value.map(String).join(" · ") : empty;
  if (typeof value === "boolean") return value ? "Yes / بله" : "No / خیر";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default function CompanyChangeFeed({ events, available, lang }: Props) {
  const fa = lang === "fa";
  const number = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const date = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium", timeStyle: "short" });
  const empty = fa ? "ثبت نشده" : "Not recorded";

  return (
    <section className="intel-section" aria-label={fa ? "تغییرات ثبت‌شده کارآزمایی‌های شرکت" : "Company trial change history"}>
      <div className="intel-section-head">
        <div><p className="eyebrow">COMPANY CHANGE DETECTION</p><h2>{fa ? "تغییرات مشاهده‌شده در کارآزمایی‌ها" : "Observed clinical-trial changes"}</h2></div>
        <span>{number.format(events.length)} {fa ? "تغییر" : "changes"}</span>
      </div>
      <p className="intel-disclaimer">
        {fa
          ? "این موارد از مقایسه نسخه‌های متوالی رکوردهای ClinicalTrials.gov توسط پایشگر ثبت شده‌اند؛ زمان تشخیص، زمان مشاهده تغییر در پایگاه است و لزوماً زمان وقوع تغییر نیست."
          : "These events are recorded by comparing successive ClinicalTrials.gov snapshots. Detection time is when the monitor observed the change, not necessarily when the change occurred."}
      </p>
      <p className="intel-disclaimer">
        {fa
          ? "تاریخچه هر مطالعه از نخستین snapshot ثبت‌شده توسط پایشگر آغاز می‌شود؛ تغییرات پیش از ایجاد این نقطه مبنا قابل بازسازی نیستند."
          : "Each study's history starts with its first snapshot recorded by the monitor; changes before that baseline cannot be reconstructed."}
      </p>
      <p className="intel-disclaimer">{fa ? "اولویت‌بندی فقط برای مرتب‌سازی صف بررسی بر اساس نوع فیلد تغییرکرده است و ارزیابی اثر بالینی، ایمنی، اثربخشی یا توصیه سرمایه‌گذاری نیست." : "Priority is only a review-queue aid based on changed field types; it is not an assessment of clinical impact, safety, efficacy, or investment merit."}</p>
      {!available ? (
        <div className="intel-empty">{fa ? "تاریخچه تغییرات در حال حاضر در دسترس نیست؛ ممکن است جدول پایش هنوز آماده یا قابل دسترسی نباشد." : "Change history is currently unavailable; the monitoring table may not yet be available."}</div>
      ) : events.length === 0 ? (
        <div className="intel-empty">{fa ? "برای کارآزمایی‌های پیوندخورده با این شرکت، تغییر ثبت‌شده‌ای در تاریخچه موجود نیست. این به معنی نبود تغییر در دنیای واقعی نیست." : "No recorded changes are available for this company's linked trials. This does not mean no real-world changes occurred."}</div>
      ) : (
        <ol style={{ listStyle: "none", padding: 0, margin: "16px 0", display: "grid", gap: 12 }}>
          {[...events].sort((a, b) => {
            const rank: Record<string, number> = { high: 0, review: 1, routine: 2 };
            return rank[classifyTrialChangeEvent(a).attention] - rank[classifyTrialChangeEvent(b).attention]
              || new Date(b.detected_at).getTime() - new Date(a.detected_at).getTime();
          }).map((event) => {
            const classification = classifyTrialChangeEvent(event);
            const fields: string[] = classification.fields as string[];
            const groupedFields = groupTrialChangeFields(fields);
            return (
              <li key={event.id} className="intel-record">
                <div className="intel-record-meta">
                  <span>{event.nct_id}</span>
                  <time dateTime={event.detected_at}>{date.format(new Date(event.detected_at))}</time>
                </div>
                <p style={{ margin: "8px 0", fontSize: ".78rem", fontWeight: 700, color: classification.attention === "high" ? "#f0c27b" : classification.attention === "review" ? "#9fd4cf" : "#91a8b5" }}>
                  {fa
                    ? classification.attention === "high" ? "نیازمند بررسی سریع" : classification.attention === "review" ? "قابل بررسی" : "تغییر فراداده‌ای معمول"
                    : classification.label}
                </p>
                <h3><a href={event.source_url} target="_blank" rel="noopener noreferrer">{event.title}</a></h3>
                {Object.entries(groupedFields).map(([category, categoryFields]) => (
                  <div key={category} style={{ marginTop: 12 }}>
                    <p className="eyebrow">{categoryLabels[category]?.[fa ? 0 : 1] ?? category.replaceAll("_", " ")}</p>
                    {(categoryFields as string[]).map((field) => (
                      <div key={field} style={{ borderTop: "1px solid rgba(120,170,190,.14)", paddingTop: 9, marginTop: 9 }}>
                        <strong style={{ color: "#b8d2d7", fontSize: ".8rem" }}>{fieldLabels[field]?.[fa ? 0 : 1] ?? field.replaceAll("_", " ")}</strong>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 8, marginTop: 6 }}>
                          <div><span className="intel-disclaimer">{fa ? "مقدار قبلی" : "Previous value"}</span><p style={{ overflowWrap: "anywhere", margin: "4px 0" }}>{displayValue(event.previous_data?.[field], empty)}</p></div>
                          <div><span className="intel-disclaimer">{fa ? "مقدار جدید" : "New value"}</span><p style={{ overflowWrap: "anywhere", margin: "4px 0" }}>{displayValue(event.current_data?.[field], empty)}</p></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
                <a href={event.source_url} target="_blank" rel="noopener noreferrer">{fa ? "مشاهده رکورد در ClinicalTrials.gov" : "View record on ClinicalTrials.gov"} ↗</a>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
