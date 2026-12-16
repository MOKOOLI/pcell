import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type OpenAlexAuthor = {
  id?: string;
  display_name?: string;
  orcid?: string | null;
  works_count?: number;
  cited_by_count?: number;
  summary_stats?: { h_index?: number };
  last_known_institutions?: Array<{ display_name?: string }>;
};

export async function GET(req: NextRequest) {
  const query = (req.nextUrl.searchParams.get("q") || "").trim().slice(0, 100);
  if (query.length < 2) return NextResponse.json({ error: "Enter at least two characters." }, { status: 400 });
  try {
    const url = new URL("https://api.openalex.org/authors");
    url.searchParams.set("search", query);
    url.searchParams.set("per-page", "15");
    url.searchParams.set("select", "id,display_name,orcid,works_count,cited_by_count,summary_stats,last_known_institutions");
    const response = await fetch(url, {
      headers: { "User-Agent": "PCELL-Global-Cell-Therapy-Intelligence/1.0" },
      signal: AbortSignal.timeout(10000),
      next: { revalidate: 1800 },
    });
    if (!response.ok) return NextResponse.json({ error: "Researcher discovery is temporarily unavailable." }, { status: 502 });
    const payload = await response.json() as { results?: OpenAlexAuthor[] };
    const authors = (payload.results || []).flatMap((author) => {
      const id = typeof author.id === "string" && /^https:\/\/openalex\.org\/A\d+$/.test(author.id) ? author.id : null;
      const name = typeof author.display_name === "string" ? author.display_name.slice(0, 180) : "";
      if (!id || !name) return [];
      const orcid = typeof author.orcid === "string" && /^https:\/\/orcid\.org\/\d{4}-\d{4}-\d{4}-[\dX]{4}$/i.test(author.orcid) ? author.orcid : null;
      return [{
        id,
        name,
        orcid,
        institution: author.last_known_institutions?.[0]?.display_name?.slice(0, 180) || null,
        works: Number.isFinite(author.works_count) ? author.works_count : 0,
        citations: Number.isFinite(author.cited_by_count) ? author.cited_by_count : 0,
        hIndex: Number.isFinite(author.summary_stats?.h_index) ? author.summary_stats?.h_index : null,
      }];
    });
    return NextResponse.json({ authors }, {
      headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" },
    });
  } catch {
    return NextResponse.json({ error: "Researcher discovery is temporarily unavailable." }, { status: 503 });
  }
}
