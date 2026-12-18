import faulthandler
import importlib
import os
import sys
import time
from urllib.parse import urlsplit

# Emit Python stack traces periodically if an import or collector stalls.
faulthandler.enable()
faulthandler.dump_traceback_later(180, repeat=True)

target = os.getenv("PCELL_COLLECTOR_TARGET", "preview").strip().lower()
if target == "preview":
    migration_env = "PCELL_PREVIEW_MIGRATION_DATABASE_URL"
    runtime_env = "PCELL_PREVIEW_DATABASE_URL"
elif target == "production":
    if os.getenv("PCELL_PRODUCTION_COLLECTOR_ENABLED", "").strip().lower() != "true":
        print("FATAL: Production collector is not explicitly enabled; refusing to run.", flush=True)
        raise SystemExit(2)
    migration_env = "PCELL_PRODUCTION_MIGRATION_DATABASE_URL"
    runtime_env = "PCELL_PRODUCTION_DATABASE_URL"
else:
    print(f"FATAL: Unsupported PCELL_COLLECTOR_TARGET={target!r}; refusing to run.", flush=True)
    raise SystemExit(2)

migration_database_url = os.getenv(migration_env, "").strip()
runtime_database_url = os.getenv(runtime_env, "").strip()
if not migration_database_url or not runtime_database_url:
    print(f"FATAL: Both {migration_env} and {runtime_env} are required; refusing to run.", flush=True)
    raise SystemExit(2)

# The migration and runtime roles must be distinct and point to the same database.
migration_parts = urlsplit(migration_database_url)
runtime_parts = urlsplit(runtime_database_url)
def _normalize_neon_host(host):
    # Neon pooled and direct endpoints for the same branch differ only by
    # the "-pooler" label immediately before the region.
    return (host or "").replace("-pooler.", ".")


if (
    not migration_parts.hostname
    or not runtime_parts.hostname
    or migration_parts.path != runtime_parts.path
    or _normalize_neon_host(migration_parts.hostname) != _normalize_neon_host(runtime_parts.hostname)
):
    print("FATAL: Migration and runtime connections must target the same Neon branch/database; refusing to run.", flush=True)
    raise SystemExit(2)
if migration_parts.username == runtime_parts.username:
    print("FATAL: Migration and runtime credentials must use distinct database roles; refusing to run.", flush=True)
    raise SystemExit(2)

if target == "preview":
    from connection_safety import validate_preview_runtime_url
    try:
        validate_preview_runtime_url(runtime_database_url)
    except ValueError as exc:
        print(f"FATAL: {exc}; refusing to run.", flush=True)
        raise SystemExit(2)

if target == "production":
    preview_database_url = os.getenv("PCELL_PREVIEW_DATABASE_URL", "").strip()
    preview_parts = urlsplit(preview_database_url)
    if not preview_parts.hostname:
        print("FATAL: Preview connection is required for Production/Preview isolation checks.", flush=True)
        raise SystemExit(2)
    if _normalize_neon_host(preview_parts.hostname) == _normalize_neon_host(runtime_parts.hostname):
        print("FATAL: Production credentials resolve to the Preview Neon branch; refusing to run.", flush=True)
        raise SystemExit(2)

# Keep the elevated credential scoped to migrations only.
os.environ["DATABASE_URL"] = migration_database_url
import psycopg2

print(f"Starting {target} migration DB connection (15-second timeout)...", flush=True)
with psycopg2.connect(migration_database_url, connect_timeout=15) as _diag_conn:
    with _diag_conn.cursor() as _diag_cur:
        _diag_cur.execute("SELECT current_database(), current_user")
        migration_identity = _diag_cur.fetchone()
        if migration_identity[0] != migration_parts.path.lstrip("/"):
            raise SystemExit("FATAL: Migration connection resolved to an unexpected database.")
        print(
            f"Migration DB identity: database={migration_identity[0]}, role={migration_identity[1]}",
            flush=True,
        )

import migrations
print("Starting database migrations...", flush=True)
migrations.run()
print("Database migrations completed.", flush=True)

