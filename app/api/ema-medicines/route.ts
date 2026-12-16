import { NextResponse } from "next/server";

export const revalidate = 900;

const EMA_API = "https://api.pms.ema.europa.eu/public/v1/MedicinalProductDefinition";

async function getAccessToken() {
  const clientId = process.env.EMA_PMS_CLIENT_ID?.trim();
  const clientSecret = process.env.EMA_PMS_CLIENT_SECRET?.trim();
  const tokenUrl = process.env.EMA_PMS_TOKEN_URL?.trim();

  if (!clientId || !clientSecret || !tokenUrl) {
    return { error: "EMA PMS access is not configured.", status: 503 as const };
  }

  let parsedTokenUrl: URL;
  try {
    parsedTokenUrl = new URL(tokenUrl);
    if (parsedTokenUrl.protocol !== "https:") throw new Error("HTTPS required");
  } catch {
    return { error: "EMA_PMS_TOKEN_URL must be a valid HTTPS token endpoint supplied with EMA registration.", status: 503 as const };
  }

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
  });

  const response = await fetch(parsedTokenUrl.toString(), {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    return { error: "EMA PMS OAuth token request failed.", status: response.status === 429 ? 429 as const : 502 as const };
  }
  const token = await response.json();
  if (typeof token.access_token !== "string" || !token.access_token) {
    return { error: "EMA PMS OAuth response did not contain an access token.", status: 502 as const };
  }
  return { accessToken: token.access_token as string };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || searchParams.get("name") || "").trim();
  const identifier = (searchParams.get("identifier") || "").trim();
  const countRaw = Number(searchParams.get("count") || 20);
  const count = Number.isFinite(countRaw) ? Math.min(100, Math.max(10, Math.floor(countRaw))) : 20;

  if (!query && !identifier) {
    return NextResponse.json({ error: "Provide q (product name) or identifier (XEVMPD product identifier)." }, { status: 400 });
  }
  if (query.length > 160 || identifier.length > 80) {
    return NextResponse.json({ error: "Search parameters are too long." }, { status: 400 });
  }

  try {
    const auth = await getAccessToken();
    if ("error" in auth) {
      return NextResponse.json({
        error: auth.error,
        requiredEnvironment: ["EMA_PMS_CLIENT_ID", "EMA_PMS_CLIENT_SECRET", "EMA_PMS_TOKEN_URL"],
        setup: "Register for EMA PMS Public API access and configure the issued OAuth client credentials and token endpoint as server-side environment variables.",
      }, { status: auth.status });
    }

    const upstreamUrl = new URL(EMA_API);
    if (query) upstreamUrl.searchParams.set("name", query);
    if (identifier) upstreamUrl.searchParams.set("identifier", identifier);
    upstreamUrl.searchParams.set("_count", String(count));

    const response = await fetch(upstreamUrl.toString(), {
      headers: { Accept: "application/fhir+json", Authorization: `Bearer ${auth.accessToken}` },
      signal: AbortSignal.timeout(15000),
      next: { revalidate: 900 },
    });

    if (!response.ok) {
      return NextResponse.json({
        error: response.status === 429 ? "EMA PMS rate limit reached; retry after the provider's Retry-After interval." : "EMA PMS Public API request failed.",
        providerStatus: response.status,
        retryAfter: response.headers.get("Retry-After"),
      }, { status: response.status === 429 ? 429 : 502 });
    }

    const bundle = await response.json();
    const products = (bundle.entry || []).map((entry: any) => {
      const product = entry.resource || {};
      return {
        id: product.id || null,
        name: (product.name || []).map((item: any) => item.productName).filter(Boolean),
        identifiers: product.identifier || [],
        status: product.status || null,
        domain: product.domain || null,
        lastUpdated: product.meta?.lastUpdated || null,
        resource: product,
      };
    });

    return NextResponse.json({
      source: "EMA Product Management Service (PMS) Public API",
      sourceUrl: "https://api.pms.ema.europa.eu/public/v1/swagger",
      retrievedAt: new Date().toISOString(),
      query: { name: query || null, identifier: identifier || null },
      total: bundle.total ?? products.length,
      returned: products.length,
      nextPageAvailable: (bundle.link || []).some((link: any) => link.relation === "next"),
      products,
      coverageNote: "EMA PMS public API covers human medicinal products with Provisional or Current status in its curated public dataset. Manufacturer information, excipient ingredient strength and nullified products are excluded. This is not a complete global or veterinary medicines registry.",
      evidenceNote: "EMA product records are regulatory data. Do not infer a cell/gene therapy classification or approval from name matching alone; verify product type, authorisation resource, indication and source record.",
    }, { headers: { "Cache-Control": "private, max-age=0, s-maxage=900, stale-while-revalidate=3600" } });
  } catch {
    return NextResponse.json({ error: "Unable to reach EMA PMS Public API or its OAuth token service." }, { status: 502 });
  }
}
