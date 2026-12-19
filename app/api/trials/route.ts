import { NextRequest, NextResponse } from "next/server";
import { searchTrialIntelligence } from "@/lib/trial-intelligence";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const nctId = (params.get("nctId") || "").trim().toUpperCase();
  const query = (params.get("q") || "").trim();
  if (nctId && !/^NCT\d{8}$/.test(nctId)) {
    return NextResponse.json({ error: "Invalid NCT identifier." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const result = await searchTrialIntelligence(query, nctId, 40);
  return NextResponse.json(result, {
    headers: { "Cache-Control": result.available ? "public, s-maxage=60, stale-while-revalidate=300" : "no-store" },
    status: result.available ? 200 : 503,
  });
}
