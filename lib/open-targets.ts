const OPEN_TARGETS_ENDPOINT = "https://api.platform.opentargets.org/api/v4/graphql";

export type OpenTargetsDisease = {
  score: number;
  disease: { id: string; name: string };
  datasourceScores: { id: string; score: number }[];
};

export type OpenTargetsTarget = {
  id: string;
  approvedSymbol: string;
  approvedName?: string;
  associatedDiseases: { count: number; rows: OpenTargetsDisease[] };
};

const TARGET_QUERY = `
  query TargetIntelligence($ensemblId: String!) {
    target(ensemblId: $ensemblId) {
      id
      approvedSymbol
      approvedName
      associatedDiseases(page: { index: 0, size: 20 }) {
        count
        rows {
          score
          datasourceScores {
            id
            score
          }
          disease {
            id
            name
          }
        }
      }
    }
  }
`;

export async function getOpenTargetsTarget(ensemblId: string): Promise<OpenTargetsTarget | null> {
  if (!/^ENSG\\d{11}$/.test(ensemblId)) {
    throw new Error("Invalid Ensembl gene identifier.");
  }

  const response = await fetch(OPEN_TARGETS_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: TARGET_QUERY, variables: { ensemblId } }),
    next: { revalidate: 21600 },
  });

  if (!response.ok) {
    throw new Error(`Open Targets API returned HTTP ${response.status}.`);
  }

  const payload = await response.json() as {
    data?: { target?: OpenTargetsTarget | null };
    errors?: { message?: string }[];
  };

  if (payload.errors?.length) {
    throw new Error(payload.errors.map((error) => error.message || "GraphQL error").join("; "));
  }

  return payload.data?.target ?? null;
}
