import { NextResponse } from "next/server";
import { getGlobalAtlasSnapshot } from "@/lib/atlas";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await getGlobalAtlasSnapshot({ fresh: true });
  return NextResponse.json({
    checkedAt: snapshot.checkedAt,
    successfulQueries: snapshot.successfulQueries,
    totalQueries: snapshot.totalQueries,
    sourceStudyCount: snapshot.sourceStudyCount,
    sourceAvailable: snapshot.sourceAvailable,
    trials: snapshot.trials,
  }, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
