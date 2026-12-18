import { NextRequest, NextResponse } from "next/server";
import { isCgtRelevantLiteratureWork } from "@/lib/cgt-relevance.mjs";
import { discoverPubMedResearchers } from "@/lib/pubmed-researcher-discovery.mjs";
import { aggregateEuropePmcResearchers, buildEuropePmcResearcherQuery } from "@/lib/europepmc-researcher-discovery.mjs";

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

async function discoverFreeResearchers(query: string) {
  try {
    const search = buildEuropePmcResearcherQuery(query);
    const url = new URL("https://www.ebi.ac.uk/europepmc/webservices/rest/search");
    url.searchParams.set("query", search.query);
    url.searchParams.set("format", "json");
    url.searchParams.set("resultType", "core");
    url.searchParams.set("pageSize", "100");
    url.searchParams.set("sort", "P_PDATE_D desc");
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "PCELL-Global-Cell-Gene-Therapy-Intelligence/1.0 (researcher discovery)",
      },
      signal: AbortSignal.timeout(15000),
      next: { revalidate: 1800 },
    });
    if (!response.ok) throw new Error("Europe PMC researcher search unavailable");
    const payload = await response.json() as {
      resultList?: { result?: Array<Record<string, unknown>> };
    };
    const works = (payload.resultList?.result || []).filter((work) =>
      isCgtRelevantLiteratureWork({
        title: typeof work.title === "string" ? work.title : "",
        abstract: typeof work.abstractText === "string" ? work.abstractText : "",
      })
    );
    const authors = aggregateEuropePmcResearchers(works, search);
    if (authors.length) {
      return { authors, source: "Europe PMC", discoveryMode: "publication-evidence" };
    }
  } catch {
    // Europe PMC is the first free source; continue to the existing PubMed fallback.
  }
  const authors = await discoverPubMedResearchers(query);
  return { authors, source: "PubMed", discoveryMode: "free-fallback" };
}

async function freeFallbackResponse(query: string) {
  try {
    const result = await discoverFreeResearchers(query);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" },
    });
  } catch {
    return NextResponse.json(
      { error: "Researcher discovery is temporarily unavailable from Europe PMC and PubMed." },
      { status: 503 }
    );
  }
}

export async function GET(req: NextRequest) {
  const query = (req.nextUrl.searchParams.get("q") || "").trim().slice(0, 100);
  if (query.length < 2) return NextResponse.json({ error: "Enter at least two characters." }, { status: 400 });
  const apiKey = process.env.OPENALEX_API_KEY?.trim();
  if (!apiKey) return freeFallbackResponse(query);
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
    if (!response.ok) return freeFallbackResponse(query);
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
    if (authors.length) {
      return NextResponse.json({ authors, source: "OpenAlex", discoveryMode: "bibliometric" }, {
        headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" },
      });
    }
    return freeFallbackResponse(query);
  } catch {
    return freeFallbackResponse(query);
  }
}
