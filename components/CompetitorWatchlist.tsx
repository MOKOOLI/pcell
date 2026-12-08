"use client";

import { useEffect, useMemo, useState } from "react";

type Change = {
  id: number;
  external_id: string;
  original_url: string;
  company: string | null;
  source_name: string | null;
  field_name: string;
  old_value: unknown;
  new_value: unknown;
  detected_at: string;
};

export default function CompetitorWatchlist({
  companies,
  changes,
  changesAvailable,
  lang,
}: {
  companies: string[];
  changes: Change[];
  changesAvailable: boolean;
  lang: "fa" | "en";
}) {
  const fa = lang === "fa";
  const storageKey = "pcell:competitor-watchlist:v1";
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) setSelected(parsed.filter((x): x is string => typeof x === "string" && companies.includes(x)));
      }
    } catch {
      // A blocked or malformed local preference must not break the intelligence page.
    }
    setReady(true);
  }, [companies]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(selected));
    } catch {
      // Watchlist remains usable for the current page session when storage is unavailable.
    }
  }, [selected, ready]);

  const filtered = useMemo(
    () => companies.filter((name) => name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 60),
    [companies, query],
  );
  const relevantChanges = useMemo(
    () => changes.filter((event) => event.company && selected.some((name) => name.toLowerCase() === event.company!.toLowerCase())).slice(0, 30),
    [changes, selected],
  );
  const toggle = (name: string) => setSelected((current) =>
    current.some((item) => item.toLowerCase() === name.toLowerCase())
      ? current.filter((item) => item.toLowerCase() !== name.toLowerCase())
      : [...current, name],
  );
  const fieldLabel: Record<string, string> = {
    trial_status: fa ? "وضعیت مطالعه" : "Trial status",
    trial_phase: fa ? "فاز" : "Phase",
    company: fa ? "حامی اصلی" : "Lead sponsor",
    enrollment_count: fa ? "حجم جذب هدف" : "Target enrollment",
    completion_date: fa ? "تاریخ تکمیل" : "Completion date",
    start_date: fa ? "تاریخ شروع" : "Start date",
    conditions: fa ? "اندیکاسیون‌ها" : "Conditions",
    interventions: fa ? "مداخلات" : "Interventions",
    countries: fa ? "کشورها" : "Countries",
    results_available: fa ? "انتشار نتایج" : "Results availability",
    title_en: fa ? "عنوان مطالعه" : "Study title",
    study_type: fa ? "نوع مطالعه" : "Study type",
  };
  const compact = (value: unknown) => {
    const text = value == null ? "—" : typeof value === "string" ? value : JSON.stringify(value);
    return text.length > 100 ? text.slice(0, 97) + "…" : text;
  };

  return (
    <section style={{ margin: "20px 0 28px", border: "1px solid rgba(88,224,194,.24)", borderRadius: 14, padding: 16, background: "rgba(12,31,43,.62)" }} dir={fa ? "rtl" : "ltr"}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <p className="eyebrow">PERSONAL COMPETITOR WATCHLIST</p>
          <h2 style={{ margin: "4px 0 6px", color: "#e5f1f4" }}>{fa ? "فهرست پایش اختصاصی رقبا" : "Your competitor watchlist"}</h2>
          <p style={{ margin: 0, color: "#91a8b5", fontSize: ".72rem" }}>{fa ? "شرکت‌ها را انتخاب کنید تا تغییرات آن‌ها از میان ۱۰۰ رویداد اخیر کل سامانه فیلتر شود." : "Select organizations to focus on updates within the latest 100 system-wide events."}</p>
        </div>
        <strong style={{ color: "#58e0c2", fontSize: "1.1rem" }}>{selected.length} {fa ? "شرکت" : "tracked"}</strong>
      </div>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={fa ? "جست‌وجوی نام شرکت..." : "Search organizations..."}
        aria-label={fa ? "جست‌وجوی شرکت" : "Search organizations"}
        style={{ width: "100%", boxSizing: "border-box", margin: "14px 0 10px", borderRadius: 9, border: "1px solid rgba(153,183,197,.25)", background: "rgba(3,14,23,.72)", color: "#e5f1f4", padding: "10px 12px", font: "inherit", fontSize: ".78rem" }}
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
        {filtered.map((name) => {
          const active = selected.some((item) => item.toLowerCase() === name.toLowerCase());
          return <button key={name} type="button" onClick={() => toggle(name)} aria-pressed={active}
            style={{ border: active ? "1px solid rgba(88,224,194,.7)" : "1px solid rgba(153,183,197,.2)", borderRadius: 20, padding: "6px 10px", background: active ? "rgba(88,224,194,.14)" : "rgba(3,14,23,.45)", color: active ? "#baf3e7" : "#b4c6ce", cursor: "pointer", fontSize: ".7rem" }}>
            {active ? "✓ " : "+ "}{name}
          </button>;
        })}
        {filtered.length === 0 && <span style={{ color: "#91a8b5", fontSize: ".72rem" }}>{fa ? "شرکتی با این نام پیدا نشد." : "No matching organizations."}</span>}
      </div>
      <div style={{ borderTop: "1px solid rgba(153,183,197,.14)", marginTop: 16, paddingTop: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginBottom: 9 }}>
          <strong style={{ color: "#dce9ed", fontSize: ".78rem" }}>{fa ? "تغییرات شرکت‌های انتخاب‌شده" : "Updates from selected organizations"}</strong>
          <span style={{ color: "#91a8b5", fontSize: ".68rem" }}>{nf(relevantChanges.length, lang)} {fa ? "رویداد" : "events"}</span>
        </div>
        {selected.length === 0
          ? <p style={{ color: "#91a8b5", fontSize: ".72rem" }}>{fa ? "برای شروع، یک یا چند شرکت را انتخاب کنید." : "Choose one or more organizations to start monitoring."}</p>
          : !changesAvailable
            ? <p role="status" style={{ color: "#e6bd83", fontSize: ".72rem" }}>{fa ? "تاریخچه تغییرات در دسترس نیست؛ بعداً دوباره تلاش کنید." : "Change history is unavailable; please try again later."}</p>
            : relevantChanges.length === 0
            ? <p style={{ color: "#91a8b5", fontSize: ".72rem" }}>{fa ? "در میان ۱۰۰ رویداد اخیر سامانه، تغییری برای شرکت‌های انتخاب‌شده وجود ندارد." : "No updates for the selected organizations appear in the latest 100 system-wide events."}</p>
            : <div style={{ display: "grid", gap: 9 }}>
              {relevantChanges.map((event) => <article key={event.id} style={{ borderTop: "1px solid rgba(153,183,197,.12)", paddingTop: 9, display: "grid", gap: 4 }}>
                <strong style={{ color: "#e1edf0", fontSize: ".76rem" }}>{event.company} · {fieldLabel[event.field_name] || event.field_name}</strong>
                <span style={{ color: "#aebfc8", fontSize: ".7rem" }}>{compact(event.old_value)} <span style={{ color: "#58e0c2" }}>→</span> {compact(event.new_value)}</span>
                <span style={{ color: "#8199a6", fontSize: ".64rem" }}>{event.source_name || "ClinicalTrials.gov"} · {formatDetectedAt(event.detected_at, lang)}</span>
                <a href={event.original_url} target="_blank" rel="noopener noreferrer" style={{ color: "#78d8c6", fontSize: ".67rem", width: "fit-content" }}>{event.external_id} · {fa ? "منبع اصلی" : "Source record"}</a>
              </article>)}
            </div>}
      </div>
      <p style={{ margin: "12px 0 0", color: "#8199a6", fontSize: ".64rem" }}>{fa ? "فهرست فقط در مرورگر همین دستگاه ذخیره می‌شود. فید از میان ۱۰۰ رویداد اخیر کل سامانه فیلتر می‌شود و همگام‌سازی سازمانی یا اعلان فعال نیست." : "This MVP stores the list in this browser only. The feed is filtered from the latest 100 system-wide events; organization-wide sync and notifications are not enabled."}</p>
    </section>
  );
}

function nf(value: number, lang: "fa" | "en") {
  return new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US").format(value);
}

function formatDetectedAt(value: string, lang: "fa" | "en") {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return lang === "fa" ? "زمان ثبت نامشخص" : "Detection time unavailable";
  return new Intl.DateTimeFormat(lang === "fa" ? "fa-IR-u-ca-persian" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
