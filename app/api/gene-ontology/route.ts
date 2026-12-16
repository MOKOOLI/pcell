import { NextResponse } from "next/server";

export const revalidate = 21600;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim();
  if (query.length < 2 || query.length > 120) {
    return NextResponse.json({ error: "Provide q with 2–120 characters." }, { status: 400 });
  }

  const upstream = new URL("https://www.ebi.ac.uk/QuickGO/services/ontology/go/search");
  upstream.searchParams.set("query", query);
  upstream.searchParams.set("limit", "25");
  upstream.searchParams.set("page", "1");

  try {
    const response = await fetch(upstream, {
      headers: { Accept: "application/json", "User-Agent": "PCELL-Global-Intelligence/1.0" },
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 21600 },
    });
    if (!response.ok) {
      return NextResponse.json(
        { error: "QuickGO Gene Ontology service is temporarily unavailable.", providerStatus: response.status },
        { status: 502 },
      );
    }
    const payload = await response.json();
    return NextResponse.json({
      source: "EMBL-EBI QuickGO / Gene Ontology",
      sourceUrl: "https://www.ebi.ac.uk/QuickGO/",
      retrievedAt: new Date().toISOString(),
      total: payload.numberOfHits ?? null,
      terms: (payload.results || []).map((term: any) => ({
        id: term.id,
        name: term.name,
        aspect: term.aspect,
        definition: term.definition?.text || null,
        isObsolete: Boolean(term.isObsolete),
        synonyms: term.synonyms || [],
      })),
      evidenceNote: "Ontology terms and annotations describe curated biological knowledge; they do not establish clinical efficacy or therapeutic actionability.",
    }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ error: "Unable to reach the QuickGO Gene Ontology service." }, { status: 502 });
  }
}
