"""Per-provider health telemetry for external intelligence APIs."""
import math
import re

try:
    from .common import conn
except ImportError:  # Support collectors executed as standalone scripts.
    from common import conn


_SECRET_ASSIGNMENT = re.compile(
    r"""(?i)(\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|password|passwd|authorization)\b\s*[:=]\s*)(["']?)[^\s,;&"'\]]+"""
)
_BEARER_TOKEN = re.compile(r"(?i)\bBearer\s+[A-Za-z0-9._~+/-]+=*")
_URL_SECRET = re.compile(
    r"(?i)([?&](?:api[_-]?key|access[_-]?token|token|key|secret|password|signature)=)[^&#\s]+"
)


def sanitize_error(error, limit=1000):
    """Redact common credential patterns and remove control characters from errors."""
    if error is None:
        return None
    value = str(error)
    value = _BEARER_TOKEN.sub("Bearer [REDACTED]", value)
    value = _SECRET_ASSIGNMENT.sub(r"\1[REDACTED]", value)
    value = _URL_SECRET.sub(r"\1[REDACTED]", value)
    value = re.sub(r"[\r\n\t]+", " ", value)
    value = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", value)
    return value[:max(0, int(limit))] or None


def _safe_duration(value):
    try:
        number = float(value)
    except (TypeError, ValueError, OverflowError):
        return 0
    return round(max(0.0, number), 2) if math.isfinite(number) else 0


def _safe_count(value):
    try:
        number = int(value)
    except (TypeError, ValueError, OverflowError):
        return 0
    return max(0, number)


def record_provider_run(provider, status, duration_seconds, records_seen=0,
                        records_inserted=0, error=None):
    """Persist one provider attempt without retaining common credential patterns."""
    if status not in ("success", "failed"):
        raise ValueError("status must be success or failed")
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
            str(provider)[:120], status, _safe_duration(duration_seconds),
            _safe_count(records_seen), _safe_count(records_inserted),
            sanitize_error(error),
        ))