# Validate that collector writes use a restricted role, never the migration owner.
with psycopg2.connect(runtime_database_url, connect_timeout=15) as _runtime_conn:
    with _runtime_conn.cursor() as _runtime_cur:
        _runtime_cur.execute("""
            SELECT current_database(), current_user,
                   r.rolsuper, r.rolcreatedb, r.rolcreaterole,
                   has_table_privilege(current_user, 'public.news_items', 'SELECT'),
                   has_table_privilege(current_user, 'public.news_items', 'INSERT'),
                   has_table_privilege(current_user, 'public.news_items', 'UPDATE'),
                   has_table_privilege(current_user, 'public.collector_runs', 'INSERT'),
                   has_table_privilege(current_user, 'public.provider_runs', 'SELECT'),
                   has_table_privilege(current_user, 'public.provider_runs', 'INSERT'),
                   has_table_privilege(current_user, 'public.intelligence_sources', 'SELECT'),
                   has_table_privilege(current_user, 'public.intelligence_sources', 'INSERT'),
                   has_table_privilege(current_user, 'public.intelligence_sources', 'UPDATE'),
                   has_table_privilege(current_user, 'public.daily_briefings', 'INSERT'),
                   has_table_privilege(current_user, 'public.daily_briefings', 'UPDATE'),
                   has_table_privilege(current_user, 'public.story_evidence_groups', 'INSERT'),
                   has_table_privilege(current_user, 'public.story_evidence_groups', 'DELETE'),
                   (SELECT COALESCE(bool_and(has_sequence_privilege(current_user, s.oid, 'USAGE')), true)
                    FROM pg_class s
                    JOIN pg_namespace n ON n.oid = s.relnamespace
                    WHERE n.nspname = 'public' AND s.relkind = 'S')
            FROM pg_roles r
            WHERE r.rolname = current_user
        """)
        runtime_identity = _runtime_cur.fetchone()
        if not runtime_identity or runtime_identity[0] != runtime_parts.path.lstrip("/"):
            raise SystemExit("FATAL: Runtime connection resolved to an unexpected database or role.")
        if any(runtime_identity[2:5]):
            raise SystemExit(
                "FATAL: Runtime database role has elevated privileges; use a restricted application role."
            )
        if not all(runtime_identity[5:]):
            raise SystemExit(
                "FATAL: Runtime role lacks required SELECT/INSERT/UPDATE, derived-evidence DELETE, "
                "or public sequence USAGE privileges for Production collectors."
            )
        print(
            f"Runtime DB identity: database={runtime_identity[0]}, role={runtime_identity[1]}, "
            "elevated_privileges=false",
            flush=True,
        )

# Switch to the restricted runtime role before importing or running collectors.
os.environ["DATABASE_URL"] = runtime_database_url
for key in (
    "PCELL_PREVIEW_MIGRATION_DATABASE_URL",
    "PCELL_PREVIEW_DATABASE_URL",
    "PCELL_PRODUCTION_MIGRATION_DATABASE_URL",
    "PCELL_PRODUCTION_DATABASE_URL",
):
    os.environ.pop(key, None)

module_names = (
    "clinicaltrials", "api_radar", "pubmed", "europepmc", "fda", "ema_article57", "openfda", "fda_recalls", "openfda_labels", "fda_purple_book", "health_canada", "health_canada_noc", "rss",
    "uspto", "epo_ops", "translate", "trial_monitor", "global_radar",
    "source_registry", "cordis", "research_funding", "story_verification", "entities", "editorial_queue",
    "industry_radar", "official_events", "video_radar", "funding_radar", "grants_gov", "euraxess_jobs", "eu_funding_tenders", "openalex_awards", "daily_briefing",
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
from common import reset_collector_metrics, collector_metrics
print("IMPORT OK: health and metrics", flush=True)
print(f"All {len(modules)} collector modules imported; starting {target} collection.", flush=True)

failures = []
for module in modules:
    name = module.__name__
    started = time.monotonic()
    reset_collector_metrics()
    print(f"COLLECTOR START: {name}", flush=True)
    try:
        module.run()
        duration = time.monotonic() - started
        metrics = collector_metrics()
        print(
            f"COLLECTOR OK: {name} ({duration:.1f}s); "
            f"seen={metrics['records_seen']}; inserted={metrics['records_inserted']}; "
            f"updated={metrics['records_updated']}",
            flush=True,
        )
        record(name, "success", duration, metrics=metrics)
    except Exception as exc:
        duration = time.monotonic() - started
        metrics = collector_metrics()
        failures.append(name)
        error = f"{type(exc).__name__}: {exc}"
        print(f"COLLECTOR FAILED: {name}: {error}", flush=True)
        record(name, "failed", duration, error, metrics=metrics)

faulthandler.cancel_dump_traceback_later()

if failures:
    print("Collector run completed with failures: " + ", ".join(failures), flush=True)
    raise SystemExit(1)

print(f"All {len(modules)} {target} collector modules completed without uncaught errors.", flush=True)
