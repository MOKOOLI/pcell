type EvidenceSource = {
  name: string;
  identifier: string;
  url: string;
  role: string;
};

export default function EvidenceProvenance({
  lang, sources, discoveryTerm,
}: {
  lang: string;
  sources: EvidenceSource[];
  discoveryTerm: string;
}) {
  const fa = lang === "fa";
  return (
    <section style={{ background: "#102536", border: "1px solid #315267", borderRadius: 16, padding: "clamp(16px,3vw,24px)", marginTop: 20 }}>
      <p style={{ color: "#69ddc6", letterSpacing: ".12em", fontSize: 11, margin: "0 0 8px" }}>PCELL / EVIDENCE PROVENANCE</p>
      <h2 style={{ fontSize: 20, margin: "0 0 10px" }}>{fa ? "ردیابی منبع و مبنای شواهد" : "Source trail & evidence basis"}</h2>
      <p style={{ color: "#c5d7de", lineHeight: 1.85, margin: "0 0 16px" }}>
        {fa
          ? "شناسه‌های زیر مستقیماً از رکوردهای مرجع دریافت شده‌اند. نتایج جست‌وجوی مقاله و کارآزمایی در این صفحه برای کشف منابع هستند؛ تطبیق واژگانی به‌تنهایی رابطه زیستی یا درمانی را تأیید نمی‌کند."
          : "The identifiers below come directly from reference records. Literature and trial search results on this page are discovery leads; text matching alone does not validate a biological or therapeutic relationship."}
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 10 }}>
        {sources.map((source) => (
          <div key={source.name + source.identifier} style={{ background: "#0b1c29", border: "1px solid #29495b", borderRadius: 12, padding: 14, minWidth: 0 }}>
            <strong style={{ display: "block", color: "#8ce8d7", marginBottom: 6 }}>{source.name}</strong>
            <code style={{ color: "#e8f3f5", overflowWrap: "anywhere", fontSize: 12 }}>{source.identifier}</code>
            <p style={{ color: "#91aebb", fontSize: 12, lineHeight: 1.7, margin: "8px 0" }}>{source.role}</p>
            <a href={source.url} target="_blank" rel="noreferrer" style={{ color: "#69ddc6", fontSize: 12 }}>
              {fa ? "بازکردن رکورد منبع ↗" : "Open source record ↗"}
            </a>
          </div>
        ))}
      </div>
      <div style={{ borderTop: "1px solid #29495b", marginTop: 16, paddingTop: 12 }}>
        <span style={{ color: "#91aebb", fontSize: 12 }}>{fa ? "عبارت جست‌وجوی اکتشافی: " : "Discovery query: "}</span>
        <strong style={{ color: "#e8f3f5", fontSize: 12 }}>{discoveryTerm}</strong>
      </div>
    </section>
  );
}
