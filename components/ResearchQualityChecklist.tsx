"use client";

import { useEffect, useMemo, useState } from "react";

type Props = { fa: boolean };

const STORAGE_KEY = "pcell:research-quality-gate:v1";

const items = [
  { en: "The primary research question and primary endpoint are stated before data collection.", fa: "پرسش اصلی و پیامد اولیه پیش از گردآوری داده مشخص شده‌اند." },
  { en: "The model is justified and its limitations are explicit (cell line, donor, animal or computational model).", fa: "انتخاب مدل توجیه شده و محدودیت‌های آن (رده سلولی، دهنده، مدل حیوانی یا محاسباتی) روشن است." },
  { en: "Controls, biological replicates and technical replicates are distinguished.", fa: "کنترل‌ها، تکرارهای زیستی و تکرارهای فنی از یکدیگر تفکیک شده‌اند." },
  { en: "Randomization, blinding, inclusion and exclusion criteria are documented where applicable.", fa: "تصادفی‌سازی، کورسازی و معیارهای ورود و خروج در صورت کاربرد مستند شده‌اند." },
  { en: "Sample-size and statistical-analysis choices are justified, not selected after seeing results.", fa: "حجم نمونه و روش تحلیل آماری توجیه شده‌اند و پس از مشاهده نتایج انتخاب نشده‌اند." },
  { en: "Assay performance, acceptance criteria and failure handling are defined.", fa: "عملکرد آزمون، حدود پذیرش و نحوه مدیریت شکست آزمون تعریف شده‌اند." },
  { en: "Ethics, consent, biosafety, privacy and material-transfer requirements are addressed.", fa: "الزامات اخلاق، رضایت، ایمنی زیستی، حریم خصوصی و انتقال مواد بررسی شده‌اند." },
  { en: "Data, code, protocol versions and deviations can be traced by another researcher.", fa: "پژوهشگر دیگر می‌تواند داده، کد، نسخه پروتکل و انحراف‌ها را ردیابی کند." },
];

export default function ResearchQualityChecklist({ fa }: Props) {
  const [checked, setChecked] = useState<boolean[]>(() => items.map(() => false));
  const [hydrated, setHydrated] = useState(false);
  const completed = useMemo(() => checked.filter(Boolean).length, [checked]);
  const percent = Math.round((completed / items.length) * 100);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === items.length && parsed.every((v) => typeof v === "boolean")) {
          setChecked(parsed);
        }
      }
    } catch {
      // Private browsing or disabled storage: the checklist still works for this session.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(checked));
    } catch {
      // Persistence is optional; no research data is sent to a server.
    }
  }, [checked, hydrated]);

  function toggle(index: number) {
    setChecked((current) => current.map((value, i) => i === index ? !value : value));
  }

  function reset() {
    setChecked(items.map(() => false));
  }

  return (
    <section className="module-card research-quality-tool" aria-label={fa ? "چک‌لیست تعاملی کیفیت پژوهش" : "Interactive research quality checklist"}>
      <div className="module-card-top">
        <div>
          <strong>{fa ? "پیشرفت بررسی کیفیت" : "Quality review progress"}</strong>
          <p aria-live="polite">{fa ? `${completed} از ${items.length} مورد تکمیل شده` : `${completed} of ${items.length} items completed`}</p>
        </div>
        <strong className="module-icon" aria-label={fa ? `${percent} درصد` : `${percent} percent`}>{percent}%</strong>
      </div>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={fa ? "درصد تکمیل چک‌لیست" : "Checklist completion"} style={{ height: 9, borderRadius: 99, overflow: "hidden", background: "var(--bd, rgba(128,150,160,.2))", margin: "8px 0 18px" }}>
        <div style={{ width: `${percent}%`, height: "100%", background: "var(--ac, #28b99c)", transition: "width .2s ease" }} />
      </div>
      <div className="research-quality-items">
        {items.map((item, index) => (
          <label key={index} className="research-quality-item" style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "13px 4px", borderBottom: "1px solid var(--bd, rgba(128,150,160,.18))", cursor: "pointer", lineHeight: 1.8 }}>
            <input type="checkbox" checked={checked[index]} onChange={() => toggle(index)} style={{ width: 19, height: 19, flex: "0 0 19px", marginTop: 4, accentColor: "var(--ac, #28b99c)" }} />
            <span style={{ textDecoration: checked[index] ? "line-through" : "none", opacity: checked[index] ? .72 : 1 }}>{fa ? item.fa : item.en}</span>
          </label>
        ))}
      </div>
      <div className="module-card-top" style={{ marginTop: 18, flexWrap: "wrap" }}>
        <button type="button" className="view-all" onClick={reset}>{fa ? "پاک‌کردن انتخاب‌ها" : "Reset checklist"}</button>
        <button type="button" className="view-all" onClick={() => window.print()}>{fa ? "چاپ چک‌لیست / ذخیره PDF" : "Print checklist / Save PDF"}</button>
      </div>
      <p className="intel-disclaimer" style={{ marginTop: 14 }}>{fa ? "انتخاب‌ها فقط در همین مرورگر ذخیره می‌شوند و به سرور ارسال نمی‌شوند. تکمیل چک‌لیست به‌تنهایی تأیید علمی، اخلاقی یا رگولاتوری محسوب نمی‌شود." : "Selections are stored only in this browser and are never sent to the server. Completing this checklist does not constitute scientific, ethics or regulatory approval."}</p>
    </section>
  );
}
