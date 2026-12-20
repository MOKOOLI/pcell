type EuropePmcWork = {
  id?: string;
  title?: string;
  authorString?: string;
  journalTitle?: string;
  journalInfo?: { journal?: { title?: string } };
  firstPublicationDate?: string;
  pubYear?: string;
  doi?: string;
  pmid?: string;
  pmcid?: string;
  abstractText?: string;
  citedByCount?: number;
  isOpenAccess?: string;
  pubTypeList?: { pubType?: string[] | string };
};
type EuropePmcResponse = { hitCount?: number; resultList?: { result?: EuropePmcWork[] } };
type OpenAlexWork = {
  id?: string;
  doi?: string | null;
  title?: string;
  publication_year?: number | null;
  cited_by_count?: number;
  type?: string;
  authorships?: { author?: { display_name?: string } }[];
  primary_location?: { source?: { display_name?: string } | null; landing_page_url?: string | null } | null;
  open_access?: { is_oa?: boolean; oa_url?: string | null };
  abstract_inverted_index?: Record<string, number[]> | null;
};
type OpenAlexResponse = { meta?: { count?: number }; results?: OpenAlexWork[] };
type CrossrefWork = {
  DOI?: string;
  title?: string[];
  author?: { given?: string; family?: string }[];
  published?: { "date-parts"?: number[][] };
  "container-title"?: string[];
  URL?: string;
  type?: string;
  abstract?: string;
  "is-referenced-by-count"?: number;
};
type CrossrefResponse = { message?: { "total-results"?: number; items?: CrossrefWork[] } };

export type LiteratureWork = {
  id: string;
  title: string;
  doi: string | null;
  url: string;
  source: string;
  journal: string | null;
  authors: string[];
  publicationDate: string | null;
  publicationYear: number | null;
  abstract: string | null;
  citations: number | null;
  openAccess: boolean | null;
  evidenceType: string;
};

const HEADERS = {
  Accept: "application/json",
  "User-Agent": "PCELL-Global-Cell-Therapy-Intelligence/1.0 (literature discovery)",
};

function clean(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return text || null;
}
function normalizeDoi(value: unknown): string | null {
  const raw = clean(value);
  if (!raw) return null;
  const doi = raw
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "")
    .replace(/^doi:\s*/i, "")
    .trim()
    .replace(/[.,;)}\]]+$/, "");
  return /^10\.\d{4,9}\/\S+$/i.test(doi) ? doi.toLowerCase() : null;
}

function normalizePublicationYear(value: unknown): number | null {
  const year = typeof value === "number" ? value
    : typeof value === "string" && /^\d{4}$/.test(value.trim()) ? Number(value.trim())
    : null;
  const currentYear = new Date().getUTCFullYear();
  return year !== null && Number.isInteger(year) && year >= 1900 && year <= currentYear ? year : null;
}

function yearFromDate(value: string | null): number | null {
  const normalized = normalizePublicationDate(value);
  return normalized ? normalizePublicationYear(Number(normalized.slice(0, 4))) : null;
}

function validLiteratureTitle(value: unknown): string | null {
  const title = clean(value);
  if (!title || /^(untitled|no title|unknown title|n\/?a|none|null|undefined)$/i.test(title)) return null;
  return title;
}

function normalizePublicationDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  const match = raw.match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/);
  if (!match) return null;
  const year = normalizePublicationYear(Number(match[1]));
  if (!year) return null;
  const month = match[2] ? Number(match[2]) : null;
  const day = match[3] ? Number(match[3]) : null;
  if (month !== null && (month < 1 || month > 12)) return null;
  if (day !== null) {
    if (month === null || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate()) return null;
  }
  return [String(year).padStart(4, "0"), month === null ? null : String(month).padStart(2, "0"), day === null ? null : String(day).padStart(2, "0")].filter(Boolean).join("-");
}

function normalizeAuthors(values: unknown, limit = 8): string[] {
  if (!Array.isArray(values)) return [];
  const authors = values.flatMap((value) => {
    const author = clean(value);
    if (!author || /^(unknown|anonymous|n\/?a|none|null|undefined)$/i.test(author)) return [];
    return [author];
  });
  return [...new Set(authors)].slice(0, limit);
}

