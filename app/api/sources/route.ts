import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const dynamic = "force-dynamic";

export async function GET() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    return NextResponse.json({ available: false, sources: [], error: "Database is not configured." }, { status: 503 });
  }
  try {
    const sql = neon(databaseUrl);
    const rows = await sql`
      SELECT source_key, name, country, language, source_kind, endpoint, access_mode,
        connection_status, last_checked_at, last_success_at, http_status,
        entries_seen, last_error
      FROM intelligence_sources
      ORDER BY source_kind, name
    `;
    const counts = {
      total: rows.length,
      connected: rows.filter((row) => row.connection_status === "connected").length,
      reachable: rows.filter((row) => ["reachable", "reachable_empty"].includes(String(row.connection_status))).length,
      catalogued: rows.filter((row) => row.connection_status === "catalogued").length,
      unreachable: rows.filter((row) => row.connection_status === "unreachable").length,
    };
    return NextResponse.json({
      available: true,
      counts,
      sources: rows,
      retrievedAt: new Date().toISOString(),
      interpretation: "Catalogued means listed but not automatically probed; reachable means the endpoint responded; connected means a feed was parsed. Credentialed APIs are not connected until valid credentials and a successful collector run are confirmed.",
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ available: false, sources: [], error: "Source health data is not available yet." }, { status: 503 });
  }
}
