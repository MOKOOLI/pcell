import { NextResponse } from "next/server";
import { getProteinStructures } from "@/lib/rcsb-structures";

export const revalidate = 21600;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ geneSymbol: string }> },
) {
  const { geneSymbol } = await params;
  try {
    const result = await getProteinStructures(geneSymbol);
    if (!result) {
      return NextResponse.json({ error: "No reviewed human UniProtKB entry found for this gene." }, { status: 404 });
    }
    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to retrieve protein structure records.";
    const status = message.startsWith("Invalid gene") ? 400 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
