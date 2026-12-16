"use client";

import { useMemo, useState } from "react";
import { iranIndustryActors, type IranIndustryActor } from "@/data/iran-industry-actors";

type ActorId = string;
const initial: ActorId[] = ["cell-tech-pharmed", "royan-atmp-tdc", "kara-yakhteh-tajhiz-azma"];
const evidenceName = (actor: IranIndustryActor, fa: boolean) => actor.evidenceLevel === "primary-registry"
  ? (fa ? "ثبت رسمی کارآزمایی" : "Primary trial registry")
  : actor.evidenceLevel === "peer-reviewed-product"
    ? (fa ? "مقاله محصول‌محور" : "Peer-reviewed product paper")
    : (fa ? "فهرست پژوهشی داوری‌شده" : "Peer-reviewed sector inventory");
const roleName = (actor: IranIndustryActor, fa: boolean) => {
  const map: Record<string, [string, string]> = {
    manufacturer: ["تولیدکننده", "Manufacturer"],
    research: ["پژوهشی", "Research"],
    service: ["ارائه‌دهنده خدمات", "Service provider"],
    "trial-sponsor": ["حامی ثبت‌شده مطالعه", "Registered trial sponsor"],
    "manufacturer-and-service": ["تولیدکننده و خدمات", "Manufacturer & services"],
    "research-and-service": ["پژوهش و خدمات", "Research & services"],
    "equipment-provider": ["تجهیزات", "Equipment provider"],
    "biomaterials-provider": ["بیومتریال", "Biomaterials provider"],
    "cell-product-developer": ["توسعه‌دهنده محصول سلولی", "Cell product developer"]
  };
  return map[actor.category]?.[fa ? 0 : 1] ?? actor.category;
};

