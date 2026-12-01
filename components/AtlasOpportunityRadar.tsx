"use client";

import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import type { AtlasTrial } from "@/lib/atlas";

type Props = { trials: AtlasTrial[]; lang: "fa" | "en" };
const modalities = [
  { key: "carT", fa: "CAR-T", en: "CAR-T", terms: ["car t", "car-t", "chimeric antigen"] },
  { key: "tcr", fa: "TCR / TIL", en: "TCR / TIL", terms: ["tcr", "tumor infiltrating lymphocyte", "tumour infiltrating lymphocyte", "til therapy"] },
  { key: "msc", fa: "سلول بنیادی مزانشیمی", en: "Mesenchymal stromal cells", terms: ["mesenchymal", "stromal cell"] },
  { key: "hsc", fa: "سلول بنیادی خون‌ساز", en: "Hematopoietic stem cells", terms: ["hematopoietic stem", "haematopoietic stem", "cord blood"] },
  { key: "ips", fa: "سلول‌های پرتوان القایی", en: "iPSC-derived therapies", terms: ["induced pluripotent", "ipsc"] },
  { key: "gene", fa: "درمان ژنی / سلولی مهندسی‌شده", en: "Engineered cell & gene", terms: ["gene modified", "genetically modified", "gene-modified"] },
];
const card: CSSProperties = { border: "1px solid rgba(153,183,197,.17)", borderRadius: 14, padding: 18, background: "linear-gradient(145deg,rgba(17,38,51,.9),rgba(8,24,35,.95))", minWidth: 0 };
const muted: CSSProperties = { color: "#91a4b2", fontSize: ".78rem" };

