import { findRegistryTrialMatches, type RegistryTrialMatch } from "@/lib/clinicaltrials-discovery";

export default async function ClinicalTrialsDiscovery({
  term, field, lang,
}: { term: string; field: "condition" | "intervention"; lang: string }) {
  const fa = lang === "fa";
  let trials: RegistryTrialMatch[] = [];
  let unavailable = false;
  try { trials = await findRegistryTrialMatches(term, field); }
  catch { unavailable = true; }

  return (
    <section style={{ background: "#0c1d2b", border: "1px solid #203b4b", borderRadius: 18, padding: "clamp(16px,3vw,28px)", marginTop: 18 }}>
      <h2 style={{ fontSize: 21, marginTop: 0 }}>{fa ? "کارآزمایی‌های ثبت‌شده مرتبط با این عبارت" : "Clinical trial registry matches"}</h2>
      <p style={{ color: "#a9c1cb", fontSize: 13, lineHeight: 1.8 }}>
        {fa
          ? "این موارد با جست‌وجوی نام بیماری یا نماد هدف در فیلدهای رجیستری ClinicalTrials.gov بازیابی شده‌اند؛ تطبیق واژگانی به‌تنهایی ارتباط زیستی، هدف‌گیری درمانی یا رابطه علّی را اثبات نمی‌کند."
          : "These records are retrieved by searching the disease name or target symbol in ClinicalTrials.gov registry fields. A text match alone does not establish a biological association, therapeutic targeting or causality."}
      </p>
      {unavailable ? (
        <p style={{ color: "#e5bf83" }}>{fa ? "سرویس رجیستری موقتاً در دسترس نیست." : "The registry service is temporarily unavailable."}</p>
      ) : trials.length === 0 ? (
        <p style={{ color: "#a9c1cb" }}>{fa ? "در حال حاضر نتیجه‌ای برای این عبارت پیدا نشد." : "No registry records matched this search term."}</p>
      ) : (
        <ul style={{ paddingInlineStart: 22, display: "grid", gap: 14 }}>
          {trials.map((trial) => (
            <li key={trial.nctId} style={{ color: "#c5d7de" }}>
              <a href={trial.url} target="_blank" rel="noreferrer" style={{ color: "#8ce8d7", fontWeight: 700 }}>{trial.title}</a>
              <div style={{ color: "#8da9b5", fontSize: 12, marginTop: 4 }}>
                {trial.nctId} · {[trial.status, trial.phases.join(", "), trial.studyType, trial.lastUpdate].filter(Boolean).join(" · ")}
              </div>
              {trial.references.length > 0 && (
                <div style={{ marginTop: 8, padding: "10px 12px", borderInlineStart: "2px solid #3b8f83", background: "#102536", borderRadius: 8 }}>
                  <strong style={{ display: "block", color: "#8ce8d7", fontSize: 12, marginBottom: 6 }}>
                    {fa ? "ارجاعات علمی ثبت‌شده در رجیستری" : "Registry-listed publication references"}
                  </strong>
                  <ul style={{ margin: 0, paddingInlineStart: 18, display: "grid", gap: 6 }}>
                    {trial.references.map((reference, index) => (
                      <li key={reference.pmid || reference.doi || String(index)} style={{ fontSize: 12, lineHeight: 1.6 }}>
                        <span style={{ color: "#c5d7de" }}>{reference.citation}</span>
                        {reference.pmid && <> · <a href={"https://pubmed.ncbi.nlm.nih.gov/" + reference.pmid + "/"} target="_blank" rel="noreferrer" style={{ color: "#8ce8d7" }}>PMID: {reference.pmid}</a></>}
                        {reference.doi && <> · <a href={"https://doi.org/" + reference.doi} target="_blank" rel="noreferrer" style={{ color: "#8ce8d7" }}>DOI: {reference.doi}</a></>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <a href={`https://clinicaltrials.gov/search?term=${encodeURIComponent(term)}`} target="_blank" rel="noreferrer" style={{ color: "#69ddc6", fontSize: 13 }}>
        {fa ? "باز کردن جست‌وجوی کامل در ClinicalTrials.gov ↗" : "Open full search at ClinicalTrials.gov ↗"}
      </a>
    </section>
  );
}
