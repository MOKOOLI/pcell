const API = "https://clinicaltrials.gov/api/v2/studies";

export type RegistryTrialMatch = {
  nctId: string;
  title: string;
  status: string | null;
  phases: string[];
  studyType: string | null;
  url: string;
  lastUpdate: string | null;
  references: { pmid: string | null; citation: string; doi: string | null }[];
};

export async function findRegistryTrialMatches(term: string, field: "condition" | "intervention"): Promise<RegistryTrialMatch[]> {
  const cleanTerm = term.trim().slice(0, 120);
  if (!cleanTerm) return [];
  const params = new URLSearchParams({
    [field === "condition" ? "query.cond" : "query.intr"]: cleanTerm,
    pageSize: "8",
    format: "json",
    "sort": "LastUpdatePostDate:desc",
    "fields": "NCTId,BriefTitle,OverallStatus,Phase,StudyType,LastUpdatePostDate,ReferencePMID,ReferenceCitation",
  });
  const response = await fetch(`${API}?${params.toString()}`, {
    headers: { Accept: "application/json", "User-Agent": "PCELL-Research-Index/2.0" },
    next: { revalidate: 21600 },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`ClinicalTrials.gov returned HTTP ${response.status}`);
  const payload = await response.json() as { studies?: Array<{ protocolSection?: { identificationModule?: { nctId?: unknown; briefTitle?: unknown }; statusModule?: { overallStatus?: unknown; lastUpdatePostDateStruct?: { date?: unknown } }; designModule?: { phases?: unknown; studyType?: unknown }; referencesModule?: { references?: Array<{ pmid?: unknown; citation?: unknown }> } } }> };
  return (payload.studies || []).flatMap((study) => {
    const protocol = study.protocolSection || {};
    const identification = protocol.identificationModule || {};
    const status = protocol.statusModule || {};
    const design = protocol.designModule || {};
    const references = (protocol.referencesModule?.references || []).flatMap((reference) => {
      const citation = typeof reference.citation === "string" ? reference.citation.trim() : "";
      const pmid = typeof reference.pmid === "string" && /^\d+$/.test(reference.pmid) ? reference.pmid : null;
      if (!citation && !pmid) return [];
      const doiMatch = citation.match(/\b10\.\d{4,9}\/[A-Z0-9._;()/:+-]+/i);
      return [{ pmid, citation: citation || (pmid ? `PubMed PMID ${pmid}` : ""), doi: doiMatch?.[0]?.replace(/[.,;]+$/, "") || null }];
    }).slice(0, 12);
    const nctId = identification.nctId;
    if (typeof nctId !== "string" || !/^NCT\d{8}$/.test(nctId)) return [];
    return [{
      nctId,
      title: typeof identification.briefTitle === "string" ? identification.briefTitle : nctId,
      status: typeof status.overallStatus === "string" ? status.overallStatus : null,
      phases: Array.isArray(design.phases) ? design.phases.filter((value: unknown): value is string => typeof value === "string") : [],
      studyType: typeof design.studyType === "string" ? design.studyType : null,
      url: `https://clinicaltrials.gov/study/${nctId}`,
      lastUpdate: typeof status.lastUpdatePostDateStruct?.date === "string" ? status.lastUpdatePostDateStruct.date : null,
      references,
    }];
  });
}
