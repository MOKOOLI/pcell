import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ total: 0, latestMonitorRun: null, events: [], available: false }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }

  try {
    const sql = neon(process.env.DATABASE_URL);
    const [summary, events] = await Promise.all([
      sql`SELECT
        (SELECT COUNT(*)::int FROM trial_change_events) AS total,
        (SELECT MAX(finished_at) FROM collector_runs WHERE module = 'trial_monitor' AND status = 'success') AS latest_monitor_run`,
      sql`SELECT id, nct_id, title, source_url, change_type, previous_data, current_data, detected_at
          FROM trial_change_events
          ORDER BY detected_at DESC
          LIMIT 30`,
    ]);
    return NextResponse.json({
      total: Number(summary[0]?.total ?? 0),
      latestMonitorRun: summary[0]?.latest_monitor_run ?? null,
      events,
      available: true,
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ total: 0, latestMonitorRun: null, events: [], available: false }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }
}
