import os
import sys
import time

# Require two explicitly configured Preview connections. Migrations run with
# the dedicated migration credential; all provider writes use the restricted
# application credential. Never fall back to DATABASE_URL / Production.
migration_database_url = os.getenv("PCELL_PREVIEW_MIGRATION_DATABASE_URL", "").strip()
runtime_database_url = os.getenv("PCELL_PREVIEW_DATABASE_URL", "").strip()
if not migration_database_url or not runtime_database_url:
    print("FATAL: Both Preview database secrets are required; refusing to run.")
    raise SystemExit(2)

# common.conn() reads DATABASE_URL for each connection. Keep the elevated
# credential scoped to migrations only, then remove it from the process env.
os.environ["DATABASE_URL"] = migration_database_url
# Safe identity preflight: expose role/table ownership only, never connection details.
import psycopg2
print("Starting migration DB connection (15-second timeout)...", flush=True)
with psycopg2.connect(migration_database_url, connect_timeout=15) as _diag_conn:
    print("Migration DB connection established.", flush=True)
    with _diag_conn.cursor() as _diag_cur:
        print("Running migration-role identity preflight...", flush=True)
        _diag_cur.execute("""
            SELECT current_user,
                   pg_get_userbyid(c.relowner)
            FROM pg_class c
            JOIN pg_namespace n ON n.oid = n.nspname::regnamespace
            WHERE n.nspname = 'public' AND c.relname = 'news_items'
        """)
        _identity = _diag_cur.fetchone()
        print(f"Migration DB identity: connected_role={_identity[0] if _identity else 'unknown'}, news_items_owner={_identity[1] if _identity else 'missing'}", flush=True)
import migrations
print("Starting database migrations...", flush=True)
migrations.run()
print("Database migrations completed.", flush=True)

os.environ["DATABASE_URL"] = runtime_database_url
del migration_database_url
del os.environ["PCELL_PREVIEW_MIGRATION_DATABASE_URL"]

import api_radar, clinicaltrials, europepmc, epo_ops, fda, pubmed, rss, translate, uspto, trial_monitor, global_radar, daily_briefing, source_registry, story_verification, entities, editorial_queue, industry_radar
from health import record

# API providers are isolated: a temporary outage must not stop other sources.
# API Radar adds a second API-first discovery layer (Europe PMC, PubMed,
# bioRxiv and medRxiv); save() deduplicates against existing news records.
modules = (
    clinicaltrials, api_radar, pubmed, europepmc, fda, rss, uspto, epo_ops,
    translate, trial_monitor, global_radar, source_registry,
    story_verification, entities, editorial_queue, industry_radar, daily_briefing,
)
failures = []
for module in modules:
    started = time.monotonic()
    try:
        module.run()
        record(module.__name__, "success", time.monotonic() - started)
    except Exception as exc:
        duration = time.monotonic() - started
        failures.append(module.__name__)
        print(f"{module.__name__} failed: {type(exc).__name__}: {exc}")
        record(module.__name__, "failed", duration, f"{type(exc).__name__}: {exc}")

if failures:
    print("Collector run completed with failures: " + ", ".join(failures))
    raise SystemExit(1)

print("All collector modules completed without uncaught errors.")
