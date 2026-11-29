"""Minimal persistent health history for scheduled collector modules."""
from common import conn

def record(module, status, duration_seconds, error=None):
    try:
        with conn() as c, c.cursor() as cur:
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
            """, (module, status, max(0, duration_seconds), (error or "")[:2000] or None))
    except Exception as exc:
        print(f"collector health: could not persist {module} status: {type(exc).__name__}: {exc}")
