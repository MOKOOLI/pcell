"use client";

import { useEffect, useMemo, useState } from "react";

type Assay = { id: string; name: string; purpose: string; purposeFa: string; status: string; method: string; controls: string; criteria: string; evidence: string; rationale: string };
type Props = { fa: boolean };
const KEY = "pcell:cgt-assay-validation-plan:v1";
const templates = [
  ["identity", "Identity", "Confirm the intended cell population, transgene or construct.", "جمعیت سلولی، ترانس‌ژن یا سازهٔ موردنظر را تأیید کنید."],
  ["purity", "Purity / impurities", "Characterize relevant cellular and process-related impurities.", "ناخالصی‌های سلولی و مرتبط با فرایند را مشخص کنید."],
  ["viability", "Viability", "Assess viable fraction using a fit-for-purpose method and timepoint.", "سهم سلول‌های زنده را با روش و زمان‌بندی متناسب ارزیابی کنید."],
  ["potency", "Potency / biological activity", "Link functional readout(s) to the proposed mechanism of action.", "خوانش‌های عملکردی را به مکانیسم اثر پیشنهادی مرتبط کنید."],
  ["sterility", "Sterility", "Define the applicable microbiological control strategy and release context.", "راهبرد کنترل میکروبی و زمینه کاربرد آزمون را تعریف کنید."],
  ["endotoxin", "Endotoxin", "Assess pyrogen-related risk using a justified method and sample matrix.", "خطر مرتبط با پیروژن را با روش و ماتریس نمونه توجیه‌شده بسنجید."],
  ["mycoplasma", "Mycoplasma", "Define a fit-for-purpose detection approach and sampling plan.", "روش شناسایی متناسب و برنامه نمونه‌برداری را تعیین کنید."],
  ["genetic", "Genetic / vector attributes", "As applicable: vector copy number, editing profile, identity or unintended changes.", "در صورت کاربرد: تعداد نسخه ناقل، الگوی ویرایش، هویت یا تغییرات ناخواسته را بررسی کنید."],
  ["safety", "Product-specific safety", "As applicable: replication-competent agent, off-target, tumorigenicity or other modality risks.", "متناسب با فناوری، عوامل تکثیرشونده، اثرات خارج از هدف، تومورزایی و سایر خطرها را بررسی کنید."],
] as const;
const statuses = ["not-started", "in-development", "qualified", "validated", "not-applicable"] as const;
const blank = (): Assay[] => templates.map(([id, name, purpose, purposeFa]) => ({ id, name, purpose, purposeFa, status: "not-started", method: "", controls: "", criteria: "", evidence: "", rationale: "" }));
const labels = {
  "not-started": ["Not started", "شروع نشده"],
  "in-development": ["In development", "در حال توسعه"],
  qualified: ["Qualified", "احراز صلاحیت‌شده"],
  validated: ["Validated", "اعتبارسنجی‌شده"],
  "not-applicable": ["Not applicable", "غیرقابل‌اعمال"],
} as const;

