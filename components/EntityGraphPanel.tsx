import type { EntityGraphRow } from "@/lib/intelligence";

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
  const grouped = new Map<string, EntityGraphRow[]>();
  for (const row of rows) {
    if (!grouped.has(row.entity_type)) grouped.set(row.entity_type, []);
    grouped.get(row.entity_type)!.push(row);
  }
  const totalLinks = rows.reduce((sum, row) => sum + row.record_count, 0);
  return (
    <section style={{ margin: "20px 0 28px", border: "1px solid rgba(88,224,194,.2)", borderRadius: 14, padding: 16, background: "rgba(12,31,43,.5)" }}>
      <div className="intel-section-head" style={{ marginBottom: 8 }}>
        <div><p className="eyebrow">CELL-THERAPY ENTITY GRAPH</p><h2>{fa ? "نقشه ارتباط موجودیت‌ها" : "Cell-therapy entity map"}</h2></div>
        <span>{fa ? "پیوندهای مبتنی بر شواهد منبع" : "Source-grounded relationships"}</span>
      </div>
      <p style={{ color: "#91a8b5", fontSize: ".7rem", lineHeight: 1.8, margin: "0 0 13px" }}>
        {fa
          ? "این نقشه فقط ارتباط‌هایی را نمایش می‌دهد که از فیلدهای صریح منبع، شناسه رجیستری یا برچسب طبقه‌بندی موجود استخراج شده‌اند. نام حامی اصلی، مالکیت محصول را اثبات نمی‌کند."
          : "Links are extracted only from explicit source fields, registry identifiers or existing taxonomy tags. A lead-sponsor name does not establish product ownership."}
      </p>
      {!available ? <p role="status" style={{ color: "#e6bd83", fontSize: ".74rem" }}>{fa ? "جدول ارتباط موجودیت‌ها هنوز آماده نیست." : "The entity-link tables are not available yet."}</p> :
        rows.length === 0 ? <p style={{ color: "#91a8b5", fontSize: ".74rem" }}>{fa ? "پس از اجرای گردآورنده، ارتباط‌ها اینجا ظاهر می‌شوند." : "Relationships will appear after the entity collector runs."}</p> :
        <>
          <div style={{ color: "#58e0c2", fontSize: ".7rem", marginBottom: 12 }}>{number.format(rows.length)} {fa ? "موجودیت برتر" : "top entities"} · {number.format(totalLinks)} {fa ? "پیوند رکوردی" : "record links"}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 10 }}>
            {[...grouped.entries()].map(([kind, items]) => (
              <div key={kind} style={{ border: "1px solid rgba(153,183,197,.13)", borderRadius: 10, padding: 11 }}>
                <strong style={{ color: "#cfe6e9", fontSize: ".72rem" }}>{labels[kind]?.[fa ? "fa" : "en"] ?? kind}</strong>
                <div style={{ display: "grid", gap: 7, marginTop: 9 }}>
                  {items.slice(0, 8).map((item) => (
                    <details key={item.entity_key} style={{ borderBottom: "1px solid rgba(153,183,197,.1)", paddingBottom: 6 }}>
                      <summary style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "start", cursor: "pointer", listStylePosition: "inside" }}>
                        <span style={{ color: "#aebfc8", fontSize: ".68rem", lineHeight: 1.5 }}>{item.canonical_name}</span>
                        <b style={{ color: "#58e0c2", fontSize: ".68rem", whiteSpace: "nowrap" }}>{number.format(item.record_count)}</b>
                      </summary>
                      {item.records.length > 0 && <div style={{ display: "grid", gap: 7, margin: "8px 0 3px 12px" }}>
                        {item.records.slice(0, 5).map((record, index) => (
                          <div key={record.url + index}>
                            <a href={record.url} target="_blank" rel="noopener noreferrer" style={{ color: "#d2e4e9", fontSize: ".66rem", lineHeight: 1.5, textDecoration: "none" }}>{record.title}</a>
                            <div style={{ color: "#8199a6", fontSize: ".61rem" }}>
                              {record.source ?? "Source"}{record.source_type ? " · " + record.source_type.replaceAll("_", " ") : ""}
                              {record.published_at ? " · " + new Date(record.published_at).toLocaleDateString(fa ? "fa-IR" : "en-US") : ""}
                            </div>
                            <div style={{ color: "#9bc8c5", fontSize: ".6rem", lineHeight: 1.6 }}>
                              {record.evidence_field ? (fa ? "فیلد شواهد: " : "Evidence field: ") + record.evidence_field : (fa ? "فیلد ارتباط مشخص نشده" : "Relationship field not specified")}
                              {record.evidence_value ? " · " + record.evidence_value : ""}
                              {record.confidence ? " · " + (fa ? "اطمینان: " : "Confidence: ") + record.confidence : ""}
                              {record.external_id ? " · ID: " + record.external_id : ""}
                            </div>
                          </div>
                        ))}
                        {item.record_count > 5 && <span style={{ color: "#8199a6", fontSize: ".61rem" }}>{fa ? "۵ رکورد اخیر از " : "5 recent records of "}{number.format(item.record_count)}</span>}
                      </div>}
                    </details>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      }
    </section>
  );
}
