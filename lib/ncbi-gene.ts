const EUTILS = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";

type ESearchResponse = {
  esearchresult?: { idlist?: string[] };
};

type NCBIGenomicInfo = {
  chrloc?: string;
  chraccver?: string;
  chrstart?: number;
  chrstop?: number;
  exoncount?: number;
};

type NCBIGeneRecord = {
  uid?: string;
  name?: string;
  description?: string;
  summary?: string;
  chromosome?: string;
  maplocation?: string;
  otheraliases?: string;
  otherdesignations?: string;
  nomenclaturesymbol?: string;
  nomenclaturename?: string;
  nomenclaturestatus?: string;
  genomicinfo?: NCBIGenomicInfo[];
  organism?: { scientificname?: string; commonname?: string; taxid?: number };
  locationhist?: { annotationrelease?: string; assemblyaccver?: string; chraccver?: string }[];
};

type ESummaryResponse = {
  result?: Record<string, NCBIGeneRecord | string[]>;
};

export type NCBIGene = {
  geneId: string;
  symbol: string;
  description: string;
  officialName: string;
  nomenclatureStatus: string | null;
  summary: string | null;
  organism: string;
  taxId: number | null;
  chromosome: string | null;
  mapLocation: string | null;
  aliases: string[];
  otherDesignations: string[];
  chromosomeAccession: string | null;
  genomicStart: number | null;
  genomicEnd: number | null;
  exonCount: number | null;
  annotationRelease: string | null;
};

async function ncbiJson<T>(endpoint: string, params: URLSearchParams): Promise<T> {
  params.set("tool", "pcell");
  const response = await fetch(`${EUTILS}/${endpoint}.fcgi?${params.toString()}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 21600 },
  });
  if (!response.ok) {
    throw new Error(`NCBI E-utilities returned HTTP ${response.status}.`);
  }
  return response.json() as Promise<T>;
}

export async function getNCBIGene(input: string): Promise<NCBIGene | null> {
  const value = input.trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,24}$/.test(value)) {
    throw new Error("Invalid gene symbol or NCBI Gene ID.");
  }

  let geneId = /^\d{1,9}$/.test(value) ? value : "";
  if (!geneId) {
    const searchParams = new URLSearchParams({
      db: "gene",
      term: `${value}[Gene Name] AND Homo sapiens[Organism]`,
      retmode: "json",
      retmax: "1",
    });
    const search = await ncbiJson<ESearchResponse>("esearch", searchParams);
    geneId = search.esearchresult?.idlist?.[0] ?? "";
  }
  if (!geneId) return null;

  const summaryParams = new URLSearchParams({
    db: "gene",
    id: geneId,
    retmode: "json",
  });
  const summary = await ncbiJson<ESummaryResponse>("esummary", summaryParams);
  const record = summary.result?.[geneId];
  if (!record || Array.isArray(record)) return null;

  const info = record.genomicinfo?.[0];
  const release = record.locationhist?.[0]?.annotationrelease ?? null;
  return {
    geneId,
    symbol: record.nomenclaturesymbol || record.name || value.toUpperCase(),
    description: record.description || record.nomenclaturename || "",
    officialName: record.nomenclaturename || record.description || "",
    nomenclatureStatus: record.nomenclaturestatus || null,
    summary: record.summary || null,
    organism: record.organism?.scientificname || "Homo sapiens",
    taxId: record.organism?.taxid ?? null,
    chromosome: record.chromosome || info?.chrloc || null,
    mapLocation: record.maplocation || null,
    aliases: (record.otheraliases || "").split(/[,;]/).map((item) => item.trim()).filter(Boolean),
    otherDesignations: (record.otherdesignations || "").split("|").map((item) => item.trim()).filter(Boolean),
    chromosomeAccession: info?.chraccver || null,
    genomicStart: info?.chrstart ?? null,
    genomicEnd: info?.chrstop ?? null,
    exonCount: info?.exoncount ?? null,
    annotationRelease: release,
  };
}
