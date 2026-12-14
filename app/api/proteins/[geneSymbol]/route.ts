import { NextResponse } from "next/server";
import { getUniProtProtein } from "@/lib/uniprot";

export const revalidate = 21600;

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
    return NextResponse.json({
      source: "UniProtKB (Swiss-Prot)",
      sourceUrl: `https://www.uniprot.org/uniprotkb/${protein.accession}/entry`,
      license: "CC BY 4.0",
      retrievedAt: new Date().toISOString(),
      protein,
    }, {
      headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to retrieve protein intelligence.";
    const status = message.startsWith("Invalid gene") ? 400 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
