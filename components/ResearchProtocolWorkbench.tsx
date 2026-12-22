"use client";

import { useEffect, useMemo, useState } from "react";

type Props = { fa: boolean };
type Draft = Record<string, string>;

const STORAGE_KEY = "pcell:research-protocol-draft:v1";
const fields = [
  { key: "title", en: "Working title", fa: "عنوان موقت پژوهش", hintEn: "A concise, descriptive title", hintFa: "عنوان کوتاه و توصیفی" },
  { key: "question", en: "Research question and hypothesis", fa: "پرسش پژوهش و فرضیه", hintEn: "What will be tested, in which context, and what result is expected?", hintFa: "چه چیزی، در چه زمینه‌ای و با انتظار چه نتیجه‌ای بررسی می‌شود؟" },
  { key: "product", en: "Cell or gene therapy modality / product", fa: "نوع محصول یا رویکرد سلولی / ژنی", hintEn: "e.g. MSC, HSC, CAR-T, NK, viral or non-viral gene delivery", hintFa: "مثلاً MSC، HSC، CAR-T، NK یا انتقال ژن ویروسی و غیرویروسی" },
  { key: "model", en: "Biological model and source", fa: "مدل زیستی و منبع نمونه", hintEn: "Cell type, donor/source, disease model, passage and key limitations", hintFa: "نوع سلول، دهنده یا منبع، مدل بیماری، پاساژ و محدودیت‌های اصلی" },
  { key: "design", en: "Study design, groups and controls", fa: "طراحی مطالعه، گروه‌ها و کنترل‌ها", hintEn: "Experimental unit, comparator, control groups, randomization and blinding", hintFa: "واحد آزمایش، مقایسه‌گر، گروه‌های کنترل، تصادفی‌سازی و کورسازی" },
  { key: "endpoints", en: "Primary / secondary endpoints and timepoints", fa: "پیامدهای اولیه و ثانویه و زمان‌سنجی", hintEn: "Define measurable endpoints, assay methods and collection timepoints", hintFa: "پیامدهای قابل‌اندازه‌گیری، روش آزمون و زمان‌های نمونه‌گیری را مشخص کنید" },
  { key: "assays", en: "Assays, validation and acceptance criteria", fa: "آزمون‌ها، اعتبارسنجی و حدود پذیرش", hintEn: "Identity, purity, viability, potency, safety, assay controls and acceptance limits", hintFa: "هویت، خلوص، زنده‌مانی، قدرت زیستی، ایمنی، کنترل آزمون و حدود پذیرش" },
  { key: "statistics", en: "Sample size and statistical plan", fa: "حجم نمونه و برنامه آماری", hintEn: "Biological vs technical replicates, rationale, analysis, missing data and exclusions", hintFa: "تکرار زیستی و فنی، منطق حجم نمونه، تحلیل، داده گمشده و موارد حذف" },
  { key: "ethics", en: "Ethics, biosafety and regulatory considerations", fa: "ملاحظات اخلاق، ایمنی زیستی و رگولاتوری", hintEn: "Approvals, consent, containment, privacy, material transfer and applicable guidance", hintFa: "مجوزها، رضایت، مهار زیستی، حریم خصوصی، انتقال مواد و راهنماهای مرتبط" },
  { key: "data", en: "Data management, reproducibility and milestones", fa: "مدیریت داده، تکرارپذیری و نقاط عطف", hintEn: "Raw-data traceability, protocol versioning, code, deviations, responsibilities and go/no-go criteria", hintFa: "ردیابی داده خام، نسخه پروتکل، کد، انحراف‌ها، مسئولیت‌ها و معیارهای ادامه یا توقف" },
] as const;

const emptyDraft = (): Draft => Object.fromEntries(fields.map((field) => [field.key, ""]));

