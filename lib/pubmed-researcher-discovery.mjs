import { isCgtRelevantLiteratureWork } from "./cgt-relevance.mjs";

const CGT_QUERY = [
  '"cell therapy"[Title/Abstract]',
  '"gene therapy"[Title/Abstract]',
  '"CAR-T"[Title/Abstract]',
  '"CAR T"[Title/Abstract]',
  '"mesenchymal stromal cell"[Title/Abstract]',
  '"stem cell therapy"[Title/Abstract]',
  'AAV[Title/Abstract]',
  '"genome editing"[Title/Abstract]',
  '"gene editing"[Title/Abstract]',
].join(" OR ");

function cleanQuery(value) {
  return String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/[()[\]{}"]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
}

async function getJson(url, fetchImpl) {
  const response = await fetchImpl(url, {
    headers: { "User-Agent": "PCELL-Global-Cell-Gene-Therapy-Intelligence/1.0 (PubMed researcher discovery)" },
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("PubMed researcher discovery returned HTTP " + response.status);
  return response.json();
}

/**
 * Free, keyless fallback for researcher discovery. It only returns authors
 * attached to recent PubMed records whose titles independently pass the
 * PCELL CGT relevance check. It does not infer identity, affiliation or ORCID.
 */
export async function discoverPubMedResearchers(query, fetchImpl = fetch) {
  const clean = cleanQuery(query);
  if (clean.length < 2) return [];
  const authorOrAffiliation = '"' + clean + '"[Author] OR "' + clean + '"[Affiliation]';
  const term = "(" + authorOrAffiliation + ") AND (" + CGT_QUERY + ")";
  const searchUrl = new URL("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi");
  searchUrl.searchParams.set("db", "pubmed");
  searchUrl.searchParams.set("term", term);
  searchUrl.searchParams.set("retmode", "json");
  searchUrl.searchParams.set("retmax", "30");
  searchUrl.searchParams.set("sort", "date");
  const search = await getJson(searchUrl, fetchImpl);
  const ids = search?.esearchresult?.idlist;
  if (!Array.isArray(ids) || !ids.length) return [];

  const summaryUrl = new URL("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi");
  summaryUrl.searchParams.set("db", "pubmed");
  summaryUrl.searchParams.set("id", ids.slice(0, 30).join(","));
  summaryUrl.searchParams.set("retmode", "json");
  const summary = await getJson(summaryUrl, fetchImpl);
  const records = summary?.result || {};
  const authors = new Map();

  for (const id of ids.slice(0, 30)) {
    const record = records[id];
    if (!record || typeof record.title !== "string") continue;
    const title = record.title.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    if (!isCgtRelevantLiteratureWork({ title, abstract: "" })) continue;
    const articleUrl = "https://pubmed.ncbi.nlm.nih.gov/" + encodeURIComponent(id) + "/";
    const yearMatch = String(record.pubdate || "").match(/\b(19|20)\d{2}\b/);
    const year = yearMatch ? Number(yearMatch[0]) : null;
    for (const author of Array.isArray(record.authors) ? record.authors : []) {
      const name = typeof author?.name === "string" ? author.name.trim().slice(0, 180) : "";
      if (!name) continue;
      const key = name.toLocaleLowerCase();
      const current = authors.get(key) || {
        id: articleUrl,
        name,
        orcid: null,
        institution: null,
        works: null,
        citations: null,
        hIndex: null,
        cgtEvidenceCount: 0,
        cgtEvidenceTitle: title,
        cgtEvidenceYear: year,
        source: "PubMed",
      };
      current.cgtEvidenceCount += 1;
      if (!current.cgtEvidenceYear && year) current.cgtEvidenceYear = year;
      authors.set(key, current);
    }
  }

  return [...authors.values()]
    .sort((a, b) => b.cgtEvidenceCount - a.cgtEvidenceCount || a.name.localeCompare(b.name))
    .slice(0, 10);
}
