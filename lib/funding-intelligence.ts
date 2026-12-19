import { getGrantOpportunities } from "@/lib/grants";
import { isCgtRelevantText } from "@/lib/cgt-relevance.mjs";
import { neon } from "@neondatabase/serverless";
import { unstable_cache } from "next/cache";
import { classifyStoredGrantAvailability, fundingProviderFailure } from "@/lib/funding-provider-utils.mjs";

type NihProject = {
  appl_id?: number;
  project_num?: string;
  project_title?: string;
  abstract_text?: string;
  organization?: { org_name?: string; org_city?: string; org_state?: string; org_country?: string };
  award_amount?: number;
  fiscal_year?: number;
  project_start_date?: string;
  project_end_date?: string;
  principal_investigators?: { full_name?: string }[];
  project_detail_url?: string;
  agency_code?: string;
};

type NihResponse = { results?: NihProject[]; meta?: { total?: number } };
type GristValue = { value?: string; Currency?: string; Language?: string; Type?: string };
type GristGrant = {
  Id?: string;
  Title?: string;
  Abstract?: GristValue | GristValue[];
  Funder?: { Name?: string };
  Amount?: { value?: number; Currency?: string };
  StartDate?: string;
  EndDate?: string;
  Type?: string;
  Stream?: string;
};
type GristRecord = {
  Grant?: GristGrant;
  Institution?: { Name?: string; RORID?: string };
  Person?: { GivenName?: string; FamilyName?: string };
};
type GristResponse = {
  HitCount?: string;
  RecordList?: { Record?: GristRecord[] | GristRecord };
};

export type FundingItem = {
  id: string;
  title: string;
  summary: string | null;
  source: string;
  sourceUrl: string;
  recordType: "open_opportunity" | "awarded_grant";
  funder: string | null;
  institution: string | null;
  investigator: string | null;
  amount: number | null;
  currency: string | null;
  startDate: string | null;
  endDate: string | null;
  fiscalYear: number | null;
  status: string | null;
};

const HEADERS = {
  Accept: "application/json",
  "User-Agent": "PCELL-Global-Cell-Therapy-Intelligence/1.0 (public research discovery)",
};

function clean(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return normalized || null;
}

function normalizedText(value: string): string {
  return value.toLowerCase().replace(/[–—]/g, "-").replace(/[^a-z0-9]+/g, " ").trim();
}