export default function AssayValidationPlanner({ fa }: Props) {
  const [assays, setAssays] = useState<Assay[]>(blank);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const saved = new Map(parsed.filter((x): x is Assay => !!x && typeof x === "object" && typeof x.id === "string").map(x => [x.id, x]));
          setAssays(blank().map(item => ({ ...item, ...(saved.get(item.id) || {}) })));
        }
      }
    } catch { /* Local storage is optional. */ }
    finally { setReady(true); }
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { window.localStorage.setItem(KEY, JSON.stringify(assays)); } catch { /* No server fallback by design. */ }
  }, [assays, ready]);
  const counts = useMemo(() => ({
    total: assays.length,
    advanced: assays.filter(a => ["qualified", "validated", "not-applicable"].includes(a.status)).length,
    validated: assays.filter(a => a.status === "validated").length,
  }), [assays]);
  function update(id: string, key: keyof Assay, value: string) {
    setAssays(current => current.map(a => a.id === id ? { ...a, [key]: value.slice(0, 4000) } : a));
  }
  return <section className="module-card" aria-label={fa ? "برنامه‌ریز اعتبارسنجی آزمون‌ها" : "Assay validation planner"}>
    <div className="module-card-top" style={{ flexWrap: "wrap", gap: 12 }}>
      <div><strong>{fa ? "برنامه‌ریز اعتبارسنجی آزمون‌های سلولی و ژنی" : "Cell & gene therapy assay validation planner"}</strong>
        <p aria-live="polite">{fa ? `${counts.advanced} از ${counts.total} مورد تعیین تکلیف شده · ${counts.validated} اعتبارسنجی‌شده` : `${counts.advanced} of ${counts.total} items dispositioned · ${counts.validated} validated`}</p>
      </div>
      <strong className="module-icon">{Math.round(counts.advanced / counts.total * 100)}%</strong>
    </div>
    <p style={{ fontSize: ".85rem" }}>{fa ? "برای هر آزمون، روش، کنترل‌ها، حدود پذیرش و شواهد را ثبت کنید. موارد غیرقابل‌اعمال باید با دلیل مستند شوند." : "For each assay, record the method, controls, acceptance criteria and supporting evidence. Document a rationale for every not-applicable item."}</p>
    <div style={{ display: "grid", gap: 14 }}>
      {assays.map((a, i) => <article key={a.id} style={{ border: "1px solid var(--bd, #dce3e9)", borderRadius: 12, padding: 14, minWidth: 0 }}>
        <div className="module-card-top" style={{ flexWrap: "wrap", gap: 8 }}>
          <strong>{String(i + 1).padStart(2, "0")}. {a.name}</strong>
          <select aria-label={fa ? `وضعیت ${a.name}` : `${a.name} status`} value={a.status} onChange={e => update(a.id, "status", e.target.value)} style={{ maxWidth: 210, padding: 8, borderRadius: 8, border: "1px solid var(--bd, #dce3e9)", background: "var(--card, #fff)", color: "var(--fg, #14202b)" }}>
            {statuses.map(s => <option key={s} value={s}>{fa ? labels[s][1] : labels[s][0]}</option>)}
          </select>
        </div>
        <p style={{ fontSize: ".82rem" }}>{fa ? a.purposeFa : a.purpose}</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,220px),1fr))", gap: 10 }}>
          {([
            ["method", fa ? "روش / پلتفرم آزمون" : "Method / assay platform", fa ? "روش، تجهیزات، نسخه و شرایط کلیدی" : "Method, platform, version and key conditions"],
            ["controls", fa ? "کنترل‌ها و مواد مرجع" : "Controls and reference materials", fa ? "کنترل مثبت و منفی، استاندارد و ماتریس" : "Positive/negative controls, standards and matrix"],
            ["criteria", fa ? "حدود پذیرش و عملکرد" : "Acceptance criteria and performance", fa ? "معیارهای از پیش تعیین‌شده و توجیه آن‌ها" : "Predefined limits and their justification"],
            ["evidence", fa ? "شواهد و مستندات" : "Evidence and documentation", fa ? "گزارش‌ها، داده خام، انحراف‌ها و نسخه روش" : "Reports, raw data, deviations and method version"],
            ["rationale", fa ? "توجیه / دلیل عدم کاربرد" : "Rationale / not-applicable justification", fa ? "منطق انتخاب روش یا دلیل عدم کاربرد" : "Why this approach is suitable, or why it is not applicable"],
          ] as const).map(([key, label, placeholder]) => <label key={key} style={{ display: "flex", flexDirection: "column", gap: 5, minWidth: 0, fontSize: ".82rem", fontWeight: 600 }}>
            {label}
            <textarea value={a[key]} onChange={e => update(a.id, key, e.target.value)} rows={2} maxLength={4000} placeholder={placeholder} style={{ width: "100%", minWidth: 0, resize: "vertical", border: "1px solid var(--bd, #dce3e9)", borderRadius: 8, padding: 9, color: "var(--fg, #14202b)", background: "var(--card, #fff)", font: "inherit", fontWeight: 400, lineHeight: 1.6 }} />
          </label>)}
        </div>
      </article>)}
    </div>
    <div className="module-card-top" style={{ marginTop: 16, flexWrap: "wrap", gap: 10 }}>
      <span style={{ fontSize: ".8rem", color: "var(--mut)" }}>{fa ? "ذخیره خودکار محلی؛ داده‌ای به سرور ارسال نمی‌شود." : "Autosaved locally; no data is sent to a server."}</span>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" className="view-all" onClick={() => setAssays(blank())}>{fa ? "بازنشانی برنامه" : "Reset plan"}</button>
        <button type="button" className="view-all" onClick={() => window.print()}>{fa ? "چاپ / ذخیره PDF" : "Print / Save PDF"}</button>
      </div>
    </div>
    <p style={{ marginTop: 12, fontSize: ".8rem" }}>{fa ? "این ماتریس صرفاً ابزار برنامه‌ریزی است. وضعیت «اعتبارسنجی‌شده» در این فرم تأیید مستقل، انطباق با GMP یا مجوز آزادسازی محصول محسوب نمی‌شود؛ الزامات باید بر اساس محصول، مرحله توسعه، کاربرد و حوزه قضایی توسط مسئولان صلاحیت‌دار تعیین شوند." : "This matrix is a planning aid only. Selecting “validated” here is not independent verification, GMP compliance or product-release authorization. Requirements must be established by qualified personnel for the product, development stage, intended use and jurisdiction."}</p>
  </section>;
}
