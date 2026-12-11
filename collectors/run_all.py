import os
import sys
import time

# Fail fast: never allow a collector to fall back to a local PostgreSQL socket.
if not os.getenv("DATABASE_URL", "").strip():
    print("FATAL: DATABASE_URL is missing. Configure the isolated PCELL preview secret.")
    raise SystemExit(2)

import migrations
migrations.run()

import api_radar, clinicaltrials, europepmc, epo_ops, fda, pubmed, rss, translate, uspto, trial_monitor, global_radar, daily_briefing, source_registry, story_verification, entities, editorial_queue, industry_radar
from health import record
from diagnostics import sanitize_error


def record_health(module, status, duration_seconds, error=None):
    """Keep telemetry failure visible without masking the collector outcome."""
    try:
        record(module, status, duration_seconds, error)
    except Exception as exc:
        detail = sanitize_error(f"{type(exc).__name__}: {exc}", max_length=500)
        print(f"collector health telemetry unavailable for {module}: {detail or type(exc).__name__}")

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
        record_health(module.__name__, "success", time.monotonic() - started)
    except Exception as exc:
        duration = time.monotonic() - started
        failures.append(module.__name__)
        safe_detail = sanitize_error(f"{type(exc).__name__}: {exc}", max_length=500)
        print(f"{module.__name__} failed: {safe_detail or type(exc).__name__}")
        record_health(module.__name__, "failed", duration, f"{type(exc).__name__}: {exc}")

if failures:
    print("Collector run completed with failures: " + ", ".join(failures))
    raise SystemExit(1)

print("All collector modules completed without uncaught errors.")
