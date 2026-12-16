import faulthandler
import importlib
import os
import sys
import time

# Emit Python stack traces periodically if an import or collector stalls.
# This makes a blocked network/database call diagnosable from Actions logs.
faulthandler.enable()
faulthandler.dump_traceback_later(180, repeat=True)

# Require two explicitly configured Preview connections. Migrations run with
# the dedicated migration credential; all provider writes use the restricted
# application credential. Never fall back to DATABASE_URL / Production.
migration_database_url = os.getenv("PCELL_PREVIEW_MIGRATION_DATABASE_URL", "").strip()
runtime_database_url = os.getenv("PCELL_PREVIEW_DATABASE_URL", "").strip()
if not migration_database_url or not runtime_database_url:
    print("FATAL: Both Preview database secrets are required; refusing to run.", flush=True)
    raise SystemExit(2)

# Keep the elevated credential scoped to migrations only.
os.environ["DATABASE_URL"] = migration_database_url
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
            JOIN pg_namespace n ON c.relnamespace = n.oid
            WHERE n.nspname = 'public' AND c.relname = 'news_items'
        """)
        _identity = _diag_cur.fetchone()
        print(
            "Migration DB identity: "
            f"connected_role={_identity[0] if _identity else 'unknown'}, "
            f"news_items_owner={_identity[1] if _identity else 'missing'}",
            flush=True,
        )

import migrations
print("Starting database migrations...", flush=True)
migrations.run()
print("Database migrations completed.", flush=True)

# Switch to the restricted runtime role before importing or running collectors.
os.environ["DATABASE_URL"] = runtime_database_url
del migration_database_url
del os.environ["PCELL_PREVIEW_MIGRATION_DATABASE_URL"]
del runtime_database_url

# Import modules one at a time and log boundaries. Previously, a single
# multi-module import produced no clue about which import was taking time.
module_names = (
    "clinicaltrials", "api_radar", "pubmed", "europepmc", "fda", "ema_article57", "openfda", "fda_recalls", "openfda_labels", "fda_purple_book", "health_canada", "health_canada_noc", "rss",
    "uspto", "epo_ops", "translate", "trial_monitor", "global_radar",
    "source_registry", "cordis", "research_funding", "story_verification", "entities", "editorial_queue",
    "industry_radar", "official_events", "funding_radar", "grants_gov", "eu_funding_tenders", "daily_briefing",
)
modules = []
for name in module_names:
    started = time.monotonic()
    print(f"IMPORT START: {name}", flush=True)
    module = importlib.import_module(name)
    modules.append(module)
    print(f"IMPORT OK: {name} ({time.monotonic() - started:.1f}s)", flush=True)

print("IMPORT START: health", flush=True)
from health import record
print("IMPORT OK: health", flush=True)
print(f"All {len(modules)} collector modules imported; starting collection.", flush=True)

failures = []
for module in modules:
    name = module.__name__
    started = time.monotonic()
    print(f"COLLECTOR START: {name}", flush=True)
    try:
        module.run()
        duration = time.monotonic() - started
        print(f"COLLECTOR OK: {name} ({duration:.1f}s)", flush=True)
        print(f"HEALTH RECORD START: {name}", flush=True)
        record(name, "success", duration)
        print(f"HEALTH RECORD OK: {name}", flush=True)
    except Exception as exc:
        duration = time.monotonic() - started
        failures.append(name)
        print(f"COLLECTOR FAILED: {name}: {type(exc).__name__}: {exc}", flush=True)
        print(f"HEALTH RECORD START: {name} (failed)", flush=True)
        record(name, "failed", duration, f"{type(exc).__name__}: {exc}")
        print(f"HEALTH RECORD OK: {name} (failed)", flush=True)

faulthandler.cancel_dump_traceback_later()

if failures:
    print("Collector run completed with failures: " + ", ".join(failures), flush=True)
    raise SystemExit(1)

print("All collector modules completed without uncaught errors.", flush=True)