function normalizeAbstract(value: unknown): string | null {
  const abstract = clean(value);
  if (!abstract || /^(no abstract available|abstract unavailable|not available|n\/?a)$/i.test(abstract)) return null;
  return abstract;
}

function safeHttpUrl(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : fallback;
  } catch {
    return fallback;
  }
}

function classifyEvidenceType(value: unknown): string {
  const type = (clean(value) ?? "").toLowerCase().replace(/[_-]+/g, " ");
  if (/preprint|posted content/.test(type)) return "preprint";
  if (/systematic review|meta analysis/.test(type)) return "systematic review";
  if (/review/.test(type)) return "review";
  if (/clinical trial|randomized controlled trial|clinical study/.test(type)) return "clinical trial";
  if (/journal article|research article|article/.test(type)) return "research article";
  if (/proceedings|conference/.test(type)) return "conference proceeding";
  return "indexed work (type unclassified)";
}

function reconstructAbstract(index?: Record<string, number[]> | null): string | null {
  if (!index) return null;
  const words: string[] = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const position of positions) words[position] = word;
  }
  return clean(words.filter(Boolean).join(" "));
}

function normalizedText(value: string): string {
  return value.toLowerCase().replace(/[–—]/g, "-").replace(/[^a-z0-9]+/g, " ").trim();
}

function mergeLiteratureRecords(previous: LiteratureWork, work: LiteratureWork): LiteratureWork {
  return {
    ...previous,
    source: [...new Set([...previous.source.split(" + "), ...work.source.split(" + ")])].join(" + "),
    abstract: previous.abstract || work.abstract,
    journal: previous.journal || work.journal,
    citations: Math.max(previous.citations ?? 0, work.citations ?? 0) || null,
    openAccess: previous.openAccess ?? work.openAccess,
    authors: previous.authors.length ? previous.authors : work.authors,
    publicationDate: previous.publicationDate || work.publicationDate,
    publicationYear: previous.publicationYear || work.publicationYear,
    url: previous.url || work.url,
  };
}

function matchesLiteratureQuery(work: LiteratureWork, query: string): boolean {
  const haystack = work.title + " " + (work.abstract ?? "");
  const normalizedHaystack = normalizedText(haystack);
  const hyphenatedTerms = query.match(/[A-Za-z0-9]+-[A-Za-z0-9]+/g) ?? [];
  for (const term of hyphenatedTerms) {
    if (term.toLowerCase() === "car-t") {
      if (!/\bcar[\s-]?t\b/i.test(haystack) && !/chimeric antigen receptor/i.test(haystack)) return false;
    } else if (!normalizedHaystack.includes(normalizedText(term))) {
      return false;
    }
  }
  const remaining = query.replace(/[A-Za-z0-9]+-[A-Za-z0-9]+/g, " ");
  const tokens = normalizedText(remaining).split(" ").filter((token) => token.length > 1);
  return tokens.every((token) => normalizedHaystack.includes(token));
}
function dateParts(value?: number[][]): string | null {
  const parts = value?.[0];
  if (!parts?.[0]) return null;
  const [year, month, day] = parts;
  const candidate = [year, month, day].filter((part) => part !== undefined).map((part, index) => String(part).padStart(index ? 2 : 4, "0")).join("-");
  return normalizePublicationDate(candidate);
}

