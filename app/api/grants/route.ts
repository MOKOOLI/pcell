import { NextRequest, NextResponse } from "next/server";
import { getGrantOpportunities } from "@/lib/grants";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = (params.get("q") || "").trim().slice(0, 120);
  const status = params.get("status") || "all";
  if (!["all", "posted", "forecasted"].includes(status)) {
    return NextResponse.json({ error: "Invalid opportunity status." }, { status: 400 });
  }
  const result = await getGrantOpportunities(query, status, 100);
  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store, max-age=0" },
    status: result.available ? 200 : 503,
  });
}
