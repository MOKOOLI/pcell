import { NextRequest, NextResponse } from "next/server";
import { searchTrialIntelligence } from "@/lib/trial-intelligence";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const nctId = (params.get("nctId") || "").trim().toUpperCase();
  const query = (params.get("q") || "").trim();
  if (nctId && !/^NCT\d{8}$/.test(nctId)) {
    return NextResponse.json({ error: "Invalid NCT identifier." }, { status: 400 });
  }
  const result = await searchTrialIntelligence(query, nctId, 40);
  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store, max-age=0" },
    status: result.available ? 200 : 503,
  });
}
