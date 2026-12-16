const API = "https://clinicaltrials.gov/api/v2/studies";

export type PublicationTrial = {
  nctId: string;
  title: string;
  status: string | null;
  lastUpdate: string | null;
  matchedBy: "PMID" | "DOI";
};

type RegistryStudy = {
  protocolSection?: {
    identificationModule?: { nctId?: unknown; briefTitle?: unknown };
    statusModule?: { overallStatus?: unknown; lastUpdatePostDateStruct?: { date?: unknown } };
    referencesModule?: { references?: Array<{ pmid?: unknown; citation?: unknown }> };
  };
};

function normalizeDoi(value: string): string {
  return value.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").replace(/[.,;]+$/, "").trim().toLowerCase();
}

function citationDoi(citation: string): string | null {
  const match = citation.match(/\b10\.\d{4,9}\/[A-Z0-9._;()/:+-]+/i);
  return match?.[0]?.replace(/[.,;]+$/, "").toLowerCase() ?? null;
}

async function searchByIdentifier(identifier: string): Promise<RegistryStudy[]> {
  const params = new URLSearchParams({
    "query.term": identifier,
    pageSize: "100",
    format: "json",
    sort: "LastUpdatePostDate:desc",
    fields: "NCTId,BriefTitle,OverallStatus,LastUpdatePostDate,ReferencePMID,ReferenceCitation",
  });
  const response = await fetch(`${API}?${params.toString()}`, {
    headers: { Accept: "application/json", "User-Agent": "PCELL-Research-Index/2.0" },
    next: { revalidate: 21600 },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`ClinicalTrials.gov returned HTTP ${response.status}`);
  const payload = await response.json() as { studies?: RegistryStudy[] };
  return payload.studies ?? [];
}

export async function findTrialsReferencingPublication(input: {
  pmid?: string | null;
  doi?: string | null;
}): Promise<PublicationTrial[]> {
  const pmid = input.pmid && /^\\d+$/.test(input.pmid) ? input.pmid : null;
  const doi = input.doi ? normalizeDoi(input.doi) : null;
  if (!pmid && !doi) return [];

  const identifiers = [pmid, doi].filter((value): value is string => Boolean(value));
  const responses = await Promise.allSettled(identifiers.map(searchByIdentifier));
  const matches = new Map<string, PublicationTrial>();

  for (let index = 0; index < responses.length; index += 1) {
    const result = responses[index];
    if (result.status !== "fulfilled") continue;
    const matchedBy = identifiers[index] === pmid ? "PMID" : "DOI";
    for (const study of result.value) {
      const protocol = study.protocolSection ?? {};
      const id = protocol.identificationModule?.nctId;
      if (typeof id !== "string" || !/^NCT\\d{8}$/.test(id)) continue;
      const references = protocol.referencesModule?.references ?? [];
      const exact = references.some((reference) => {
        if (matchedBy === "PMID") return typeof reference.pmid === "string" && reference.pmid === pmid;
        return typeof reference.citation === "string" && citationDoi(reference.citation) === doi;
      });
      if (!exact) continue;
      const status = protocol.statusModule ?? {};
      matches.set(id, {
        nctId: id,
        title: typeof protocol.identificationModule?.briefTitle === "string" ? protocol.identificationModule.briefTitle : id,
        status: typeof status.overallStatus === "string" ? status.overallStatus : null,
        lastUpdate: typeof status.lastUpdatePostDateStruct?.date === "string" ? status.lastUpdatePostDateStruct.date : null,
        matchedBy,
      });
    }
  }
  return [...matches.values()].sort((a, b) => (b.lastUpdate ?? "").localeCompare(a.lastUpdate ?? "")).slice(0, 8);
}
