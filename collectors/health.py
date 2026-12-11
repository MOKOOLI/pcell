"""Minimal persistent health history for scheduled collector modules."""
from common import conn
try:
    from .diagnostics import sanitize_error
except ImportError:  # direct script execution from collectors/ also needs to work
    from diagnostics import sanitize_error


def record(module, status, duration_seconds, error=None):
    """Persist collector status; surface persistence failures to the runner."""
    if status not in ("success", "failed"):
        raise ValueError("status must be success or failed")
    duration_seconds = max(0, float(duration_seconds))
    safe_error = sanitize_error(error, max_length=500)
    with conn() as db, db.cursor() as cur:
        cur.execute("""
            CREATE TABLE IF NOT EXISTS collector_runs (
                id BIGSERIAL PRIMARY KEY,
                module TEXT NOT NULL,
                status TEXT NOT NULL CHECK (status IN ('success','failed')),
                duration_seconds NUMERIC(10,2) NOT NULL DEFAULT 0,
                error TEXT,
                finished_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )
        """)
        cur.execute("""
            INSERT INTO collector_runs(module,status,duration_seconds,error)
            VALUES (%s,%s,%s,%s)
        """, (str(module)[:120], status, duration_seconds, safe_error))
