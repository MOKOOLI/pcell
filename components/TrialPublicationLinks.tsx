import { findTrialsReferencingPublication } from "@/lib/trial-publication-links";

export default async function TrialPublicationLinks({
  pmid, doi, lang,
}: { pmid: string | null; doi: string; lang: string }) {
  const fa = lang === "fa";
  let trials: Awaited<ReturnType<typeof findTrialsReferencingPublication>> = [];
  let unavailable = false;
  try {
    trials = await findTrialsReferencingPublication({ pmid, doi });
  } catch {
    unavailable = true;
  }
  return (
    <section className="intel-record" style={{ marginTop: 18 }}>
      <h2>{fa ? "کارآزمایی‌هایی که این مقاله را ارجاع داده‌اند" : "Clinical trials citing this publication"}</h2>
      <p className="intel-disclaimer">
        {fa
          ? "فقط رکوردهایی نمایش داده می‌شوند که PMID یا DOI دقیق این مقاله در بخش ارجاعات رجیستری آن‌ها وجود داشته باشد. این پیوند به‌تنهایی به معنی نتیجه‌گیری یا تأیید اثربخشی مقاله نیست."
          : "Only registry records containing this publication’s exact PMID or DOI in their reference list are shown. This link alone does not imply that the article reports trial results or confirms efficacy."}
      </p>
      {unavailable ? (
        <p>{fa ? "جست‌وجوی رجیستری موقتاً در دسترس نیست." : "Registry lookup is temporarily unavailable."}</p>
      ) : trials.length === 0 ? (
        <p>{fa ? "ارجاع دقیق و قابل‌تأییدی در رکوردهای بازیابی‌شده پیدا نشد." : "No exact, verifiable registry reference was found in the retrieved records."}</p>
      ) : (
        <ul style={{ display: "grid", gap: 10, paddingInlineStart: 20 }}>
          {trials.map((trial) => (
            <li key={trial.nctId}>
              <a href={`https://clinicaltrials.gov/study/${trial.nctId}`} target="_blank" rel="noopener noreferrer">
                {trial.title}
              </a>
              <div className="intel-disclaimer">
                {trial.nctId} · {trial.matchedBy} · {[trial.status, trial.lastUpdate].filter(Boolean).join(" · ")}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="intel-disclaimer">{fa ? "منبع: ClinicalTrials.gov API v2 · حداکثر ۸ رکورد" : "Source: ClinicalTrials.gov API v2 · up to 8 records"}</p>
    </section>
  );
}