export default function ResearchProtocolWorkbench({ fa }: Props) {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [hydrated, setHydrated] = useState(false);
  const completed = useMemo(() => fields.filter((field) => draft[field.key]?.trim()).length, [draft]);
  const percent = Math.round((completed / fields.length) * 100);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const candidate = parsed as Record<string, unknown>;
          const safe = emptyDraft();
          for (const field of fields) if (typeof candidate[field.key] === "string") safe[field.key] = (candidate[field.key] as string).slice(0, 12000);
          setDraft(safe);
        }
      }
    } catch {
      // The workbench remains usable when browser storage is unavailable.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft)); } catch {
      // Persistence is optional; draft content is never sent to a server.
    }
  }, [draft, hydrated]);

  function update(key: string, value: string) {
    setDraft((current) => ({ ...current, [key]: value.slice(0, 12000) }));
  }

  function reset() {
    setDraft(emptyDraft());
  }

  return (
    <section className="module-card research-protocol-workbench" aria-label={fa ? "کارگاه تدوین پیش‌نویس پروتکل" : "Research protocol drafting workbench"}>
      <div className="module-card-top" style={{ alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
        <div>
          <strong>{fa ? "پیش‌نویس‌ساز پروتکل پژوهش" : "Research protocol workbench"}</strong>
          <p aria-live="polite">{fa ? `${completed} از ${fields.length} بخش دارای محتواست` : `${completed} of ${fields.length} sections have content`}</p>
        </div>
        <strong className="module-icon" aria-label={fa ? `${percent} درصد تکمیل` : `${percent}% complete`}>{percent}%</strong>
      </div>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={fa ? "درصد تکمیل پیش‌نویس" : "Draft completion"} style={{ height: 9, borderRadius: 99, overflow: "hidden", background: "var(--bd, rgba(128,150,160,.2))", margin: "8px 0 18px" }}>
        <div style={{ width: `${percent}%`, height: "100%", background: "var(--ac, #28b99c)", transition: "width .2s ease" }} />
      </div>
      <div className="research-protocol-fields" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,280px),1fr))", gap: 14 }}>
        {fields.map((field, index) => (
          <label key={field.key} style={{ display: "flex", flexDirection: "column", gap: 7, minWidth: 0 }}>
            <strong style={{ fontSize: ".92rem" }}>{String(index + 1).padStart(2, "0")}. {fa ? field.fa : field.en}</strong>
            <textarea value={draft[field.key] || ""} onChange={(event) => update(field.key, event.target.value)} rows={field.key === "title" ? 2 : 4} maxLength={12000} placeholder={fa ? field.hintFa : field.hintEn} style={{ width: "100%", minWidth: 0, resize: "vertical", border: "1px solid var(--bd, #dce3e9)", borderRadius: 10, padding: 12, color: "var(--fg, #14202b)", background: "var(--card, #fff)", font: "inherit", fontSize: ".88rem", lineHeight: 1.7 }} />
          </label>
        ))}
      </div>
      <div className="module-card-top" style={{ marginTop: 18, flexWrap: "wrap", gap: 12 }}>
        <span style={{ color: "var(--mut)", fontSize: ".8rem" }}>{fa ? "ذخیره خودکار فقط در همین مرورگر انجام می‌شود." : "Autosaved only in this browser."}</span>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="view-all" onClick={reset}>{fa ? "شروع پیش‌نویس تازه" : "Start a new draft"}</button>
          <button type="button" className="view-all" onClick={() => window.print()}>{fa ? "چاپ / ذخیره به PDF" : "Print / Save as PDF"}</button>
        </div>
      </div>
      <p style={{ marginTop: 14, fontSize: ".8rem" }}>{fa ? "این ابزار برای سازمان‌دهی اولیه ایده‌هاست؛ کامل بودن فیلدها به معنی اعتبار علمی، تأیید اخلاقی، کفایت آماری یا مجوز رگولاتوری نیست. پیش‌نویس را پیش از اجرا با متخصصان مربوط بررسی کنید." : "This tool organizes an early draft. Filled fields do not establish scientific validity, ethics approval, statistical adequacy or regulatory authorization. Have the draft reviewed by the relevant experts before execution."}</p>
    </section>
  );
}
