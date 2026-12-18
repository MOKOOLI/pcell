import { isCgtRelevantLiteratureWork } from "./cgt-relevance.mjs";

const INSTITUTION_HINTS = /\b(university|institute|institution|hospital|medical center|medical centre|research center|research centre|laboratory|laboratories|school|clinic|academy|college)\b/i;

function cleanQuery(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s.'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

export function buildEuropePmcResearcherQuery(value) {
  const cleaned = cleanQuery(value);
  if (cleaned.length < 2) throw new Error("A researcher or institution query is required.");
  const institutionSearch = INSTITUTION_HINTS.test(cleaned);
  const escaped = cleaned.replace(/"/g, "");
  let identity;
  if (institutionSearch) {
    identity = `AFF:"${escaped}"`;
  } else {
    const parts = cleaned.split(" ").filter(Boolean);
    const surname = parts[parts.length - 1];
    const initials = parts.slice(0, -1).map((part) => part[0]).join("").toUpperCase();
    const authorTerm = initials ? `AUTH:"${surname} ${initials}"` : `AUTH:"${surname}"`;
    identity = `(${authorTerm} OR AFF:"${escaped}")`;
  }
  const cgtTerms = [
    'TITLE_ABS:"cell therapy"',
    'TITLE_ABS:"gene therapy"',
    'TITLE_ABS:"CAR-T"',
    'TITLE_ABS:"TCR-T"',
    'TITLE_ABS:"mesenchymal stromal cell"',
    'TITLE_ABS:"stem cell transplantation"',
    'TITLE_ABS:"AAV vector"',
    'TITLE_ABS:"CRISPR"',
    'TITLE_ABS:"NK cell therapy"',
    'TITLE_ABS:"tumor-infiltrating lymphocyte"',
    'TITLE_ABS:"lentiviral vector"',
  ].join(" OR ");
  const query = `(${identity}) AND (${cgtTerms})`;
  return {
    query,
    cleaned,
    institutionSearch,
    profileUrl: `https://europepmc.org/search?query=${encodeURIComponent(query)}`,
  };
}

function normalized(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function asArray(value) {
  if (Array.isArray(value)) return value;
  return value == null ? [] : [value];
}

function authorEntries(work) {
  const raw = work?.authorList?.author ?? work?.authorList;
  const entries = asArray(raw).filter((item) => item && typeof item === "object");
  if (entries.length) return entries;
  const names = typeof work?.authorString === "string" ? work.authorString.split(/,\s*/) : [];
  return names.map((fullName) => ({ fullName }));
}

function authorName(author) {
  return String(author.fullName || [author.firstName, author.lastName].filter(Boolean).join(" ") || "").trim();
}

function authorAffiliation(author) {
  const direct = asArray(author.affiliation || author.affiliationText);
  const affiliations = [
    ...asArray(author.affiliationList?.affiliation ?? author.affiliationInfo),
    ...asArray(author.authorAffiliationDetailsList?.authorAffiliation),
  ];
  const values = [...direct, ...affiliations]
    .map((item) => typeof item === "string" ? item : item?.affiliation)
    .filter((value) => typeof value === "string" && value.trim());
  return [...new Set(values)].join("; ").slice(0, 240) || null;
}

function authorOrcid(author) {
  const ids = asArray(author.authorIdList?.authorId ?? author.authorId);
  for (const id of ids) {
    const type = String(id?.type || "").toLowerCase();
    const value = String(id?.value || "");
    const match = value.match(/(?:orcid\.org\/)?(\d{4}-\d{4}-\d{4}-[\dX]{4})/i);
    if (type.includes("orcid") && match) return `https://orcid.org/${match[1]}`;
  }
  return null;
}

function matchesIdentity(author, search) {
  const name = authorName(author);
  const affiliation = authorAffiliation(author) || "";
  const normalizedQuery = normalized(search.cleaned);
  if (normalizedQuery && normalized(affiliation).includes(normalizedQuery)) return true;
  if (search.institutionSearch) return false;
  const tokens = search.cleaned.split(" ").filter(Boolean);
  const surname = normalized(tokens[tokens.length - 1]);
  const firstInitial = tokens[0]?.[0]?.toLowerCase() || "";
  const candidate = normalized(name);
  if (!candidate || !surname || !candidate.includes(surname)) return false;
  if (tokens.length < 2) return true;
  const candidateTokens = candidate.split(" ");
  return candidateTokens.some((token) => token.startsWith(firstInitial));
}

export function aggregateEuropePmcResearchers(works, search) {
  const grouped = new Map();
  for (const work of asArray(works)) {
    if (!isCgtRelevantLiteratureWork({ title: work?.title || "", abstract: work?.abstractText || "" })) continue;
    const authors = authorEntries(work);
    for (const author of authors) {
      if (!matchesIdentity(author, search)) continue;
      const name = authorName(author);
      if (!name) continue;
      const institution = authorAffiliation(author);
      const key = `${normalized(name)}|${normalized(institution || "")}`;
      const current = grouped.get(key) || {
        id: `europepmc:${key}`,
        profileUrl: search.profileUrl,
        source: "Europe PMC",
        name: name.slice(0, 180),
        orcid: authorOrcid(author),
        institution: institution?.slice(0, 180) || null,
        works: 0,
        citations: 0,
        hIndex: null,
        cgtEvidenceCount: 0,
        cgtEvidenceTitle: "",
        cgtEvidenceYear: null,
        latestYear: 0,
      };
      current.works += 1;
      current.cgtEvidenceCount += 1;
      current.citations += Number.isFinite(Number(work.citedByCount)) ? Number(work.citedByCount) : 0;
      const year = Number(work.pubYear || String(work.firstPublicationDate || "").slice(0, 4)) || 0;
      if (year >= current.latestYear) {
        current.latestYear = year;
        current.cgtEvidenceTitle = String(work.title || "CGT-related indexed work").slice(0, 500);
        current.cgtEvidenceYear = year || null;
      }
      if (!current.orcid) current.orcid = authorOrcid(author);
      grouped.set(key, current);
    }
  }
  return [...grouped.values()]
    .sort((a, b) => b.cgtEvidenceCount - a.cgtEvidenceCount || b.latestYear - a.latestYear || a.name.localeCompare(b.name))
    .slice(0, 10)
    .map(({ latestYear, ...author }) => author);
}
