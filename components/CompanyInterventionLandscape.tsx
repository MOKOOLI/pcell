"use client";

import { useMemo, useState } from "react";
import type { PipelineStudy } from "@/lib/intelligence";

type Props = { trials: PipelineStudy[]; lang: "fa" | "en" };
type InterventionGroup = { name: string; records: PipelineStudy[] };

function interventionLabel(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const key of ["name", "label", "value", "intervention"]) {
      if (typeof record[key] === "string" && record[key].trim()) return record[key].trim();
    }
  }
  return "";
}

export default function CompanyInterventionLandscape({ trials, lang }: Props) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"frequency" | "alpha">("frequency");
  const groups = useMemo(() => {
    const map = new Map<string, InterventionGroup>();
    for (const trial of trials) {
      const interventions: unknown[] = Array.isArray(trial.interventions) ? trial.interventions : [];
      for (const raw of interventions) {
        const name = interventionLabel(raw);
        if (!name) continue;
        const key = name.toLocaleLowerCase();
        const existing = map.get(key);
        if (existing) {
          if (!existing.records.some((item) => item.id === trial.id)) existing.records.push(trial);
        } else map.set(key, { name, records: [trial] });
      }
    }
    const normalized = [...map.values()];
    const filtered = normalized.filter((group) => group.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
    return filtered.sort((a, b) => sort === "frequency"
      ? b.records.length - a.records.length || a.name.localeCompare(b.name)
      : a.name.localeCompare(b.name));
  }, [trials, query, sort]);
  const label = (en: string, faText: string) => fa ? faText : en;
  const number = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");

  if (!trials.some((trial) => Array.isArray(trial.interventions) && trial.interventions.some((value) => interventionLabel(value)))) return null;

  return <section style={{ margin: "22px 0", border: "1px solid #dce7ea", borderRadius: 16, padding: 18, background: "#fff", color: "#18313d" }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
      <div>
        <p style={{ margin: 0, color: "#0f8b83", fontSize: 11, fontWeight: 800, letterSpacing: ".12em" }}>INTERVENTION LANDSCAPE</p>
        <h2 style={{ margin: "5px 0", fontSize: 19 }}>{label("Interventions reported across linked trials", "مداخلات گزارش‌شده در کارآزمایی‌های پیوندخورده")}</h2>
        <p style={{ margin: 0, color: "#607985", fontSize: 12 }}>{label("Exact registry labels grouped for exploration; not a verified product catalogue.", "برچسب‌های ثبت‌شده برای بررسی کنار هم قرار گرفته‌اند؛ این فهرست کاتالوگ تأییدشده محصولات نیست.")}</p>
      </div>
      <span style={{ borderRadius: 999, padding: "6px 10px", background: "#e8f6f4", color: "#087c75", fontSize: 12, fontWeight: 700 }}>{number.format(groups.length)} {label("labels", "برچسب")}</span>
    </div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "14px 0" }}>
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={label("Search interventions…", "جست‌وجوی مداخلات…")} aria-label={label("Search interventions", "جست‌وجوی مداخلات")} style={{ flex: "1 1 220px", minWidth: 0, border: "1px solid #d8e4e8", borderRadius: 9, padding: "9px 11px", color: "#18313d", background: "#fff" }} />
      <select value={sort} onChange={(event) => setSort(event.target.value as "frequency" | "alpha")} aria-label={label("Sort interventions", "مرتب‌سازی مداخلات")} style={{ border: "1px solid #d8e4e8", borderRadius: 9, padding: "9px 11px", color: "#294653", background: "#fff" }}>
        <option value="frequency">{label("Most trial records", "بیشترین رکورد")}</option>
        <option value="alpha">{label("Alphabetical", "الفبایی")}</option>
      </select>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 9 }}>
      {groups.map((group) => <article key={group.name.toLocaleLowerCase()} style={{ border: "1px solid #e4ecef", borderRadius: 11, padding: 12, background: "#fbfdfe" }}>
        <strong style={{ display: "block", color: "#234653", fontSize: 13, lineHeight: 1.5 }}>{group.name}</strong>
        <span style={{ display: "block", marginTop: 5, color: "#087f78", fontSize: 11, fontWeight: 700 }}>{number.format(group.records.length)} {label("linked trial records", "رکورد کارآزمایی پیوندخورده")}</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 8 }}>
          {[...new Set(group.records.map((trial) => trial.trial_phase).filter((value): value is string => Boolean(value)))].map((phase) => <span key={phase} style={{ borderRadius: 6, background: "#eef4f6", color: "#49636e", padding: "3px 6px", fontSize: 10 }}>{phase}</span>)}
        </div>
        <ul style={{ margin: "9px 0 0", paddingInlineStart: 17, color: "#637b86", fontSize: 11, lineHeight: 1.6 }}>
          {group.records.slice(0, 3).map((trial) => <li key={trial.id}>{trial.external_id || trial.title_en}</li>)}
        </ul>
      </article>)}
    </div>
    {groups.length === 0 && <p style={{ color: "#718894", fontSize: 12 }}>{label("No matching intervention labels.", "مداخله‌ای با این عبارت پیدا نشد.")}</p>}
    <p style={{ margin: "13px 0 0", color: "#6d818b", fontSize: 11, lineHeight: 1.7 }}>{label("Registry intervention text may describe a drug, biologic, procedure, device, or combined regimen. Similar names are not automatically merged, and a trial sponsor is not assumed to own an intervention.", "متن مداخله در رجیستری ممکن است دارو، فرآورده زیستی، روش درمانی، وسیله یا رژیم ترکیبی را توصیف کند. نام‌های مشابه خودکار ادغام نمی‌شوند و حامی مطالعه مالک مداخله فرض نمی‌شود.")}</p>
  </section>;
}
