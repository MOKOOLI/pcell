"use client";

import { useMemo, useState } from "react";
import type { EntityGraphRow } from "@/lib/intelligence";
import RecordIdentifiers from "@/components/RecordIdentifiers";

type Props = { rows: EntityGraphRow[]; available: boolean; lang: "fa" | "en" };

const labels: Record<string, { fa: string; en: string }> = {
  organization: { fa: "سازمان‌ها و حامیان", en: "Organizations & sponsors" },
  trial: { fa: "شناسه‌های کارآزمایی", en: "Trial identifiers" },
  modality: { fa: "فناوری‌های سلولی", en: "Cell modalities" },
  indication: { fa: "اندیکاسیون‌ها", en: "Indications" },
  intervention: { fa: "مداخلات", en: "Interventions" },
};

export default function EntityGraphPanel({ rows, available, lang }: Props) {
  const fa = lang === "fa";
  const number = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [expanded, setExpanded] = useState(false);

  const kinds = useMemo(() => [...new Set(rows.map((row) => row.entity_type))].sort(), [rows]);
  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return rows.filter((row) => {
      const typeMatch = kind === "all" || row.entity_type === kind;
      const text = [row.canonical_name, row.entity_type, ...row.records.flatMap((record) => [
        record.title, record.source, record.source_type, record.evidence_field,
        record.evidence_value, record.external_id,
      ])].filter(Boolean).join(" ").toLocaleLowerCase();
      return typeMatch && (!q || text.includes(q));
    }).sort((a, b) => b.record_count - a.record_count || a.canonical_name.localeCompare(b.canonical_name));
  }, [rows, query, kind]);

  const totalLinks = filtered.reduce((sum, row) => sum + row.record_count, 0);
  const visible = expanded ? filtered : filtered.slice(0, 18);
  const entityLabel = (value: string) => labels[value]?.[fa ? "fa" : "en"] ?? value.replaceAll("_", " ");
  const sourceLabel = (value: string | null) => value
    ? value.replaceAll("_", " ")
    : (fa ? "نوع منبع نامشخص" : "Unclassified source");

  return (
    <section className="entity-graph-panel" style={{ margin: "20px 0 28px", border: "1px solid rgba(88,224,194,.2)", borderRadius: 14, padding: 16, background: "rgba(12,31,43,.5)" }}>
      <div className="intel-section-head" style={{ marginBottom: 8 }}>
        <div><p className="eyebrow">CELL-THERAPY ENTITY GRAPH</p><h2>{fa ? "کاوشگر ارتباط موجودیت‌ها" : "Entity relationship explorer"}</h2></div>
        <span>{fa ? "فقط پیوندهای مبتنی بر داده" : "Evidence-backed links only"}</span>
      </div>
      <p style={{ color: "#91a8b5", fontSize: ".7rem", lineHeight: 1.8, margin: "0 0 13px" }}>
        {fa
          ? "هر کارت یک موجودیت ثبت‌شده و رکوردهای پشتیبان آن را نشان می‌دهد. این نمایش، گراف مالکیت یا رابطه قراردادی نیست؛ نوع و فیلد شواهد برای ارزیابی مستقل ارائه شده‌اند."
          : "Each card represents an indexed entity and its supporting records. This is not an ownership or contractual graph; source type and evidence fields are exposed for independent review."}
      </p>
      {!available ? <p role="status" style={{ color: "#e6bd83", fontSize: ".74rem" }}>{fa ? "داده‌های گراف در حال حاضر در دسترس نیستند." : "Entity graph data is currently unavailable."}</p> :
        rows.length === 0 ? <p style={{ color: "#91a8b5", fontSize: ".74rem" }}>{fa ? "پس از آماده‌شدن داده‌های گردآوری‌شده، موجودیت‌ها اینجا ظاهر می‌شوند." : "Entities will appear here when indexed records are available."}</p> :
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 9, marginBottom: 12 }}>
            <div style={{ border: "1px solid rgba(153,183,197,.14)", borderRadius: 10, padding: 10 }}>
              <span style={{ display: "block", color: "#91a8b5", fontSize: ".63rem" }}>{fa ? "موجودیت‌های منطبق" : "Matching entities"}</span>
              <strong style={{ color: "#58e0c2", fontSize: "1.2rem" }}>{number.format(filtered.length)}</strong>
            </div>
            <div style={{ border: "1px solid rgba(153,183,197,.14)", borderRadius: 10, padding: 10 }}>
              <span style={{ display: "block", color: "#91a8b5", fontSize: ".63rem" }}>{fa ? "پیوندهای رکوردی" : "Supporting record links"}</span>
              <strong style={{ color: "#58e0c2", fontSize: "1.2rem" }}>{number.format(totalLinks)}</strong>
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 11 }}>
            <input value={query} onChange={(event) => setQuery(event.target.value)}
              placeholder={fa ? "جست‌وجوی شرکت، فناوری، شناسه یا منبع…" : "Search organization, modality, ID or source…"}
              aria-label={fa ? "جست‌وجو در گراف" : "Search entity graph"}
              style={{ flex: "1 1 240px", minWidth: 0, border: "1px solid rgba(153,183,197,.22)", borderRadius: 9, padding: "9px 11px", color: "#d2e4e9", background: "rgba(4,17,26,.7)" }} />
            <select value={kind} onChange={(event) => setKind(event.target.value)}
              aria-label={fa ? "فیلتر نوع موجودیت" : "Filter entity type"}
              style={{ border: "1px solid rgba(153,183,197,.22)", borderRadius: 9, padding: "9px 11px", color: "#d2e4e9", background: "#102b38" }}>
              <option value="all">{fa ? "همه انواع" : "All entity types"}</option>
              {kinds.map((value) => <option key={value} value={value}>{entityLabel(value)}</option>)}
            </select>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 10 }}>
            {visible.map((item) => (
              <article key={item.entity_key} style={{ border: "1px solid rgba(153,183,197,.16)", borderRadius: 11, padding: 12, background: "rgba(5,20,29,.55)", minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "start" }}>
                  <div style={{ minWidth: 0 }}>
                    <span style={{ color: "#58e0c2", fontSize: ".61rem", textTransform: "uppercase" }}>{entityLabel(item.entity_type)}</span>
                    <h3 style={{ color: "#d6e8eb", fontSize: ".82rem", lineHeight: 1.5, margin: "4px 0 0", overflowWrap: "anywhere" }}>{item.canonical_name}</h3>
                  </div>
                  <span style={{ color: "#58e0c2", fontSize: ".72rem", whiteSpace: "nowrap" }}>{number.format(item.record_count)}</span>
                </div>
                <div style={{ height: 1, background: "rgba(153,183,197,.13)", margin: "10px 0" }} />
                {item.records.length ? <div style={{ display: "grid", gap: 10 }}>
                  {item.records.slice(0, 5).map((record, index) => (
                    <div key={record.url + index} style={{ minWidth: 0 }}>
                      <a href={record.url} target="_blank" rel="noopener noreferrer" style={{ color: "#d2e4e9", fontSize: ".68rem", lineHeight: 1.55, textDecoration: "none" }}>{record.title || (fa ? "رکورد بدون عنوان" : "Untitled record")} ↗</a>
                      <div style={{ color: "#8199a6", fontSize: ".61rem", marginTop: 3 }}>
                        {record.source ?? (fa ? "منبع نامشخص" : "Source not reported")} · {sourceLabel(record.source_type)}
                        {record.published_at ? " · " + new Date(record.published_at).toLocaleDateString(fa ? "fa-IR" : "en-US") : ""}
                      </div>
                      <div style={{ color: "#9bc8c5", fontSize: ".6rem", lineHeight: 1.7, overflowWrap: "anywhere" }}>
                        {record.evidence_field
                          ? (fa ? "فیلد شواهد: " : "Evidence field: ") + record.evidence_field
                          : (fa ? "فیلد شواهد ثبت نشده" : "Evidence field not recorded")}
                        {record.evidence_value ? " · " + record.evidence_value : ""}
                        {record.confidence ? " · " + (fa ? "مبنای پیوند: " : "Linking basis: ") + record.confidence : ""}
                        {record.external_id ? " · ID: " + record.external_id : ""}
                      </div>
                      <RecordIdentifiers title={record.title} url={record.url} externalId={record.external_id} lang={lang} />
                    </div>
                  ))}
                  {item.record_count > 5 && <span style={{ color: "#8199a6", fontSize: ".61rem" }}>{fa ? "نمایش ۵ رکورد از " : "Showing 5 records of "}{number.format(item.record_count)}</span>}
                </div> : <p style={{ color: "#91a8b5", fontSize: ".66rem" }}>{fa ? "رکورد پشتیبان در دسترس نیست." : "No supporting records are available."}</p>}
              </article>
            ))}
          </div>
          {filtered.length > 18 && <button type="button" onClick={() => setExpanded((value) => !value)}
            style={{ marginTop: 12, border: "1px solid rgba(88,224,194,.3)", borderRadius: 9, padding: "8px 12px", color: "#9de8d7", background: "rgba(12,54,59,.4)", cursor: "pointer" }}>
            {expanded ? (fa ? "نمایش کمتر" : "Show less") : (fa ? "نمایش همه موجودیت‌ها" : "Show all entities")} · {number.format(filtered.length)}
          </button>}
          {filtered.length === 0 && <p style={{ color: "#91a8b5", fontSize: ".7rem" }}>{fa ? "موجودیتی با این عبارت یا فیلتر پیدا نشد." : "No entities match this search or filter."}</p>}
        </>
      }
    </section>
  );
}
