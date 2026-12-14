import { NextRequest, NextResponse } from "next/server";
import { searchLiterature } from "@/lib/literature-intelligence";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = (params.get("q") || "cell therapy").trim().slice(0, 160);
  const limitValue = Number(params.get("limit") || 15);
  const limit = Number.isFinite(limitValue) ? Math.min(25, Math.max(1, Math.floor(limitValue))) : 15;
  if (!query) {
    return NextResponse.json({ error: "A search query is required." }, { status: 400 });
  }
  const result = await searchLiterature(query, limit);
  return NextResponse.json(result, {
    status: result.available ? 200 : 503,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
