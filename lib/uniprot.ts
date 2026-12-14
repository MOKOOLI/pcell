const UNIPROT_SEARCH_ENDPOINT = "https://rest.uniprot.org/uniprotkb/search";

type UniProtText = { value?: string };
type UniProtComment = {
  commentType?: string;
  texts?: UniProtText[];
  subcellularLocations?: { location?: UniProtText; topology?: UniProtText }[];
};
type UniProtFeature = {
  type?: string;
  description?: string;
  location?: { start?: { value?: number }; end?: { value?: number } };
};
type UniProtEntry = {
  primaryAccession?: string;
  uniProtkbId?: string;
  entryType?: string;
  proteinDescription?: {
    recommendedName?: { fullName?: UniProtText };
    alternativeNames?: { fullName?: UniProtText }[];
  };
  genes?: { geneName?: UniProtText; synonyms?: UniProtText[] }[];
  organism?: { scientificName?: string; taxonId?: number };
  sequence?: { length?: number; value?: string };
  comments?: UniProtComment[];
  features?: UniProtFeature[];
  uniProtKBCrossReferences?: {
    database?: string;
    id?: string;
    properties?: { key?: string; value?: string }[];
  }[];
};

export type UniProtProtein = {
  geneSymbol: string;
  accession: string;
  entryId: string;
  proteinName: string;
  organism: string;
  reviewed: boolean;
  sequenceLength: number | null;
  sequence: string | null;
  functions: string[];
  subcellularLocations: string[];
  domains: { name: string; start: number | null; end: number | null }[];
  goTerms: { id: string; label: string }[];
};

export async function getUniProtProtein(geneSymbol: string): Promise<UniProtProtein | null> {
  const symbol = geneSymbol.trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9-]{0,19}$/.test(symbol)) {
    throw new Error("Invalid gene symbol.");
  }

  const params = new URLSearchParams({
    query: `gene_exact:${symbol} AND organism_id:9606 AND reviewed:true`,
    fields: "accession,id,protein_name,gene_names,organism_name,length,sequence,cc_function,cc_subcellular_location,ft_domain,go",
    format: "json",
    size: "1",
  });

  const response = await fetch(`${UNIPROT_SEARCH_ENDPOINT}?${params.toString()}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 21600 },
  });

  if (!response.ok) {
    throw new Error(`UniProt API returned HTTP ${response.status}.`);
  }

  const payload = await response.json() as { results?: UniProtEntry[] };
  const entry = payload.results?.[0];
  if (!entry?.primaryAccession) return null;

  const comments = entry.comments ?? [];
  const functions = comments
    .filter((comment) => comment.commentType === "FUNCTION")
    .flatMap((comment) => (comment.texts ?? []).map((item) => item.value ?? "").filter(Boolean));

  const subcellularLocations = comments
    .filter((comment) => comment.commentType === "SUBCELLULAR LOCATION")
    .flatMap((comment) => (comment.subcellularLocations ?? [])
      .map((item) => item.location?.value ?? "")
      .filter(Boolean));

  const domains = (entry.features ?? [])
    .filter((feature) => feature.type === "Domain")
    .map((feature) => ({
      name: feature.description || "Domain",
      start: feature.location?.start?.value ?? null,
      end: feature.location?.end?.value ?? null,
    }));

  const goTerms = (entry.uniProtKBCrossReferences ?? [])
    .filter((xref) => xref.database === "GO")
    .map((xref) => {
      const term = xref.properties?.find((property) => property.key === "GoTerm")?.value ?? "";
      const separator = term.indexOf(":");
      return {
        id: xref.id ?? "",
        label: separator >= 0 ? term.slice(separator + 1) : term,
      };
    })
    .filter((term) => term.id && term.label);

  return {
    geneSymbol: symbol,
    accession: entry.primaryAccession,
    entryId: entry.uniProtkbId ?? entry.primaryAccession,
    proteinName: entry.proteinDescription?.recommendedName?.fullName?.value
      ?? entry.proteinDescription?.alternativeNames?.[0]?.fullName?.value
      ?? symbol,
    organism: entry.organism?.scientificName ?? "Homo sapiens",
    reviewed: entry.entryType?.toLowerCase().includes("reviewed") ?? true,
    sequenceLength: entry.sequence?.length ?? null,
    sequence: entry.sequence?.value ?? null,
    functions,
    subcellularLocations: [...new Set(subcellularLocations)],
    domains,
    goTerms: goTerms.slice(0, 12),
  };
}
