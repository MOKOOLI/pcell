"use client";

import { useMemo, useState } from "react";
import { iranIndustryActors, iranActorEvidenceNotes, type IranIndustryActor } from "@/data/iran-industry-actors";

type Props = { fa: boolean };

const categories = ["all", "manufacturer", "research", "service", "trial-sponsor", "manufacturer-and-service", "research-and-service", "equipment-provider", "biomaterials-provider", "cell-product-developer"] as const;

export default function IranIndustryRegistry({ fa }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]>("all");
  const [cellOnly, setCellOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return iranIndustryActors.filter((actor) => {
      if (category !== "all" && actor.category !== category) return false;
      if (cellOnly && actor.scope !== "cell-therapy") return false;
      if (!q) return true;
      return [actor.name, actor.nameFa, actor.city, ...actor.capabilities].filter(Boolean).join(" ").toLowerCase().includes(q);
    });
  }, [query, category, cellOnly]);

  const categoryLabel = (value: string) => {
    const labels: Record<string, [string, string]> = {
      manufacturer: ["تولیدکننده / توسعه‌دهنده محصول", "Manufacturer / product developer"],
      research: ["مجموعه پژوهشی", "Research organization"],
      service: ["ارائه‌دهنده خدمات", "Service provider"],
      "trial-sponsor": ["حامی ثبت‌شده کارآزمایی", "Registered trial sponsor"],
      "manufacturer-and-service": ["تولیدکننده و ارائه‌دهنده خدمات", "Manufacturer & service provider"],
      "research-and-service": ["پژوهش و ارائه خدمات", "Research & service provider"],
      "equipment-provider": ["تأمین‌کننده تجهیزات", "Equipment provider"],
      "biomaterials-provider": ["تأمین‌کننده بیومتریال", "Biomaterials provider"],
      "cell-product-developer": ["توسعه‌دهنده محصولات سلولی", "Cell product developer"],
      all: ["همه نقش‌ها", "All roles"]
    };
    return labels[value]?.[fa ? 0 : 1] ?? value;
  };
  const evidenceLabel = (actor: IranIndustryActor) => {
    if (actor.evidenceLevel === "primary-registry") return fa ? "ثبت رسمی کارآزمایی" : "Primary trial registry";
    if (actor.evidenceLevel === "peer-reviewed-product") return fa ? "مقاله محصول‌محور" : "Peer-reviewed product evidence";
    return fa ? "فهرست پژوهشی داوری‌شده" : "Peer-reviewed sector inventory";
  };

  return <section style={{ margin: "28px 0", border: "1px solid rgba(88,224,194,.22)", borderRadius: 18, padding: "clamp(14px,2.5vw,24px)", background: "linear-gradient(145deg,rgba(12,35,47,.88),rgba(7,18,29,.92))" }}>
    <div className="intel-section-head" style={{ marginBottom: 8 }}>
      <div><p className="eyebrow">IRAN INDUSTRY ACTOR REGISTRY</p><h2>{fa ? "بانک بازیگران صنعت و پژوهش" : "Industry & research actor registry"}</h2></div>
      <span>{fa ? "نسخه پایه مستند" : "Evidence-linked baseline"}</span>
    </div>
    <p style={{ color: "#91a8b5", fontSize: ".76rem", lineHeight: 1.9, margin: "0 0 16px" }}>{fa ? iranActorEvidenceNotes.inventory : "The source review compiles the wider tissue-engineering ecosystem through 2024; it includes cell, biomaterial, equipment, service and research entities, not only cell-therapy companies."}</p>
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 9, marginBottom: 12 }}>
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={fa ? "جست‌وجوی نام، شهر یا فناوری..." : "Search name, city or capability..."} aria-label={fa ? "جست‌وجوی بازیگران" : "Search actors"} style={{ minWidth: 0, border: "1px solid rgba(148,163,184,.24)", borderRadius: 10, padding: "11px 12px", background: "rgba(4,14,24,.75)", color: "#e5f1f4", fontSize: ".78rem" }} />
      <select value={category} onChange={(e) => setCategory(e.target.value as (typeof categories)[number])} aria-label={fa ? "فیلتر نقش" : "Filter by role"} style={{ minWidth: 0, border: "1px solid rgba(148,163,184,.24)", borderRadius: 10, padding: "11px 12px", background: "#0b1c29", color: "#e5f1f4", fontSize: ".78rem" }}>
        {categories.map((value) => <option key={value} value={value}>{categoryLabel(value)}</option>)}
      </select>
    </div>
    <label style={{ display: "flex", alignItems: "center", gap: 8, color: "#b7c8ce", fontSize: ".75rem", marginBottom: 14, cursor: "pointer" }}>
      <input type="checkbox" checked={cellOnly} onChange={(e) => setCellOnly(e.target.checked)} />
      {fa ? "فقط شواهد با تمرکز مستقیم بر سلول‌درمانی" : "Only entries with a direct cell-therapy focus"}
    </label>
    <div style={{ display: "flex", justifyContent: "space-between", color: "#8da6b1", fontSize: ".7rem", marginBottom: 10 }}>
      <span>{fa ? "نتایج منطبق" : "Matching records"}</span><b style={{ color: "#78d8c6" }}>{filtered.length.toLocaleString(fa ? "fa-IR" : "en-US")}</b>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,285px),1fr))", gap: 11 }}>
      {filtered.map((actor) => <article key={actor.id} style={{ border: "1px solid rgba(153,183,197,.16)", borderRadius: 13, padding: 14, background: "rgba(5,17,27,.56)", display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 7 }}>
          <span style={{ color: actor.confidence === "documented" ? "#58e0c2" : "#e5bd78", fontSize: ".62rem", fontWeight: 700 }}>{evidenceLabel(actor).toUpperCase()}</span>
          <span style={{ color: "#9bb1bd", fontSize: ".62rem" }}>{categoryLabel(actor.category)}</span>
        </div>
        <h3 style={{ margin: 0, color: "#e5f1f4", fontSize: ".92rem", lineHeight: 1.6 }}>{fa && actor.nameFa ? actor.nameFa : actor.name}</h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          <span style={{ borderRadius: 20, padding: "3px 8px", background: "rgba(88,224,194,.1)", color: "#8fe4d2", fontSize: ".62rem" }}>{actor.scope === "cell-therapy" ? (fa ? "تمرکز سلولی مستقیم" : "Direct cell-therapy focus") : (fa ? "مهندسی بافت گسترده‌تر" : "Broader tissue engineering")}</span>
          {actor.city ? <span style={{ borderRadius: 20, padding: "3px 8px", background: "rgba(148,163,184,.1)", color: "#b8c8cf", fontSize: ".62rem" }}>{actor.city}</span> : null}
        </div>
        <p style={{ margin: 0, color: "#b7c8ce", fontSize: ".72rem", lineHeight: 1.8 }}>{actor.evidence}</p>
        <div style={{ color: "#8fe4d2", fontSize: ".68rem", lineHeight: 1.8 }}>{actor.capabilities.join(" · ")}</div>
        <p style={{ margin: 0, color: "#e5bd78", fontSize: ".67rem", lineHeight: 1.8 }}>{actor.caveat}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: "auto", paddingTop: 7, borderTop: "1px solid rgba(153,183,197,.12)" }}>
          <a href={actor.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#78d8c6", fontSize: ".68rem" }}>{fa ? "مدرک ↗" : "Evidence ↗"}</a>
          {actor.officialUrl ? <a href={actor.officialUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#9bbbd0", fontSize: ".68rem" }}>{fa ? "وب‌سایت سازمان ↗" : "Organization website ↗"}</a> : null}
        </div>
      </article>)}
      {filtered.length === 0 ? <p style={{ color: "#9bb1bd", fontSize: ".78rem" }}>{fa ? "موردی با این فیلترها پیدا نشد." : "No records match these filters."}</p> : null}
    </div>
    <p style={{ color: "#8199a5", fontSize: ".68rem", lineHeight: 1.9, margin: "14px 0 0" }}>{fa ? iranActorEvidenceNotes.freshness : iranActorEvidenceNotes.freshness}</p>
  </section>;
}