async function fetchEuropePmc(query: string, limit: number): Promise<{ works: LiteratureWork[]; total: number }> {
  const url = new URL("https://www.ebi.ac.uk/europepmc/webservices/rest/search");
  const today = new Date().toISOString().slice(0, 10);
  url.searchParams.set("query", `(${query}) AND FIRST_PDATE:[1900-01-01 TO ${today}]`);
  url.searchParams.set("format", "json");
  url.searchParams.set("resultType", "core");
  url.searchParams.set("pageSize", String(limit));
  url.searchParams.set("sort", "P_PDATE_D desc");
  const response = await fetch(url, {
    headers: HEADERS,
    signal: AbortSignal.timeout(18000),
    next: { revalidate: 1800 },
  });
  if (!response.ok) throw new Error(`Europe PMC HTTP ${response.status}`);
  const payload = await response.json() as EuropePmcResponse;
  const works = (payload.resultList?.result ?? []).flatMap((item): LiteratureWork[] => {
    const title = validLiteratureTitle(item.title);
    if (!title) return [];
    const doi = normalizeDoi(item.doi);
    const url = doi ? `https://doi.org/${doi}`
      : item.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${item.pmid}/`
      : item.pmcid ? `https://europepmc.org/articles/${item.pmcid}`
      : safeHttpUrl(item.id ? `https://europepmc.org/article/MED/${encodeURIComponent(item.id)}` : null, "https://europepmc.org");
    const pubType = item.pubTypeList?.pubType;
    const types = Array.isArray(pubType) ? pubType : pubType ? [pubType] : [];
    return [{
      id: `epmc:${item.pmid || item.pmcid || item.id || doi || title}`,
      title, doi, url, source: "Europe PMC",
      journal: clean(item.journalTitle || item.journalInfo?.journal?.title),
      authors: normalizeAuthors((item.authorString || "").split(",")),
      publicationDate: normalizePublicationDate(item.firstPublicationDate || item.pubYear),
      publicationYear: yearFromDate(item.firstPublicationDate || item.pubYear || null),
      abstract: normalizeAbstract(item.abstractText),
      citations: typeof item.citedByCount === "number" ? item.citedByCount : null,
      openAccess: item.isOpenAccess === "Y",
      evidenceType: classifyEvidenceType(types.join(" ")),
    }];
  });
  return { works, total: payload.hitCount ?? works.length };
}

async function fetchOpenAlex(query: string, limit: number): Promise<{ works: LiteratureWork[]; total: number }> {
  const url = new URL("https://api.openalex.org/works");
  const today = new Date().toISOString().slice(0, 10);
  url.searchParams.set("search", query);
  url.searchParams.set("per-page", String(limit));
  url.searchParams.set("filter", `to_publication_date:${today}`);
  url.searchParams.set("sort", "publication_date:desc");
  url.searchParams.set("select", "id,doi,title,publication_year,cited_by_count,type,authorships,primary_location,open_access,abstract_inverted_index");
  const response = await fetch(url, {
    headers: HEADERS,
    signal: AbortSignal.timeout(18000),
    next: { revalidate: 1800 },
  });
  if (!response.ok) throw new Error(`OpenAlex HTTP ${response.status}`);
  const payload = await response.json() as OpenAlexResponse;
  const works = (payload.results ?? []).flatMap((item): LiteratureWork[] => {
    const title = validLiteratureTitle(item.title);
    if (!title) return [];
    const doi = normalizeDoi(item.doi);
    const openAlexId = typeof item.id === "string" ? item.id.split("/").pop() : null;
    const url = doi ? `https://doi.org/${doi}` : safeHttpUrl(item.id, openAlexId ? `https://openalex.org/${openAlexId}` : "https://openalex.org");
    return [{
      id: `openalex:${item.id?.split("/").pop() || doi || title}`,
      title, doi, url, source: "OpenAlex",
      journal: clean(item.primary_location?.source?.display_name),
      authors: normalizeAuthors((item.authorships ?? []).map((author) => author.author?.display_name)),
      publicationDate: normalizePublicationDate(item.publication_year ? String(item.publication_year) : null),
      publicationYear: normalizePublicationYear(item.publication_year),
      abstract: normalizeAbstract(reconstructAbstract(item.abstract_inverted_index)),
      citations: typeof item.cited_by_count === "number" ? item.cited_by_count : null,
      openAccess: item.open_access?.is_oa ?? null,
      evidenceType: classifyEvidenceType(item.type),
    }];
  });
  return { works, total: payload.meta?.count ?? works.length };
}

