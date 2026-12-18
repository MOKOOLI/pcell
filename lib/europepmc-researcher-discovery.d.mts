export type EuropePmcResearcherSearch = {
  query: string;
  cleaned: string;
  institutionSearch: boolean;
  profileUrl: string;
};
export type EuropePmcResearcher = {
  id: string;
  profileUrl: string;
  source: "Europe PMC";
  name: string;
  orcid: string | null;
  institution: string | null;
  works: number;
  citations: number;
  hIndex: null;
  cgtEvidenceCount: number;
  cgtEvidenceTitle: string;
  cgtEvidenceYear: number | null;
};
export function buildEuropePmcResearcherQuery(value: string): EuropePmcResearcherSearch;
export function aggregateEuropePmcResearchers(works: Array<Record<string, unknown>>, search: EuropePmcResearcherSearch): EuropePmcResearcher[];
