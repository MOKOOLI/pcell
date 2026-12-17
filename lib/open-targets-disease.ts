const OPEN_TARGETS_ENDPOINT = "https://api.platform.opentargets.org/api/v4/graphql";

export type OpenTargetsDiseaseTargetAssociation = {
  score: number;
  datasourceScores: { id: string; score: number }[];
  target: { id: string; approvedSymbol: string; approvedName?: string };
};

export type OpenTargetsDiseaseProfile = {
  id: string;
  name: string;
  description?: string | null;
  associatedTargets: {
    count: number;
    rows: OpenTargetsDiseaseTargetAssociation[];
  };
};

const DISEASE_QUERY = `
  query DiseaseIntelligence($efoId: String!) {
    disease(efoId: $efoId) {
      id
      name
      description
      associatedTargets(
        page: { index: 0, size: 15 }
        sort: { key: "score", direction: DESCENDING }
      ) {
        count
        rows {
          score
          datasourceScores {
            id
            score
          }
          target {
            id
            approvedSymbol
            approvedName
          }
        }
      }
    }
  }
`;

export async function getOpenTargetsDisease(diseaseId: string): Promise<OpenTargetsDiseaseProfile | null> {
  if (!/^[A-Z][A-Z0-9_:-]{2,63}$/.test(diseaseId)) {
    throw new Error("Invalid Open Targets disease identifier.");
  }

  const response = await fetch(OPEN_TARGETS_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: DISEASE_QUERY, variables: { efoId: diseaseId } }),
    next: { revalidate: 21600 },
  });

  if (!response.ok) {
    throw new Error(`Open Targets API returned HTTP ${response.status}.`);
  }

  const payload = await response.json() as {
    data?: { disease?: OpenTargetsDiseaseProfile | null };
    errors?: { message?: string }[];
  };

  if (payload.errors?.length) {
    throw new Error(payload.errors.map((error) => error.message || "GraphQL error").join("; "));
  }

  return payload.data?.disease ?? null;
}
