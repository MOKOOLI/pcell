import os
import sys

# Fail fast: psycopg2 otherwise silently falls back to a local PostgreSQL socket.
if not os.getenv("DATABASE_URL", "").strip():
    print("FATAL: DATABASE_URL is missing. Add the GitHub Actions secret DATABASE_URL.")
    raise SystemExit(2)

import clinicaltrials, europepmc, fda, pubmed, rss, translate, uspto, trial_monitor

# Keep independent providers running, but never report a green workflow if a
# collector fails. USPTO itself remains optional when its API key is absent.
failures = []
for module in (clinicaltrials, pubmed, europepmc, fda, rss, uspto, translate, trial_monitor):
    try:
        module.run()
    except Exception as exc:
        failures.append(module.__name__)
        print(f"{module.__name__} failed: {type(exc).__name__}: {exc}")

if failures:
    print("Collector run completed with failures: " + ", ".join(failures))
    raise SystemExit(1)

print("All collector modules completed without uncaught errors.")
