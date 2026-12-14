import { NextResponse } from "next/server";
import { getUniProtProtein } from "@/lib/uniprot";

export const revalidate = 21600;

type ReactomePathway = {
  dbId?: number;
  displayName?: string;
  stId?: string;
  stIdVersion?: string;
  isInDisease?: boolean;
  isInferred?: boolean;
  speciesName?: string;
  hasDiagram?: boolean;
  lastUpdatedDate?: string;
  schemaClass?: string;
};

async function reactomeJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 21600 },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Reactome HTTP ${response.status}`);
  return response.json() as Promise<T>;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ geneSymbol: string }> },
) {
  const { geneSymbol } = await params;
  try {
    const protein = await getUniProtProtein(geneSymbol);
    if (!protein) {
      return NextResponse.json({ error: "No reviewed human UniProtKB entry found for this gene." }, { status: 404 });
    }
    const mappingUrl = new URL(
      `https://reactome.org/ContentService/data/mapping/UniProt/${encodeURIComponent(protein.accession)}/pathways`,
    );
    mappingUrl.searchParams.set("species", "9606");
    const [pathways, release] = await Promise.all([
      reactomeJson<ReactomePathway[]>(mappingUrl.toString()),
      reactomeJson<string>("https://reactome.org/ContentService/data/database/version").catch(() => "unknown"),
    ]);
    const results = (Array.isArray(pathways) ? pathways : [])
      .filter((item) => item.stId && item.displayName)
      .map((item) => ({
        id: item.stId,
        name: item.displayName,
        version: item.stIdVersion ?? null,
        diseaseRelated: item.isInDisease ?? false,
        inferred: item.isInferred ?? false,
        hasDiagram: item.hasDiagram ?? false,
        lastUpdated: item.lastUpdatedDate ?? null,
        url: `https://reactome.org/content/detail/${item.stId}`,
      }));
    return NextResponse.json({
      source: "Reactome Content Service",
      sourceUrl: "https://reactome.org/dev/content-service",
      reactomeRelease: String(release).trim() || "unknown",
      geneSymbol: protein.geneSymbol,
      uniprotAccession: protein.accession,
      species: "Homo sapiens",
      count: results.length,
      pathways: results,
      retrievedAt: new Date().toISOString(),
      interpretation: "Pathway membership is a curated database association, not proof that the target is therapeutically actionable or clinically validated.",
    }, {
      headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to retrieve pathway intelligence.";
    const status = message.startsWith("Invalid gene") ? 400 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
