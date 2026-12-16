import { NextResponse } from "next/server";

export const revalidate = 3600;

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-z]{9}$/.test(id)) {
    return NextResponse.json({ error: "Invalid ROR identifier." }, { status: 400 });
  }
  try {
    const response = await fetch(`https://api.ror.org/v2/organizations/${id}`, {
      headers: { Accept: "application/json", "User-Agent": "PCELL-Global-Intelligence/1.0" },
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 3600 },
    });
    if (response.status === 404) return NextResponse.json({ error: "Organization not found in ROR." }, { status: 404 });
    if (!response.ok) return NextResponse.json({ error: "ROR organization registry is temporarily unavailable." }, { status: 502 });
    const item = await response.json();
    const location = item.locations?.[0]?.geonames_details;
    return NextResponse.json({
      source: "Research Organization Registry (ROR)",
      retrievedAt: new Date().toISOString(),
      organization: {
        rorId: item.id,
        name: item.names?.find((n: any) => n.types?.includes("ror_display"))?.value || item.name,
        names: item.names || [],
        types: item.types || [],
        status: item.status,
        country: location?.country_name || null,
        countryCode: location?.country_code || null,
        city: location?.name || null,
        websites: (item.links || []).filter((url: unknown) => typeof url === "string" && url.startsWith("https://")),
        domains: item.domains || [],
        established: item.established || null,
        relationships: (item.relationships || []).slice(0, 20),
      },
      evidenceNote: "ROR identifies organizations; it does not verify products, clinical stages, research quality, regulatory approvals, or PCELL affiliation.",
    }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ error: "Unable to reach the ROR organization registry." }, { status: 502 });
  }
}
