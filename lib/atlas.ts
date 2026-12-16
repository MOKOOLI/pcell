import { isCgtRelevantText } from "@/lib/cgt-relevance.mjs";

export type AtlasLocation = {
  facility: string;
  city: string;
  state: string;
  country: string;
  status: string;
  lat: number;
  lon: number;
};

export type AtlasTrial = {
  id: string;
  title: string;
  phase: string[];
  status: string;
  sponsor: string;
  updated: string;
  firstPosted: string;
  conditions: string[];
  url: string;
  locations: AtlasLocation[];
};

type ApiStudy = {
  protocolSection?: {
    identificationModule?: { nctId?: string; briefTitle?: string };
    descriptionModule?: { briefSummary?: string };
    statusModule?: { overallStatus?: string; studyFirstPostDateStruct?: { date?: string }; lastUpdatePostDateStruct?: { date?: string } };
    sponsorCollaboratorsModule?: { leadSponsor?: { name?: string } };
    designModule?: { phases?: string[] };
    conditionsModule?: { conditions?: string[] };
    armsInterventionsModule?: { interventions?: Array<{ name?: string; description?: string }> };
    contactsLocationsModule?: { locations?: Array<{
      facility?: string; city?: string; state?: string; country?: string; status?: string;
      geoPoint?: { lat?: number; lon?: number };
    }> };
  };
};

const SEARCH_TERMS = ["cell therapy", "CAR T", "TCR T", "TIL therapy", "NK cell therapy", "mesenchymal stem cell therapy", "HSC transplant", "iPSC-derived cell therapy", "gene therapy", "AAV vector", "lentiviral vector", "genome editing"];

export type AtlasSnapshot = { trials: AtlasTrial[]; checkedAt: string; successfulQueries: number; totalQueries: number; sourceStudyCount: number; sourceAvailable: boolean };

export async function getGlobalAtlasSnapshot(options: { fresh?: boolean } = {}): Promise<AtlasSnapshot> {
  const fields = [
    "NCTId", "BriefTitle", "BriefSummary", "Phase", "OverallStatus", "LeadSponsorName",
    "StudyFirstPostDate", "LastUpdatePostDate", "Condition", "LocationFacility",
    "LocationCity", "LocationState", "LocationCountry", "LocationStatus", "LocationGeoPoint",
    "InterventionName", "InterventionDescription",
  ].join(",");

  const pages = await Promise.all(SEARCH_TERMS.map(async (term) => {
    const params = new URLSearchParams({
      "query.intr": term,
      fields,
      pageSize: "250",
      format: "json",
      sort: "LastUpdatePostDate:desc",
    });
    try {
      const requestOptions = options.fresh
        ? { headers: { Accept: "application/json" }, cache: "no-store" as const, signal: AbortSignal.timeout(12000) }
        : { headers: { Accept: "application/json" }, next: { revalidate: 21600 }, signal: AbortSignal.timeout(12000) };
      const response = await fetch(`https://clinicaltrials.gov/api/v2/studies?${params.toString()}`, requestOptions);
      if (!response.ok) return { studies: [] as ApiStudy[], ok: false };
      const data = await response.json() as { studies?: ApiStudy[] };
      return { studies: data.studies ?? [], ok: true };
    } catch {
      return { studies: [] as ApiStudy[], ok: false };
    }
  }));

  const unique = new Map<string, AtlasTrial>();
  for (const study of pages.flatMap(page => page.studies)) {
    const protocol = study.protocolSection;
    const id = protocol?.identificationModule?.nctId;
    if (!id || unique.has(id)) continue;
    const interventions = protocol?.armsInterventionsModule?.interventions ?? [];
    const relevantText = [protocol?.identificationModule?.briefTitle, protocol?.descriptionModule?.briefSummary, ...(protocol?.conditionsModule?.conditions ?? []), ...interventions.flatMap((item) => [item.name, item.description])].filter(Boolean).join(" ");
    if (!isCgtRelevantText(relevantText)) continue;
    const locations = (protocol?.contactsLocationsModule?.locations ?? [])
      .filter((loc) => Number.isFinite(loc.geoPoint?.lat) && Number.isFinite(loc.geoPoint?.lon))
      .map((loc) => ({
        facility: loc.facility ?? "",
        city: loc.city ?? "",
        state: loc.state ?? "",
        country: loc.country ?? "",
        status: loc.status ?? protocol?.statusModule?.overallStatus ?? "UNKNOWN",
        lat: Number(loc.geoPoint!.lat),
        lon: Number(loc.geoPoint!.lon),
      }));
    if (!locations.length) continue;
    unique.set(id, {
      id,
      title: protocol?.identificationModule?.briefTitle ?? id,
      phase: protocol?.designModule?.phases?.length ? protocol.designModule.phases : ["NA"],
      status: protocol?.statusModule?.overallStatus ?? "UNKNOWN",
      sponsor: protocol?.sponsorCollaboratorsModule?.leadSponsor?.name ?? "Not reported",
      updated: protocol?.statusModule?.lastUpdatePostDateStruct?.date ?? "",
      firstPosted: protocol?.statusModule?.studyFirstPostDateStruct?.date ?? "",
      conditions: protocol?.conditionsModule?.conditions ?? [],
      url: `https://clinicaltrials.gov/study/${id}`,
      locations,
    });
  }
  return { trials: [...unique.values()], checkedAt: new Date().toISOString(), successfulQueries: pages.filter(page => page.ok).length, totalQueries: SEARCH_TERMS.length, sourceStudyCount: pages.reduce((sum, page) => sum + page.studies.length, 0), sourceAvailable: pages.every(page => page.ok) };
}

export async function getGlobalAtlasTrials(): Promise<AtlasTrial[]> {
  return (await getGlobalAtlasSnapshot()).trials;
}
