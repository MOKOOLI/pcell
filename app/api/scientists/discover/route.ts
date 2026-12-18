import { NextRequest, NextResponse } from "next/server";
import { isCgtRelevantLiteratureWork } from "@/lib/cgt-relevance.mjs";
import { discoverPubMedResearchers } from "@/lib/pubmed-researcher-discovery.mjs";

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
type OpenAlexWork = { title?: string; abstract_inverted_index?: Record<string, number[]> | null; publication_year?: number | null };
function reconstructAbstract(index?: Record<string, number[]> | null): string {
  if (!index) return "";
  const words: string[] = [];
  for (const [word, positions] of Object.entries(index)) for (const position of positions) words[position] = word;
  return words.filter(Boolean).join(" ");
}

export async function GET(req: NextRequest) {
  const query = (req.nextUrl.searchParams.get("q") || "").trim().slice(0, 100);
  if (query.length < 2) return NextResponse.json({ error: "Enter at least two characters." }, { status: 400 });
  const apiKey = process.env.OPENALEX_API_KEY?.trim();
  if (!apiKey) {
    try {
      const authors = await discoverPubMedResearchers(query);
      return NextResponse.json({ authors, source: "PubMed", discoveryMode: "free-fallback" }, {
        headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800" },
      });
    } catch {
      return NextResponse.json({ error: "Researcher discovery is temporarily unavailable from PubMed." }, { status: 503 });
    }
  }
  try {
    const url = new URL("https://api.openalex.org/authors");
    url.searchParams.set("api_key", apiKey);
    url.searchParams.set("search", query);
    url.searchParams.set("per-page", "10");
    url.searchParams.set("select", "id,display_name,orcid,works_count,cited_by_count,summary_stats,last_known_institutions");
    const response = await fetch(url, {
      headers: { "User-Agent": "PCELL-Global-Cell-Therapy-Intelligence/1.0" },
      signal: AbortSignal.timeout(10000),
      next: { revalidate: 1800 },
    });
    if (response.status === 401 || response.status === 403) {
      const authors = await discoverPubMedResearchers(query);
      return NextResponse.json({ authors, source: "PubMed", discoveryMode: "free-fallback" }, {
        headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800" },
      });
    }
    if (!response.ok) return NextResponse.json({ error: "Researcher discovery is temporarily unavailable." }, { status: 502 });
    const payload = await response.json() as { results?: OpenAlexAuthor[] };
    const candidates = (payload.results || []).filter((author) =>
      typeof author.id === "string" && /^https:\/\/openalex\.org\/A\d+$/.test(author.id)
      && typeof author.display_name === "string" && author.display_name.trim()
    ).slice(0, 10);
    const authors = (await Promise.all(candidates.map(async (author) => {
      try {
      const workUrl = new URL("https://api.openalex.org/works");
      workUrl.searchParams.set("api_key", apiKey);
      workUrl.searchParams.set("filter", "authorships.author.id:" + author.id);
      workUrl.searchParams.set("per-page", "12");
      workUrl.searchParams.set("sort", "publication_date:desc");
      workUrl.searchParams.set("select", "title,publication_year,abstract_inverted_index");
      const workResponse = await fetch(workUrl, {
        headers: { "User-Agent": "PCELL-Global-Cell-Gene-Therapy-Intelligence/1.0" },
        signal: AbortSignal.timeout(9000),
        next: { revalidate: 1800 },
      });
      if (!workResponse.ok) return null;
      const workPayload = await workResponse.json() as { results?: OpenAlexWork[] };
      const evidence = (workPayload.results || []).filter((work) =>
        isCgtRelevantLiteratureWork({ title: work.title || "", abstract: reconstructAbstract(work.abstract_inverted_index) })
      );
      if (!evidence.length) return null;
      const orcid = typeof author.orcid === "string" && /^https:\/\/orcid\.org\/\d{4}-\d{4}-\d{4}-[\dX]{4}$/i.test(author.orcid) ? author.orcid : null;
      return {
        id: author.id!,
        name: author.display_name!.slice(0, 180),
        orcid,
        institution: author.last_known_institutions?.[0]?.display_name?.slice(0, 180) || null,
        works: Number.isFinite(author.works_count) ? author.works_count : 0,
        citations: Number.isFinite(author.cited_by_count) ? author.cited_by_count : 0,
        hIndex: Number.isFinite(author.summary_stats?.h_index) ? author.summary_stats?.h_index : null,
        cgtEvidenceCount: evidence.length,
        cgtEvidenceTitle: evidence[0].title || "CGT-related indexed work",
        cgtEvidenceYear: evidence[0].publication_year || null,
        source: "OpenAlex",
      };
      } catch { return null; }
    }))).filter(Boolean);
    return NextResponse.json({ authors, source: "OpenAlex" }, {
      headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" },
    });
  } catch {
    try {
      const authors = await discoverPubMedResearchers(query);
      return NextResponse.json({ authors, source: "PubMed", discoveryMode: "free-fallback" }, {
        headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800" },
      });
    } catch {
      return NextResponse.json({ error: "Researcher discovery is temporarily unavailable from OpenAlex and PubMed." }, { status: 503 });
    }
  }
}
