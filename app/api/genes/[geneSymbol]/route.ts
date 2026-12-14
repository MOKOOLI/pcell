import { NextResponse } from "next/server";
import { getNCBIGene } from "@/lib/ncbi-gene";

export const revalidate = 21600;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ geneSymbol: string }> },
) {
  const { geneSymbol } = await params;
  try {
    const gene = await getNCBIGene(geneSymbol);
    if (!gene) {
      return NextResponse.json(
        { error: "No matching human gene record was found in NCBI Gene." },
        { status: 404 },
      );
    }
    return NextResponse.json(
      {
        source: "NCBI Gene via Entrez E-utilities",
        sourceUrl: `https://www.ncbi.nlm.nih.gov/gene/${gene.geneId}`,
        retrievedAt: new Date().toISOString(),
        gene,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400",
        },
      },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to retrieve NCBI Gene record.";
    const status = message.startsWith("Invalid gene") ? 400 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
