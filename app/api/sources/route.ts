import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { classifySourceHealthError } from "@/lib/source-health-errors.mjs";

export const dynamic = "force-dynamic";

function summarizeRunOutcomes(rows: any[]) {
  const statuses = rows.reduce((counts: Record<string, number>, row: any) => {
    const status = String(row.status || "unknown").toLowerCase();
    counts[status] = (counts[status] || 0) + Number(row.count || 0);
    return counts;
  }, {});
  const total = Object.values(statuses).reduce((sum, count) => sum + count, 0);
  const successful = statuses.success || 0;
  const unsuccessful = (statuses.failed || 0) + (statuses.failure || 0) + (statuses.error || 0);
  const successfulTimestamps = rows
    .map((row: any) => row.last_success_at)
    .filter((value: any) => value && Number.isFinite(new Date(value).getTime()))
    .map((value: any) => new Date(value).toISOString())
    .sort();
  const lastSuccessfulAt = successfulTimestamps.length
    ? successfulTimestamps[successfulTimestamps.length - 1]
    : null;
  return {
    windowDays: 30,
    total,
    successful,
    unsuccessful,
    other: total - successful - unsuccessful,
    statuses,
    lastSuccessfulAt,
  };
}

export async function GET() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    return NextResponse.json(
      { available: false, dataState: "unknown", errorCode: "database_not_configured", retryable: false, registryInitialized: false, sources: [], error: "Database is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const sql = neon(databaseUrl);
    const [sourceTable, providerTable, collectorTable] = await Promise.all([
      sql`SELECT to_regclass('public.intelligence_sources') IS NOT NULL AS available`,
      sql`SELECT to_regclass('public.provider_runs') IS NOT NULL AS available`,
      sql`SELECT to_regclass('public.collector_runs') IS NOT NULL AS available`,
    ]);

    const registryInitialized = Boolean(sourceTable[0]?.available);
    const providerRunsInitialized = Boolean(providerTable[0]?.available);
    const collectorRunsInitialized = Boolean(collectorTable[0]?.available);

    const [sources, providers, collectors, providerOutcomeRows, collectorOutcomeRows] = await Promise.all([
      registryInitialized
        ? sql`SELECT source_key, name, country, source_kind, access_mode,
            connection_status, last_checked_at, last_success_at, http_status,
            entries_seen
          FROM intelligence_sources
          ORDER BY CASE connection_status
            WHEN 'unreachable' THEN 0
            WHEN 'reachable_empty' THEN 1
            WHEN 'catalogued' THEN 2
            ELSE 3 END, name`
        : Promise.resolve([]),
      providerRunsInitialized
        ? sql`SELECT DISTINCT ON (p.provider)
            p.provider, p.status, p.records_seen, p.records_inserted,
            p.finished_at,
            (SELECT MAX(s.finished_at) FROM provider_runs s
              WHERE s.provider = p.provider AND s.status = 'success') AS last_success_at
          FROM provider_runs p
          ORDER BY p.provider, p.finished_at DESC`
        : Promise.resolve([]),
      collectorRunsInitialized
        ? sql`SELECT DISTINCT ON (c.module)
            c.module, c.status, c.duration_seconds, c.finished_at,
            (SELECT MAX(s.finished_at) FROM collector_runs s
              WHERE s.module = c.module AND s.status = 'success') AS last_success_at
          FROM collector_runs c
          ORDER BY c.module, c.finished_at DESC`
        : Promise.resolve([]),
      providerRunsInitialized
        ? sql`SELECT status, COUNT(*)::int AS count,
            MAX(finished_at) FILTER (WHERE status = 'success') AS last_success_at
          FROM provider_runs
          WHERE finished_at >= now() - interval '30 days'
          GROUP BY status`
        : Promise.resolve([]),
      collectorRunsInitialized
        ? sql`SELECT status, COUNT(*)::int AS count,
            MAX(finished_at) FILTER (WHERE status = 'success') AS last_success_at
          FROM collector_runs
          WHERE finished_at >= now() - interval '30 days'
          GROUP BY status`
        : Promise.resolve([]),
    ]);

    const counts = {
      total: sources.length,
      connected: sources.filter((row) => row.connection_status === "connected").length,
      reachable: sources.filter((row) => ["reachable", "reachable_empty"].includes(String(row.connection_status))).length,
      catalogued: sources.filter((row) => row.connection_status === "catalogued").length,
      unreachable: sources.filter((row) => row.connection_status === "unreachable").length,
      providersWithRuns: providers.length,
      collectorsWithRuns: collectors.length,
    };

    const runOutcomes = {
      windowDays: 30,
      providers: summarizeRunOutcomes(providerOutcomeRows),
      collectors: summarizeRunOutcomes(collectorOutcomeRows),
    };

    return NextResponse.json({
      available: true,
      registryInitialized,
      providerRunsInitialized,
      collectorRunsInitialized,
      counts,
      runOutcomes,
      sources,
      providers,
      collectors,
      retrievedAt: new Date().toISOString(),
      interpretation: "Catalogued means listed but not automatically probed; reachable means the endpoint responded; connected means a feed was parsed. Credentialed APIs are not connected until valid credentials and a successful collector run are confirmed.",
    }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (error) {
    const diagnostic = classifySourceHealthError(error);
    return NextResponse.json(
      {
        available: false,
        dataState: "unknown",
        errorCode: diagnostic.code,
        retryable: diagnostic.retryable,
        registryInitialized: false,
        sources: [],
        error: diagnostic.message,
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
