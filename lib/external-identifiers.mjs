/**
 * Extract explicit external identifiers present in an indexed source record.
 * These links resolve identifiers; extraction alone does not validate the
 * identifier's biological relevance to the surrounding story.
 */
const DOI_PATTERN = /\b(10\.\d{4,9}\/[\-._;()/:A-Z0-9]+)\b/gi;
const PMID_PATTERN = /\bPMID\s*[:#]?\s*(\d{5,9})\b/gi;
const NCT_PATTERN = /\b(NCT\s*[-:]?\s*\d{8})\b/gi;

function unique(values) {
  return [...new Set(values)];
}

function cleanDoi(value) {
  return value.replace(/[.,;:]+$/, "").replace(/[)]+$/, "");
}

export function extractExplicitRecordIdentifiers(record = {}) {
  const fields = [record.title, record.summary, record.url, record.externalId]
    .filter((value) => typeof value === "string" && value.trim());
  const text = fields.join("\\n");
  const dois = unique([...text.matchAll(DOI_PATTERN)].map((match) => cleanDoi(match[1])));
  const pmids = unique([...text.matchAll(PMID_PATTERN)].map((match) => match[1]));
  for (const match of text.matchAll(/pubmed\\.ncbi\\.nlm\\.nih\\.gov\\/(\\d+)\\/?/gi)) {
    if (/^\\d{5,9}$/.test(match[1])) pmids.push(match[1]);
  }
  const ncts = unique([...text.matchAll(NCT_PATTERN)].map((match) => match[1].replace(/[\\s:-]/g, "").toUpperCase()));
  return {
    dois: unique(dois).slice(0, 5),
    pmids: unique(pmids).slice(0, 5),
    ncts: ncts.slice(0, 5),
  };
}
