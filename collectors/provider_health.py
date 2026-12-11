"""Per-provider health telemetry for external intelligence APIs."""
from common import conn
try:
    from .diagnostics import sanitize_error
except ImportError:  # direct script execution from collectors/ also needs to work
    from diagnostics import sanitize_error


def record_provider_run(provider, status, duration_seconds, records_seen=0,
                        records_inserted=0, error=None):
    """Persist one provider attempt without exposing credentials or response bodies."""
    if status not in ("success", "failed"):
        raise ValueError("status must be success or failed")
    duration_seconds = max(0, float(duration_seconds))
    records_seen = max(0, int(records_seen))
    records_inserted = max(0, int(records_inserted))
    with conn() as db, db.cursor() as cur:
        cur.execute("""
            CREATE TABLE IF NOT EXISTS provider_runs (
                id BIGSERIAL PRIMARY KEY,
                provider TEXT NOT NULL,
                status TEXT NOT NULL CHECK (status IN ('success','failed')),
                duration_seconds NUMERIC(10,2) NOT NULL DEFAULT 0,
                records_seen INTEGER NOT NULL DEFAULT 0,
                records_inserted INTEGER NOT NULL DEFAULT 0,
                error TEXT,
                finished_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )
        """)
        cur.execute("""
            INSERT INTO provider_runs
                (provider,status,duration_seconds,records_seen,records_inserted,error)
            VALUES (%s,%s,%s,%s,%s,%s)
        """, (
            str(provider)[:120], status, duration_seconds,
            records_seen, records_inserted,
            sanitize_error(error, max_length=500),
        ))