async function fetchCrossref(query: string, limit: number): Promise<{ works: LiteratureWork[]; total: number }> {
  const url = new URL("https://api.crossref.org/works");
  const today = new Date().toISOString().slice(0, 10);
  url.searchParams.set("query.title", query);
  url.searchParams.set("rows", String(limit));
  url.searchParams.set("filter", `until-pub-date:${today}`);
  url.searchParams.set("select", "DOI,title,author,published,container-title,URL,type,is-referenced-by-count,abstract");
  const response = await fetch(url, {
    headers: HEADERS,
    signal: AbortSignal.timeout(18000),
    next: { revalidate: 3600 },
  });
  if (!response.ok) throw new Error(`Crossref HTTP ${response.status}`);
  const payload = await response.json() as CrossrefResponse;
  const works = (payload.message?.items ?? []).flatMap((item): LiteratureWork[] => {
    const title = validLiteratureTitle(item.title?.[0]);
    const doi = normalizeDoi(item.DOI);
    if (!title || !doi) return [];
    const publicationDate = dateParts(item.published?.["date-parts"]);
    return [{
      id: `crossref:${doi}`,
      title, doi, url: `https://doi.org/${doi}`,
      source: "Crossref",
      journal: clean(item["container-title"]?.[0]),
      authors: normalizeAuthors((item.author ?? []).map((author) => [author.given, author.family].filter(Boolean).join(" "))),
      publicationDate, publicationYear: yearFromDate(publicationDate),
      abstract: normalizeAbstract(item.abstract),
      citations: typeof item["is-referenced-by-count"] === "number" ? item["is-referenced-by-count"] : null,
      openAccess: null,
      evidenceType: classifyEvidenceType(item.type),
    }];
  });
  return { works, total: payload.message?.["total-results"] ?? works.length };
}

export async function searchLiterature(query: string, requestedLimit = 15) {
  const rawQuery = query.trim().slice(0, 160) || "cell therapy";
  const q = rawQuery.replace(/\b[A-Za-z0-9]+-[A-Za-z0-9]+\b/g, (term) => `"${term}"`);
  const limit = Math.min(25, Math.max(1, requestedLimit));
  const [epmcResult, openAlexResult, crossrefResult] = await Promise.allSettled([
    fetchEuropePmc(q, limit),
    fetchOpenAlex(q, limit),
    fetchCrossref(q, limit),
  ]);
  const sources = {
    europePmc: epmcResult.status === "fulfilled"
      ? { status: "available", total: epmcResult.value.total }
      : { status: "error", message: epmcResult.reason instanceof Error ? epmcResult.reason.message : "Request failed" },
    openAlex: openAlexResult.status === "fulfilled"
      ? { status: "available", total: openAlexResult.value.total }
      : { status: "error", message: openAlexResult.reason instanceof Error ? openAlexResult.reason.message : "Request failed" },
    crossref: crossrefResult.status === "fulfilled"
      ? { status: "available", total: crossrefResult.value.total }
      : { status: "error", message: crossrefResult.reason instanceof Error ? crossrefResult.reason.message : "Request failed" },
  };
  const all = [
    ...(epmcResult.status === "fulfilled" ? epmcResult.value.works : []),
    ...(openAlexResult.status === "fulfilled" ? openAlexResult.value.works : []),
    ...(crossrefResult.status === "fulfilled" ? crossrefResult.value.works : []),
  ];
  const relevantWorks = all.filter((work) => matchesLiteratureQuery(work, q));
  const byDoi = new Map<string, LiteratureWork>();
  const withoutDoi: LiteratureWork[] = [];
  for (const work of relevantWorks) {
    const key = work.doi;
    if (!key) { withoutDoi.push(work); continue; }
    const previous = byDoi.get(key);
    if (!previous) { byDoi.set(key, work); continue; }
    byDoi.set(key, mergeLiteratureRecords(previous, work));
  }

  // DOI-less records are merged only on exact normalized title + year + journal.
  // Records without a publication year remain separate to avoid speculative matches.
  const byMetadata = new Map<string, LiteratureWork>();
  const withoutReliableMetadata: LiteratureWork[] = [];
  for (const work of withoutDoi) {
    const titleKey = normalizedText(work.title);
    const journalKey = normalizedText(work.journal ?? "");
    if (!titleKey || !work.publicationYear) {
      withoutReliableMetadata.push(work);
      continue;
    }
    const key = [titleKey, work.publicationYear, journalKey].join("|");
    const previous = byMetadata.get(key);
    if (!previous) { byMetadata.set(key, work); continue; }
    byMetadata.set(key, mergeLiteratureRecords(previous, work));
  }
  const works = [...byDoi.values(), ...byMetadata.values(), ...withoutReliableMetadata]
    .sort((a, b) => (b.publicationYear ?? 0) - (a.publicationYear ?? 0))
    .slice(0, limit * 2);
  return {
    query: q,
    count: works.length,
    works,
    sources,
    available: epmcResult.status === "fulfilled" || openAlexResult.status === "fulfilled" || crossrefResult.status === "fulfilled",
    retrievedAt: new Date().toISOString(),
  };
}
