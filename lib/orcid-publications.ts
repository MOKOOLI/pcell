import { isCgtRelevantLiteratureWork } from "@/lib/cgt-relevance.mjs";

export type OrcidPublication = {
  id: string;
  title: string;
  year: number | null;
  doi: string | null;
  url: string;
  citedByCount: number | null;
  journal: string | null;
  abstract?: string | null;
};

type OpenAlexAuthor = {
  id?: string;
  orcid?: string | null;
};

type OpenAlexWork = {
  id?: string;
  title?: string | null;
  publication_year?: number | null;
  doi?: string | null;
  cited_by_count?: number;
  primary_location?: {
    landing_page_url?: string | null;
    source?: { display_name?: string | null } | null;
  } | null;
  best_oa_location?: { landing_page_url?: string | null } | null;
  abstract_inverted_index?: Record<string, number[]> | null;
};

type OpenAlexWorksResponse = { results?: OpenAlexWork[] };

function reconstructAbstract(index?: Record<string, number[]> | null): string | null {
  if (!index) return null;
  const words: string[] = [];
  for (const [word, positions] of Object.entries(index)) for (const position of positions) words[position] = word;
  return words.filter(Boolean).join(" ") || null;
}

function normalizeOrcid(value: string): string {
  return value.trim().replace(/^https?:\/\/orcid\.org\//i, "").toUpperCase();
}

function safeHttpsUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Fetches works only after resolving the researcher's exact ORCID in OpenAlex.
 * No name-based author matching is performed.
 */
export async function getOrcidPublications(orcidValue: string): Promise<{
  status: "available" | "unavailable" | "not_found";
  works: OrcidPublication[];
}> {
  const orcid = normalizeOrcid(orcidValue);
  if (!/^\d{4}-\d{4}-\d{4}-[\dX]{4}$/.test(orcid)) {
    return { status: "not_found", works: [] };
  }

  const headers = {
    Accept: "application/json",
    "User-Agent": "PCELL-Global-Cell-Therapy-Intelligence/1.0 (ORCID publication discovery)",
  };

  try {
    const authorUrl = new URL(`https://api.openalex.org/authors/orcid:${orcid}`);
    const authorResponse = await fetch(authorUrl, {
      headers,
      signal: AbortSignal.timeout(10000),
      next: { revalidate: 21600 },
    });
    if (authorResponse.status === 404) return { status: "not_found", works: [] };
    if (!authorResponse.ok) throw new Error(`OpenAlex author HTTP ${authorResponse.status}`);

    const author = await authorResponse.json() as OpenAlexAuthor;
    if (!author.id || normalizeOrcid(author.orcid || "") !== orcid) {
      return { status: "not_found", works: [] };
    }

    const worksUrl = new URL("https://api.openalex.org/works");
    worksUrl.searchParams.set("filter", `authorships.author.id:${author.id}`);
    worksUrl.searchParams.set("per-page", "30");
    worksUrl.searchParams.set("sort", "publication_date:desc");
    worksUrl.searchParams.set(
      "select",
      "id,doi,title,publication_year,cited_by_count,primary_location,best_oa_location,abstract_inverted_index",
    );
    const worksResponse = await fetch(worksUrl, {
      headers,
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 21600 },
    });
    if (!worksResponse.ok) throw new Error(`OpenAlex works HTTP ${worksResponse.status}`);

    const payload = await worksResponse.json() as OpenAlexWorksResponse;
    const works = (payload.results ?? []).flatMap((work): OrcidPublication[] => {
      const title = typeof work.title === "string" ? work.title.trim() : "";
      if (!title) return [];
      const doi = typeof work.doi === "string"
        ? work.doi.replace(/^https?:\/\/doi\.org\//i, "")
        : null;
      const url = safeHttpsUrl(work.best_oa_location?.landing_page_url)
        || safeHttpsUrl(work.primary_location?.landing_page_url)
        || (doi ? `https://doi.org/${doi}` : safeHttpsUrl(work.id));
      if (!url) return [];
      const abstract = reconstructAbstract(work.abstract_inverted_index);
      if (!isCgtRelevantLiteratureWork({ title, abstract })) return [];
      return [{
        id: work.id || doi || title,
        title,
        year: typeof work.publication_year === "number" ? work.publication_year : null,
        doi,
        url,
        citedByCount: typeof work.cited_by_count === "number" ? work.cited_by_count : null,
        journal: typeof work.primary_location?.source?.display_name === "string"
          ? work.primary_location.source.display_name
          : null,
        abstract,
      }];
    });
    return { status: "available", works: works.slice(0, 8) };
  } catch (error) {
    console.error("[PCELL] ORCID publication lookup unavailable", error instanceof Error ? error.name : "UnknownError");
    return { status: "unavailable", works: [] };
  }
}
