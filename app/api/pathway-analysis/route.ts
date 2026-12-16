import { NextResponse } from "next/server";

export const revalidate = 0;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const identifiers = (body as { identifiers?: unknown })?.identifiers;
  if (!Array.isArray(identifiers) || identifiers.length < 1 || identifiers.length > 500 ||
      identifiers.some((value) => typeof value !== "string" || value.trim().length < 1 || value.trim().length > 80)) {
    return NextResponse.json({ error: "identifiers must be an array of 1–500 gene/protein identifiers." }, { status: 400 });
  }

  const input = identifiers.map((value: string) => value.trim()).join("\n");
  try {
    const response = await fetch("https://reactome.org/AnalysisService/identifiers/", {
      method: "POST",
      headers: {
        "Content-Type": "text/plain",
        Accept: "application/json",
        "User-Agent": "PCELL-Global-Intelligence/1.0",
      },
      body: input,
      signal: AbortSignal.timeout(25000),
      cache: "no-store",
    });
    if (!response.ok) {
      return NextResponse.json(
        { error: "Reactome Analysis Service is temporarily unavailable.", providerStatus: response.status },
        { status: 502 },
      );
    }
    const analysis = await response.json();
    return NextResponse.json({
      source: "Reactome Analysis Service",
      sourceUrl: analysis.summary?.token
        ? `https://reactome.org/PathwayBrowser/#/ANALYSIS=${analysis.summary.token}`
        : "https://reactome.org/",
      retrievedAt: new Date().toISOString(),
      analysis,
      evidenceNote: "Pathway enrichment is a computational association against Reactome's curated knowledgebase, not proof of causality or clinical benefit.",
    });
  } catch {
    return NextResponse.json({ error: "Unable to reach the Reactome Analysis Service." }, { status: 502 });
  }
}
