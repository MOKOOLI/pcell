import { NextRequest, NextResponse } from "next/server";
import { getFundingIntelligence } from "@/lib/funding-intelligence";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = (params.get("q") || "cell therapy").trim().slice(0, 120);
  const status = params.get("status") || "all";
  if (!["all", "posted", "forecasted"].includes(status)) {
    return NextResponse.json({ error: "Invalid Grants.gov status filter." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const result = await getFundingIntelligence(query, status);
  return NextResponse.json(result, {
    status: result.available ? 200 : 503,
    headers: { "Cache-Control": result.available ? "public, s-maxage=120, stale-while-revalidate=600" : "no-store" },
  });
}