export default function AtlasOpportunityRadar({ trials, lang }: Props) {
  const fa = lang === "fa";
  const nf = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const data = useMemo(() => {
    const now = new Date();
    const monthKeys = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1));
      return { key: d.toISOString().slice(0, 7), date: d };
    });
    const monthly = monthKeys.map(({ key, date }) => {
      const next = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
      return { key, count: trials.filter(t => t.firstPosted >= key + "-01" && t.firstPosted < next.toISOString().slice(0, 10)).length };
    });
    const maxMonthly = Math.max(1, ...monthly.map(x => x.count));
    const corpus = trials.map(t => ({ trial: t, text: (t.title + " " + t.conditions.join(" ")).toLowerCase() }));
    const modalityCounts = modalities.map(m => ({ ...m, count: corpus.filter(x => m.terms.some(term => x.text.includes(term))).length })).sort((a,b) => b.count-a.count);
    const sponsors = new Map<string, number>();
    trials.forEach(t => { if (t.sponsor && t.sponsor !== "Not reported") sponsors.set(t.sponsor, (sponsors.get(t.sponsor) ?? 0) + 1); });
    const leaders = [...sponsors.entries()].sort((a,b) => b[1]-a[1]).slice(0, 6);
    const recent = [...trials].filter(t => t.updated).sort((a,b) => b.updated.localeCompare(a.updated)).slice(0, 5);
    const dated = trials.filter(t => /^\\d{4}-\\d{2}-\\d{2}$/.test(t.firstPosted)).length;
    return { monthly, maxMonthly, modalityCounts, leaders, recent, dated, sponsorCount: sponsors.size };
  }, [trials]);

  return <section dir={fa ? "rtl" : "ltr"} style={{ margin: "30px 0 44px", color: "#eaf2f5" }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 18, flexWrap: "wrap", marginBottom: 16 }}>
      <div><span style={{ color: "#58e0c2", fontSize: ".68rem", letterSpacing: ".15em", fontWeight: 800 }}>GLOBAL OPPORTUNITY RADAR · V2</span>
        <h2 style={{ margin: "7px 0 4px", fontSize: "clamp(1.35rem,3vw,1.9rem)" }}>{fa ? "رادار فرصت‌ها و تحرکات درمانی" : "Therapy opportunity & activity radar"}</h2>
        <p style={{ ...muted, margin: 0 }}>{fa ? "نمایش روند ثبت، فناوری‌های پرتکرار، حامیان فعال و مطالعات به‌روزشده در نمونه بازیابی‌شده." : "Explore registration momentum, recurring modalities, active sponsors and recently updated records in the retrieved sample."}</p>
      </div>
      <span style={{ ...muted, border: "1px solid rgba(88,224,194,.25)", borderRadius: 30, padding: "6px 11px" }}>{nf.format(trials.length)} {fa ? "رکورد بررسی‌شده" : "records analysed"}</span>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(250px,1fr))", gap: 12 }}>
      <article style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 12 }}><b>{fa ? "روند ثبت ماهانه" : "Monthly registration trend"}</b><span style={muted}>{fa ? "۱۲ ماه اخیر" : "Last 12 months"}</span></div>
        <div style={{ height: 138, display: "grid", gridTemplateColumns: "repeat(12,minmax(0,1fr))", alignItems: "end", gap: 5 }}>
          {data.monthly.map(m => <button type="button" key={m.key} title={m.key + ": " + m.count} aria-pressed={selectedMonth === m.key} onClick={() => setSelectedMonth(selectedMonth === m.key ? null : m.key)} style={{ height: "100%", minWidth: 0, border: 0, padding: 0, cursor: "pointer", background: "transparent", display: "flex", flexDirection: "column", justifyContent: "end", alignItems: "center", gap: 5, opacity: selectedMonth && selectedMonth !== m.key ? .45 : 1 }}><span style={{ color: "#b9cbd3", fontSize: ".62rem" }}>{m.count || ""}</span><i style={{ width: "100%", height: Math.max(3, m.count / data.maxMonthly * 92), borderRadius: "4px 4px 1px 1px", background: selectedMonth === m.key ? "linear-gradient(180deg,#fff1a8,#d39b38)" : "linear-gradient(180deg,#58e0c2,#267c83)" }} /><small style={{ color: selectedMonth === m.key ? "#fff1a8" : "#718a98", fontSize: ".57rem" }}>{m.key.slice(5)}</small></button>)}
        </div>
        <p style={{ ...muted, marginTop: 12 }}>{selectedMonth ? (fa ? `در ${selectedMonth} تعداد ${nf.format(data.monthly.find(m => m.key === selectedMonth)?.count ?? 0)} مطالعه ثبت شده است.` : `${nf.format(data.monthly.find(m => m.key === selectedMonth)?.count ?? 0)} studies were first posted in ${selectedMonth}.`) : (fa ? `تاریخ ثبت اولیه برای ${nf.format(data.dated)} مطالعه موجود است. برای جزئیات، یک ماه را انتخاب کنید.` : `First-posted dates are available for ${nf.format(data.dated)} studies. Select a month to inspect its count.`)}</p>
      </article>
      <article style={card}>
        <div style={{ marginBottom: 13 }}><b>{fa ? "فناوری‌های درمانی شناسایی‌شده" : "Detected therapy modalities"}</b><p style={{ ...muted, margin: "3px 0 0" }}>{fa ? "طبقه‌بندی کلیدواژه‌ای؛ دسته‌ها ممکن است هم‌پوشانی داشته باشند." : "Keyword-based classification; categories may overlap."}</p></div>
        {data.modalityCounts.map(m => <div key={m.key} style={{ display: "grid", gridTemplateColumns: "minmax(105px,1fr) 2fr 30px", alignItems: "center", gap: 8, margin: "10px 0" }}><span style={{ fontSize: ".75rem", color: "#c4d2d9" }}>{fa ? m.fa : m.en}</span><div style={{ height: 7, borderRadius: 9, background: "rgba(145,164,178,.15)", overflow: "hidden" }}><i style={{ display: "block", width: (m.count / Math.max(1, trials.length) * 100) + "%", height: "100%", background: "#58e0c2", borderRadius: 9 }} /></div><b style={{ fontSize: ".78rem", textAlign: "end" }}>{nf.format(m.count)}</b></div>)}
      </article>
      <article style={card}>
        <div style={{ marginBottom: 13 }}><b>{fa ? "حامیان پرتکرار در نمونه" : "Most represented sponsors"}</b><p style={{ ...muted, margin: "3px 0 0" }}>{fa ? `از میان ${nf.format(data.sponsorCount)} نام حامی ثبت‌شده` : `Among ${nf.format(data.sponsorCount)} named sponsors in this sample`}</p></div>
        {data.leaders.length ? data.leaders.map(([name,count],i) => <div key={name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid rgba(153,183,197,.1)" }}><span style={{ color: "#c4d2d9", fontSize: ".75rem", minWidth: 0, overflowWrap: "anywhere" }}><small style={{ color: "#58e0c2", marginInlineEnd: 8 }}>0{i+1}</small>{name}</span><b>{nf.format(count)}</b></div>) : <p style={muted}>{fa ? "نام حامی در داده‌ها موجود نیست." : "No sponsor names available."}</p>}
      </article>
      <article style={card}>
        <div style={{ marginBottom: 13 }}><b>{fa ? "آخرین مطالعات به‌روزشده" : "Recently updated studies"}</b><p style={{ ...muted, margin: "3px 0 0" }}>{fa ? "بر اساس تاریخ آخرین به‌روزرسانی ثبت‌شده" : "Sorted by registry last-update date"}</p></div>
        {data.recent.length ? data.recent.map(t => <div key={t.id} style={{ padding: "9px 0", borderBottom: "1px solid rgba(153,183,197,.1)" }}><a href={t.url} target="_blank" rel="noopener noreferrer" style={{ color: "#dce9ee", fontSize: ".76rem", textDecoration: "none" }}>{t.title}</a><div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 4 }}><small style={muted}>{t.id}</small><small style={{ color: "#58e0c2" }}>{t.updated}</small></div></div>) : <p style={muted}>{fa ? "تاریخ به‌روزرسانی در دسترس نیست." : "No update dates available."}</p>}
      </article>
    </div>
    <p style={{ ...muted, fontSize: ".7rem", lineHeight: 1.8, marginTop: 12 }}>{fa ? "یادداشت روش‌شناختی: این شاخص‌ها فقط از رکوردهای بازیابی‌شده ClinicalTrials.gov محاسبه می‌شوند؛ شمارش حامیان و فناوری‌ها نشان‌دهنده فعالیت قطعی بازار یا اثربخشی بالینی نیست. روند ماهانه بر اساس تاریخ ثبت اولیه است و ماه‌های ناقص/پوشش محدود ممکن است بر مقایسه اثر بگذارند." : "Method note: metrics are calculated only from retrieved ClinicalTrials.gov records. Sponsor and modality counts are not definitive measures of market activity or clinical efficacy. Monthly trends use first-posted dates; incomplete months and limited retrieval coverage may affect comparisons."}</p>
  </section>;
}
