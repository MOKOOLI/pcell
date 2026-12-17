"""Persistent health history and per-module ingestion metrics."""
from common import conn


def record(module, status, duration_seconds, error=None, metrics=None):
    metrics = metrics or {}
    try:
        with conn() as c, c.cursor() as cur:
            cur.execute("""
                INSERT INTO collector_runs(
                    module, status, duration_seconds, error,
                    records_seen, records_inserted, records_updated
                )
                VALUES (%s,%s,%s,%s,%s,%s,%s)
            """, (
                module,
                status,
                max(0, duration_seconds),
                (error or "")[:2000] or None,
                max(0, int(metrics.get("records_seen", 0) or 0)),
                max(0, int(metrics.get("records_inserted", 0) or 0)),
                max(0, int(metrics.get("records_updated", 0) or 0)),
            ))
    except Exception as exc:
        print(f"collector health: could not persist {module} status: {type(exc).__name__}: {exc}")