export default function IranActorComparator({ fa }: { fa: boolean }) {
  const [selected, setSelected] = useState<ActorId[]>(initial);
  const actors = useMemo(() => selected.map(id => iranIndustryActors.find(actor => actor.id === id && actor.scope === "cell-therapy")).filter((actor): actor is IranIndustryActor => Boolean(actor)), [selected]);
  const setActor = (index: number, id: string) => setSelected(current => current.map((value, i) => i === index ? id : value));
  const rows: { label: string; value: (actor: IranIndustryActor) => string }[] = [
    { label: fa ? "نقش ثبت‌شده در منبع" : "Source-listed role", value: actor => roleName(actor, fa) },
    { label: fa ? "دامنه فعالیت ثبت‌شده" : "Recorded scope", value: actor => actor.scope === "cell-therapy" ? (fa ? "تمرکز مستقیم سلولی" : "Direct cell-therapy focus") : (fa ? "مهندسی بافت گسترده‌تر" : "Broader tissue engineering") },
    { label: fa ? "شهر" : "City", value: actor => actor.city || (fa ? "در منبع موجود نیست" : "Not reported") },
    { label: fa ? "قابلیت‌ها / محصولات ذکرشده" : "Listed capabilities / products", value: actor => actor.capabilities.join(" · ") },
    { label: fa ? "نوع پشتوانه" : "Evidence source type", value: actor => evidenceName(actor, fa) },
    { label: fa ? "خلاصه مدرک" : "Evidence summary", value: actor => actor.evidence },
    { label: fa ? "محدودیت و موارد نیازمند استعلام" : "Caveats / items to verify", value: actor => actor.caveat }
  ];

  return <section style={{ margin: "28px 0", border: "1px solid rgba(88,224,194,.28)", borderRadius: 18, padding: "clamp(14px,2.5vw,24px)", background: "linear-gradient(145deg,rgba(13,34,47,.96),rgba(7,17,28,.98))" }}>
    <div className="intel-section-head" style={{ marginBottom: 8 }}>
      <div><p className="eyebrow">B2B COMPETITIVE COMPARISON</p><h2>{fa ? "میز مقایسه بازیگران صنعت" : "Industry actor comparison desk"}</h2></div>
      <span>{fa ? "مقایسه مستند" : "Evidence-led comparison"}</span>
    </div>
    <p style={{ color: "#9bb0ba", fontSize: ".76rem", lineHeight: 1.9, margin: "0 0 15px" }}>{fa ? "تا سه بازیگر را انتخاب کنید. این جدول فقط اطلاعات ثبت‌شده در منابع فعلی را مقایسه می‌کند؛ خانه خالی یا «گزارش نشده» به معنی نداشتن توانمندی نیست." : "Select up to three actors. The matrix compares only information present in the current sources; an empty or unreported field does not mean the organization lacks that capability."}</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,190px),1fr))", gap: 9, marginBottom: 14 }}>
      {selected.map((id, index) => <label key={index} style={{ display: "grid", gap: 6, color: "#8fe4d2", fontSize: ".68rem" }}>
        {fa ? `بازیگر ${index + 1}` : `Actor ${index + 1}`}
        <select value={id} onChange={event => setActor(index, event.target.value)} style={{ width: "100%", minWidth: 0, border: "1px solid rgba(148,163,184,.24)", borderRadius: 9, padding: "10px", background: "#0b1c29", color: "#e5f1f4", fontSize: ".72rem" }}>
          {iranIndustryActors.filter(actor => actor.scope === "cell-therapy").map(actor => <option key={actor.id} value={actor.id}>{actor.name}</option>)}
        </select>
      </label>)}
    </div>
    <div style={{ overflowX: "auto", border: "1px solid rgba(148,163,184,.16)", borderRadius: 12 }}>
      <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 640, tableLayout: "fixed" }}>
        <thead><tr style={{ background: "rgba(88,224,194,.08)" }}>
          <th style={{ width: 145, textAlign: "start", padding: 11, color: "#8faab5", fontSize: ".68rem" }}>{fa ? "شاخص" : "Dimension"}</th>
          {actors.map(actor => <th key={actor.id} style={{ textAlign: "start", verticalAlign: "top", padding: 11, color: "#dcebef", fontSize: ".74rem" }}>
            <div>{actor.name}</div>
            <div style={{ marginTop: 7, display: "flex", gap: 8, flexWrap: "wrap" }}>
              <a href={actor.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#80ddc9", fontSize: ".64rem", fontWeight: 500 }}>{fa ? "منبع ↗" : "Evidence ↗"}</a>
              {actor.officialUrl ? <a href={actor.officialUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#a9c5d0", fontSize: ".64rem", fontWeight: 500 }}>{fa ? "سایت ↗" : "Website ↗"}</a> : null}
            </div>
          </th>)}
        </tr></thead>
        <tbody>{rows.map((row, i) => <tr key={row.label} style={{ borderTop: "1px solid rgba(148,163,184,.13)", background: i % 2 ? "rgba(255,255,255,.015)" : "transparent" }}>
          <th scope="row" style={{ textAlign: "start", verticalAlign: "top", padding: 11, color: "#9bb2bd", fontSize: ".67rem", lineHeight: 1.8 }}>{row.label}</th>
          {actors.map(actor => <td key={actor.id} style={{ verticalAlign: "top", padding: 11, color: i === 6 ? "#e5bd78" : "#c7d7dc", fontSize: ".68rem", lineHeight: 1.85, overflowWrap: "anywhere" }}>{row.value(actor)}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8, marginTop: 12 }}>
      <span style={{ color: "#8199a5", fontSize: ".66rem", lineHeight: 1.8 }}>{fa ? "این نسخه امتیازدهی یا رتبه‌بندی نمی‌کند؛ برای جلوگیری از رتبه‌سازی بدون داده." : "This version intentionally avoids scoring or ranking where comparable verified data is unavailable."}</span>
      <button type="button" onClick={() => setSelected(initial)} style={{ border: "1px solid rgba(148,163,184,.3)", borderRadius: 9, padding: "8px 11px", background: "rgba(148,163,184,.08)", color: "#c5d5da", cursor: "pointer", fontSize: ".68rem" }}>{fa ? "بازنشانی مقایسه" : "Reset comparison"}</button>
    </div>
  </section>;
}
