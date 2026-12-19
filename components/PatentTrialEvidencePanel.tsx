import type { PatentTrialEvidenceLink } from "@/lib/intelligence";
import RecordIdentifiers from "@/components/RecordIdentifiers";

type Props = {
  links: PatentTrialEvidenceLink[];
  available: boolean;
  lang: "fa" | "en";
};

export default function PatentTrialEvidencePanel({ links, available, lang }: Props) {
  const fa = lang === "fa";
  return (
    <section className="patent-trial-evidence-panel" style={{ margin: "20px 0 28px", border: "1px solid rgba(88,224,194,.2)", borderRadius: 14, padding: 16, background: "rgba(12,31,43,.5)" }}>
      <div className="intel-section-head" style={{ marginBottom: 8 }}>
        <div>
          <p className="eyebrow">PATENT ↔ CLINICAL TRIAL EVIDENCE</p>
          <h2>{fa ? "ارتباط مستند پتنت و کارآزمایی" : "Patent-to-trial evidence links"}</h2>
        </div>
        <span>{fa ? "فقط ارجاع صریح NCT" : "Explicit NCT references only"}</span>
      </div>
      <p style={{ color: "#91a8b5", fontSize: ".7rem", lineHeight: 1.8, margin: "0 0 13px" }}>
        {fa
          ? "ارتباط فقط زمانی نمایش داده می‌شود که متن یا نشانی رکورد پتنت، شناسه NCT دقیق یک کارآزمایی ثبت‌شده را ذکر کند. این ارتباط به‌تنهایی اثبات‌کننده مالکیت، مجوز فناوری یا رابطه حقوقی نیست."
          : "A link appears only when a patent record's text or URL explicitly cites the exact NCT identifier of an indexed trial. This does not establish ownership, licensing or a legal relationship."}
      </p>
      {!available ? (
        <p role="status" style={{ color: "#e6bd83", fontSize: ".74rem" }}>
          {fa ? "داده‌های ارتباط هنوز در دسترس نیستند؛ وضعیت دیتابیس را بررسی کنید." : "Evidence-link data is currently unavailable; check database readiness."}
        </p>
      ) : links.length === 0 ? (
        <p style={{ color: "#91a8b5", fontSize: ".74rem" }}>
          {fa ? "فعلاً ارجاع صریح و قابل‌تطبیقی پیدا نشد. نبود نتیجه به معنی نبود ارتباط واقعی نیست." : "No explicit matching references found yet. No result does not prove that no real-world relationship exists."}
        </p>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {links.map((link) => (
            <article key={link.patent_id + ":" + link.trial_id + ":" + link.evidence_value} style={{ border: "1px solid rgba(153,183,197,.13)", borderRadius: 10, padding: 12, display: "grid", gap: 8 }}>
              <div>
                <span style={{ color: "#58e0c2", fontSize: ".62rem" }}>{fa ? "پتنت" : "PATENT"}</span>
                <div><a href={link.patent_url} target="_blank" rel="noopener noreferrer" style={{ color: "#d2e4e9", fontSize: ".76rem", textDecoration: "none" }}>{link.patent_title}</a></div>
                <small style={{ color: "#8199a6" }}>{link.patent_source || "Patent source"}{link.patent_external_id ? " · " + link.patent_external_id : ""}</small>
                <RecordIdentifiers title={link.patent_title} url={link.patent_url} externalId={link.patent_external_id} lang={lang} />
              </div>
              <div role="group" aria-label={fa ? "جزئیات تطبیق شواهد" : "Evidence match details"} style={{ borderInlineStart: "2px solid rgba(88,224,194,.55)", padding: "7px 10px", background: "rgba(5,20,29,.42)", borderRadius: 7, display: "grid", gap: 4 }}>
                <span style={{ color: "#58e0c2", fontSize: ".63rem" }}>{fa ? "مبنای تطبیق صریح" : "EXPLICIT MATCH BASIS"}</span>
                <span style={{ color: "#d2e4e9", fontSize: ".68rem", overflowWrap: "anywhere" }}>
                  {fa ? "شناسه مشترک: " : "Shared identifier: "}<strong>{link.evidence_value}</strong>
                </span>
                <span style={{ color: "#91a8b5", fontSize: ".64rem", overflowWrap: "anywhere" }}>
                  {fa ? "محل یافتن شناسه: " : "Identifier found in field: "}{link.evidence_field || (fa ? "نامشخص" : "Not reported")}
                </span>
              </div>
              <div>
                <span style={{ color: "#58e0c2", fontSize: ".62rem" }}>{fa ? "کارآزمایی بالینی" : "CLINICAL TRIAL"}</span>
                <div><a href={link.trial_url} target="_blank" rel="noopener noreferrer" style={{ color: "#d2e4e9", fontSize: ".76rem", textDecoration: "none" }}>{link.trial_title}</a></div>
                <small style={{ color: "#8199a6" }}>{link.trial_external_id}{link.trial_phase ? " · " + link.trial_phase : ""}{link.trial_status ? " · " + link.trial_status : ""}</small>
                <RecordIdentifiers title={link.trial_title} url={link.trial_url} externalId={link.trial_external_id} lang={lang} />
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
