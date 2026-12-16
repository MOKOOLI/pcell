import { NextResponse } from "next/server";

export const revalidate = 3600;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim();
  if (query.length < 2 || query.length > 160) {
    return NextResponse.json({ error: "Provide q with 2–160 characters." }, { status: 400 });
  }

  const upstream = new URL("https://api.ror.org/v2/organizations");
  upstream.searchParams.set("query", query);
  upstream.searchParams.set("page", "1");

  try {
    const response = await fetch(upstream, {
      headers: { Accept: "application/json", "User-Agent": "PCELL-Global-Intelligence/1.0" },
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 3600 },
    });
    if (!response.ok) {
      return NextResponse.json(
        { error: "ROR organization registry is temporarily unavailable.", providerStatus: response.status },
        { status: 502 },
      );
    }
    const payload = await response.json();
    const organizations = (payload.items || []).map((item: any) => ({
      rorId: item.id,
      name: item.names?.find((n: any) => n.types?.includes("ror_display"))?.value || item.name,
      names: item.names || [],
      types: item.types || [],
      status: item.status,
      country: item.locations?.[0]?.geonames_details?.country_name || null,
      countryCode: item.locations?.[0]?.geonames_details?.country_code || null,
      city: item.locations?.[0]?.geonames_details?.name || null,
      websites: item.links || [],
      domains: item.domains || [],
      established: item.established || null,
    }));
    return NextResponse.json({
      source: "Research Organization Registry (ROR)",
      sourceUrl: "https://ror.org/",
      retrievedAt: new Date().toISOString(),
      total: payload.number_of_results ?? organizations.length,
      organizations,
      evidenceNote: "ROR identifies organizations; it does not verify a company's products, clinical stage, or regulatory approvals.",
    }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ error: "Unable to reach the ROR organization registry." }, { status: 502 });
  }
}
