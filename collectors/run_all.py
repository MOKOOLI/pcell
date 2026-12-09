import os
import sys
import time

# Fail fast: psycopg2 otherwise silently falls back to a local PostgreSQL socket.
if not os.getenv("DATABASE_URL", "").strip():
    print("FATAL: DATABASE_URL is missing. Add the GitHub Actions secret DATABASE_URL.")
    raise SystemExit(2)

import migrations
migrations.run()

import clinicaltrials, europepmc, fda, pubmed, rss, translate, uspto, trial_monitor, global_radar, daily_briefing, source_registry, story_verification, entities
from health import record

# Each provider is isolated: one failing source must not prevent the others from running.
modules = (clinicaltrials, pubmed, europepmc, fda, rss, uspto, translate, trial_monitor, global_radar, daily_briefing, source_registry, story_verification, entities)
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