function matchesFundingQuery(title: string, summary: string | null, query: string): boolean {
  const haystack = title + " " + (summary ?? "");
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

function gristAbstract(value: GristGrant["Abstract"]): string | null {
  if (Array.isArray(value)) {
    return clean(value.find((item) => item.Language === "en" || !item.Language)?.value)
      ?? clean(value[0]?.value);
  }
  return clean(value?.value);
}

async function fetchNihAwards(query: string): Promise<{ items: FundingItem[]; total: number }> {
  const response = await fetch("https://api.reporter.nih.gov/v2/projects/search", {
    method: "POST",
    headers: { ...HEADERS, "Content-Type": "application/json" },
    body: JSON.stringify({
      criteria: {
        advanced_text_search: {
          operator: "and",
          search_field: "all",
          search_text: query.replace(/\b[A-Za-z0-9]+-[A-Za-z0-9]+\b/g, (term) => `"${term}"`),
        },
        fiscal_years: [],
        include_active_projects: true,
      },
      include_fields: [
        "ApplId", "ProjectNum", "ProjectTitle", "AbstractText", "Organization",
        "PrincipalInvestigators", "AwardAmount", "FiscalYear", "ProjectStartDate",
        "ProjectEndDate", "ProjectDetailUrl", "AgencyCode",
      ],
      offset: 0,
      limit: 25,
      sort_field: "project_start_date",
      sort_order: "desc",
    }),
    signal: AbortSignal.timeout(18000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`NIH RePORTER HTTP ${response.status}`);
  const payload = await response.json() as NihResponse;
  const items = (payload.results ?? []).map((project): FundingItem => {
    const id = String(project.appl_id ?? project.project_num ?? "nih-record");
    const detailUrl = clean(project.project_detail_url)
      || (project.appl_id ? `https://reporter.nih.gov/project-details/${project.appl_id}` : "https://reporter.nih.gov/");
    return {
      id: `nih:${id}`,
      title: clean(project.project_title) ?? "Untitled NIH-funded project",
      summary: clean(project.abstract_text),
      source: "NIH RePORTER",
      sourceUrl: detailUrl,
      recordType: "awarded_grant",
      funder: clean(project.agency_code) ?? "NIH RePORTER / U.S. federal research",
      institution: clean(project.organization?.org_name),
      investigator: clean(project.principal_investigators?.map((person) => person.full_name).filter(Boolean).join(", ")),
      amount: typeof project.award_amount === "number" ? project.award_amount : null,
      currency: typeof project.award_amount === "number" ? "USD" : null,
      startDate: clean(project.project_start_date),
      endDate: clean(project.project_end_date),
      fiscalYear: typeof project.fiscal_year === "number" ? project.fiscal_year : null,
      status: "Awarded / project record",
    };
  });
  const relevantItems = items.filter((item) => matchesFundingQuery(item.title, item.summary, query) && isCgtRelevantText([item.title, item.summary || ""].join(" ")));
  return { items: relevantItems, total: relevantItems.length };
}

// Cache successful NIH RePORTER responses for one hour. Errors are thrown by the
// loader and therefore are not persisted as empty results during provider outages.
const cachedNihAwards = unstable_cache(
  async (query: string) => fetchNihAwards(query),
  ["pcell-nih-reporter-awards-v1"],
  { revalidate: 3600 },
);

async function fetchEuropePmcAwards(query: string): Promise<{ items: FundingItem[]; total: number }> {
  const endpoint = `https://www.ebi.ac.uk/europepmc/GristAPI/rest/get/query=${encodeURIComponent(query)}&resultType=core&format=json`;
  const response = await fetch(endpoint, {
    headers: HEADERS,
    signal: AbortSignal.timeout(18000),
    next: { revalidate: 3600 },
  });
  if (!response.ok) throw new Error(`Europe PMC GRIST HTTP ${response.status}`);
  const payload = await response.json() as GristResponse;
  const raw = payload.RecordList?.Record;
  const records = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const items = records.flatMap((record): FundingItem[] => {
    const grant = record.Grant;
    if (!grant?.Id || !grant.Title) return [];
    const amount = typeof grant.Amount?.value === "number" ? grant.Amount.value : null;
    const sourceUrl = `https://www.ebi.ac.uk/europepmc/GristAPI/rest/get/query=${encodeURIComponent(`gid:${grant.Id}`)}&resultType=core&format=json`;
    const investigator = [record.Person?.GivenName, record.Person?.FamilyName].filter(Boolean).join(" ") || null;
    return [{
      id: `epmc:${grant.Id}`,
      title: clean(grant.Title) ?? "Untitled awarded grant",
      summary: gristAbstract(grant.Abstract),
      source: "Europe PMC GRIST",
      sourceUrl,
      recordType: "awarded_grant",
      funder: clean(grant.Funder?.Name),
      institution: clean(record.Institution?.Name),
      investigator: clean(investigator),
      amount,
      currency: clean(grant.Amount?.Currency),
      startDate: clean(grant.StartDate),
      endDate: clean(grant.EndDate),
      fiscalYear: null,
      status: "Awarded / grant record",
    }];
  });
  const relevantItems = items.filter((item) => matchesFundingQuery(item.title, item.summary, query) && isCgtRelevantText([item.title, item.summary || ""].join(" ")));
  return { items: relevantItems, total: relevantItems.length };
}


async function loadStoredAwardRecords(query: string): Promise<FundingItem[]> {
  if (!process.env.DATABASE_URL) throw new Error("PCELL_FUNDING_DATABASE_NOT_CONFIGURED");
  const sql = neon(process.env.DATABASE_URL);
  const term = `%${query.slice(0, 120)}%`;
  const rows = await sql`
    SELECT id,external_id,title_en,summary_en,original_url,source_name,company,published_at,tags
    FROM news_items
    WHERE status='published' AND source_type='industry_news'
      AND tags && ARRAY['funding-radar','awarded-research-funding','eu-funded-research']::text[]
      AND (
        source_name ILIKE '%CORDIS%'
        OR source_name ILIKE '%INSF%'
        OR source_name ILIKE '%NIH RePORTER%'
        OR source_name ILIKE '%Europe PMC GRIST%'
      )
      AND (
        title_en ILIKE ${term}
        OR COALESCE(summary_en,'') ILIKE ${term}
        OR COALESCE(company,'') ILIKE ${term}
        OR ${query.trim()}=''
      )
    ORDER BY published_at DESC NULLS LAST, id DESC
    LIMIT 60
  `;
  return rows.flatMap((row): FundingItem[] => {
    const sourceUrl = String(row.original_url || "");
    if (!(sourceUrl.startsWith("https://") || sourceUrl.startsWith("http://"))) return [];
    const source = clean(row.source_name) || "PCELL indexed funding source";
    const externalId = clean(row.external_id);
    return [{
      id: `stored:${externalId || row.id}`,
      title: clean(row.title_en) || "Untitled awarded funding record",
      summary: clean(row.summary_en),
      source,
      sourceUrl,
      recordType: "awarded_grant",
      funder: source,
      institution: clean(row.company),
      investigator: null,
      amount: null,
      currency: null,
      startDate: clean(row.published_at),
      endDate: null,
      fiscalYear: null,
      status: source.toLowerCase().includes("cordis") ? "EU-funded project record"
        : source.toLowerCase().includes("insf") ? "Iranian funding record"
        : "Awarded / indexed funding record",
    }];
  }).filter((item) => isCgtRelevantText([item.title, item.summary || ""].join(" ")));
}

const cachedStoredAwardRecords = unstable_cache(
  async (query: string) => loadStoredAwardRecords(query),
  ["pcell-indexed-funding-awards-v1"],
  { revalidate: 300 },
);

async function fetchStoredAwardRecords(query: string): Promise<{ items: FundingItem[]; available: boolean }> {
  if (!process.env.DATABASE_URL) return { items: [], available: false };
  try {
    return { items: await cachedStoredAwardRecords(query.slice(0, 120)), available: true };
  } catch (error) {
    console.error("[PCELL] Indexed funding query failed:", error instanceof Error ? error.name : "UnknownError");
    return { items: [], available: false };
  }
}

export type FundingProviderStatus = { status: "available" | "unavailable" | "error"; returned: number; total?: number; message?: string; errorCode?: string };
export type FundingIntelligenceResult = {
  query: string;
  available: boolean;
  openOpportunities: FundingItem[];
  awardedGrants: FundingItem[];
  providers: {
    grantsGov: FundingProviderStatus;
    nihReporter: FundingProviderStatus;
    europePmcGrist: FundingProviderStatus;
    indexedGlobalAndIranianAwards: FundingProviderStatus;
  };
  retrievedAt: string;
};

export async function getFundingIntelligence(query = "", status = "all"): Promise<FundingIntelligenceResult> {
  const normalizedQuery = query.trim().slice(0, 120);
  if (!normalizedQuery) {
    const [cell, gene] = await Promise.all([
      getFundingIntelligence("cell therapy", status),
      getFundingIntelligence("gene therapy", status),
    ]);
    const unique = (items: FundingItem[]) => [...new Map(items.map((item) => [item.sourceUrl || item.id, item])).values()];
    const openOpportunities = unique([...cell.openOpportunities, ...gene.openOpportunities]);
    const awardedGrants = unique([...cell.awardedGrants, ...gene.awardedGrants]);
    const statusOf = (a: string, b: string): "available" | "error" | "unavailable" => a === "available" || b === "available" ? "available" : a === "error" || b === "error" ? "error" : "unavailable";
    return {
      query: "cell therapy + gene therapy",
      available: cell.available || gene.available,
      openOpportunities,
      awardedGrants,
      providers: {
        grantsGov: { status: statusOf(cell.providers.grantsGov.status, gene.providers.grantsGov.status), returned: openOpportunities.filter((item) => item.source === "Grants.gov").length },
        nihReporter: { status: statusOf(cell.providers.nihReporter.status, gene.providers.nihReporter.status), returned: awardedGrants.filter((item) => item.source === "NIH RePORTER").length, total: (cell.providers.nihReporter.total ?? 0) + (gene.providers.nihReporter.total ?? 0) },
        europePmcGrist: { status: statusOf(cell.providers.europePmcGrist.status, gene.providers.europePmcGrist.status), returned: awardedGrants.filter((item) => item.source === "Europe PMC GRIST").length, total: (cell.providers.europePmcGrist.total ?? 0) + (gene.providers.europePmcGrist.total ?? 0) },
        indexedGlobalAndIranianAwards: { status: statusOf(cell.providers.indexedGlobalAndIranianAwards.status, gene.providers.indexedGlobalAndIranianAwards.status), returned: awardedGrants.filter((item) => !["NIH RePORTER", "Europe PMC GRIST"].includes(item.source)).length },
      },
      retrievedAt: new Date().toISOString(),
    };
  }
  const q = normalizedQuery;
  const grantsPromise = getGrantOpportunities(q, status, 30);
  const nihPromise = cachedNihAwards(q);
  const epmcPromise = fetchEuropePmcAwards(q);
  const storedPromise = fetchStoredAwardRecords(q);
  const [grantsResult, nihResult, epmcResult, storedResult] = await Promise.allSettled([
    grantsPromise, nihPromise, epmcPromise, storedPromise,
  ]);

  const openOpportunities: FundingItem[] =
    grantsResult.status === "fulfilled" && grantsResult.value.available
      ? grantsResult.value.grants.map((grant) => ({
          id: `grantsgov:${grant.external_id || grant.id}`,
          title: grant.title_en,
          summary: grant.summary_en,
          source: "Grants.gov",
          sourceUrl: grant.original_url,
          recordType: "open_opportunity",
          funder: grant.source_name || "US federal agency",
          institution: null,
          investigator: null,
          amount: null,
          currency: null,
          startDate: null,
          endDate: null,
          fiscalYear: null,
          status: (grant.tags ?? []).find((tag) => tag.startsWith("opportunity-status:"))?.split(":")[1] ?? null,
        }))
      : [];

  const nih = nihResult.status === "fulfilled" ? nihResult.value : { items: [], total: 0 };
  const epmc = epmcResult.status === "fulfilled" ? epmcResult.value : { items: [], total: 0 };
  const stored = storedResult.status === "fulfilled" ? storedResult.value : { items: [], available: false };
  const awardedById = new Map<string, FundingItem>();
  for (const item of [...nih.items, ...epmc.items, ...stored.items]) {
    const key = item.sourceUrl || item.id;
    if (!awardedById.has(key)) awardedById.set(key, item);
  }

  return {
    query: q,
    available: (grantsResult.status === "fulfilled" && grantsResult.value.available)
      || nihResult.status === "fulfilled"
      || epmcResult.status === "fulfilled"
      || stored.available,
    openOpportunities,
    awardedGrants: [...awardedById.values()],
    providers: {
      grantsGov: grantsResult.status === "fulfilled"
        ? classifyStoredGrantAvailability(grantsResult.value, openOpportunities.length)
        : { status: "error", returned: 0, errorCode: "provider_request_failed",
            message: "Stored Grants.gov records could not be queried." },
      nihReporter: nihResult.status === "fulfilled"
        ? { status: "available", returned: nih.items.length, total: nih.total }
        : fundingProviderFailure("nihReporter"),
      europePmcGrist: epmcResult.status === "fulfilled"
        ? { status: "available", returned: epmc.items.length, total: epmc.total }
        : fundingProviderFailure("europePmcGrist"),
      indexedGlobalAndIranianAwards: stored.available
        ? { status: "available", returned: stored.items.length }
        : { status: "unavailable", returned: 0 },
    },
    retrievedAt: new Date().toISOString(),
  };
}
