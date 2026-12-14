import { getUniProtProtein } from "@/lib/uniprot";

type RcsbSearchResponse = {
  total_count?: number;
  result_set?: { identifier?: string; score?: number }[];
};
type RcsbEntry = {
  struct?: { title?: string };
  exptl?: { method?: string }[];
  rcsb_accession_info?: { initial_release_date?: string };
  rcsb_entry_info?: {
    resolution_combined?: number[];
    experimental_method?: string;
    structure_determination_methodology?: string;
  };
  rcsb_primary_citation?: {
    title?: string;
    year?: number;
    pdbx_database_id_DOI?: string;
    rcsb_authors?: string[];
  };
};
type RcsbPolymer = {
  rcsb_polymer_entity?: { pdbx_description?: string };
  entity_poly?: { pdbx_seq_one_letter_code_can?: string; rcsb_entity_polymer_type?: string };
  rcsb_polymer_entity_container_identifiers?: {
    reference_sequence_identifiers?: {
      database_name?: string;
      database_accession?: string;
      entity_sequence_coverage?: number;
    }[];
  };
};

export type ProteinStructure = {
  id: string;
  entryId: string;
  entityId: string;
  title: string;
  modelType: "experimental" | "computed" | "unknown";
  method: string | null;
  resolutionAngstrom: number | null;
  releaseDate: string | null;
  citationTitle: string | null;
  citationYear: number | null;
  doi: string | null;
  authors: string[];
  entityDescription: string | null;
  polymerType: string | null;
  sequenceLength: number | null;
  uniprotCoverage: number | null;
  rcsbUrl: string;
};

function clean(value?: string | null): string | null {
  if (!value) return null;
  const normalized = value.replace(/\s+/g, " ").trim();
  return normalized || null;
}

async function json<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { Accept: "application/json", ...(init?.headers ?? {}) },
    signal: AbortSignal.timeout(16000),
    next: { revalidate: 21600 },
  });
  if (!response.ok) throw new Error(`RCSB PDB HTTP ${response.status}`);
  return response.json() as Promise<T>;
}

export async function getProteinStructures(geneSymbol: string) {
  const protein = await getUniProtProtein(geneSymbol);
  if (!protein) return null;

  const query = {
    query: {
      type: "group",
      logical_operator: "and",
      nodes: [
        {
          type: "terminal",
          service: "text",
          parameters: {
            attribute: "rcsb_polymer_entity_container_identifiers.reference_sequence_identifiers.database_accession",
            operator: "exact_match",
            value: protein.accession,
          },
        },
        {
          type: "terminal",
          service: "text",
          parameters: {
            attribute: "rcsb_polymer_entity_container_identifiers.reference_sequence_identifiers.database_name",
            operator: "exact_match",
            value: "UniProt",
          },
        },
      ],
    },
    return_type: "polymer_entity",
    request_options: {
      paginate: { start: 0, rows: 30 },
      results_content_type: ["experimental", "computational"],
    },
  };

  const searchUrl = new URL("https://search.rcsb.org/rcsbsearch/v2/query");
  searchUrl.searchParams.set("json", JSON.stringify(query));
  const search = await json<RcsbSearchResponse>(searchUrl.toString());
  const entities = (search.result_set ?? [])
    .map((item) => item.identifier)
    .filter((id): id is string => Boolean(id && id.includes("_")));
  const unique = new Map<string, { entryId: string; entityId: string }>();
  for (const id of entities) {
    const splitAt = id.lastIndexOf("_");
    const entryId = id.slice(0, splitAt);
    const entityId = id.slice(splitAt + 1);
    if (entryId && entityId) unique.set(id, { entryId, entityId });
  }

  const structures = await Promise.all([...unique.entries()].slice(0, 20).map(async ([id, parts]) => {
    const [entryResult, polymerResult] = await Promise.allSettled([
      json<RcsbEntry>(`https://data.rcsb.org/rest/v1/core/entry/${encodeURIComponent(parts.entryId)}`),
      json<RcsbPolymer>(`https://data.rcsb.org/rest/v1/core/polymer_entity/${encodeURIComponent(parts.entryId)}/${encodeURIComponent(parts.entityId)}`),
    ]);
    const entry = entryResult.status === "fulfilled" ? entryResult.value : null;
    const polymer = polymerResult.status === "fulfilled" ? polymerResult.value : null;
    const methodology = (entry?.rcsb_entry_info?.structure_determination_methodology || "").toLowerCase();
    const modelType: ProteinStructure["modelType"] = methodology.includes("comput")
      || parts.entryId.startsWith("AF_")
      || parts.entryId.startsWith("MA_")
      ? "computed"
      : entry ? "experimental" : "unknown";
    const refs = polymer?.rcsb_polymer_entity_container_identifiers?.reference_sequence_identifiers ?? [];
    const uniprotRef = refs.find((ref) => ref.database_name === "UniProt" && ref.database_accession === protein.accession);
    const sequence = polymer?.entity_poly?.pdbx_seq_one_letter_code_can;
    return {
      id,
      entryId: parts.entryId,
      entityId: parts.entityId,
      title: clean(entry?.struct?.title) ?? clean(polymer?.rcsb_polymer_entity?.pdbx_description) ?? parts.entryId,
      modelType,
      method: clean(entry?.exptl?.map((item) => item.method).filter(Boolean).join(", "))
        ?? clean(entry?.rcsb_entry_info?.experimental_method),
      resolutionAngstrom: entry?.rcsb_entry_info?.resolution_combined?.[0] ?? null,
      releaseDate: clean(entry?.rcsb_accession_info?.initial_release_date),
      citationTitle: clean(entry?.rcsb_primary_citation?.title),
      citationYear: entry?.rcsb_primary_citation?.year ?? null,
      doi: clean(entry?.rcsb_primary_citation?.pdbx_database_id_DOI),
      authors: (entry?.rcsb_primary_citation?.rcsb_authors ?? []).slice(0, 8),
      entityDescription: clean(polymer?.rcsb_polymer_entity?.pdbx_description),
      polymerType: clean(polymer?.entity_poly?.rcsb_entity_polymer_type),
      sequenceLength: sequence ? sequence.replace(/\s+/g, "").length : null,
      uniprotCoverage: uniprotRef?.entity_sequence_coverage ?? null,
      rcsbUrl: `https://www.rcsb.org/structure/${parts.entryId}`,
    } satisfies ProteinStructure;
  }));

  structures.sort((a, b) => {
    if (a.modelType !== b.modelType) return a.modelType === "experimental" ? -1 : 1;
    return (a.resolutionAngstrom ?? 99) - (b.resolutionAngstrom ?? 99);
  });

  return {
    source: "RCSB PDB Search API + Data API",
    sourceUrl: "https://www.rcsb.org/docs/programmatic-access/web-apis-overview",
    geneSymbol: protein.geneSymbol,
    proteinName: protein.proteinName,
    uniprotAccession: protein.accession,
    totalHits: search.total_count ?? structures.length,
    count: structures.length,
    structures,
    retrievedAt: new Date().toISOString(),
    interpretation: "A structure hit is evidence that a related molecular entity has a deposited or computed model. It does not by itself establish the full-length native conformation, target accessibility, binding affinity or clinical actionability.",
  };
}
