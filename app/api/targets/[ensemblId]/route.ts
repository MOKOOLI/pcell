import { NextResponse } from "next/server";
import { getOpenTargetsTarget } from "@/lib/open-targets";

export const revalidate = 21600;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ ensemblId: string }> },
) {
  const { ensemblId } = await params;

  try {
    const target = await getOpenTargetsTarget(ensemblId);
    if (!target) {
      return NextResponse.json({ error: "Target not found." }, { status: 404 });
    }

    return NextResponse.json({
      source: "Open Targets Platform",
      sourceUrl: `https://platform.opentargets.org/target/${target.id}`,
      retrievedAt: new Date().toISOString(),
      target,
    }, {
      headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to retrieve target intelligence.";
    const status = message.startsWith("Invalid Ensembl") ? 400 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
