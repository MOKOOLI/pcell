"""Safe, bounded diagnostics for collector error messages.

This helper is intentionally conservative: it redacts common credential-bearing
patterns before a diagnostic is persisted or printed. It is not a substitute
for structured error categories or an allowlist of safe fields.
"""
import re
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit


_SECRET_KEY = re.compile(
    r"(?:^|[_-])(?:api[_-]?key|access[_-]?token|refresh[_-]?token|"
    r"token|password|passwd|secret|client[_-]?secret|authorization)(?:$|[_-])",
    re.IGNORECASE,
)
_URL = re.compile(r"https?://[^\s\"'<>]+", re.IGNORECASE)
_BEARER = re.compile(r"(?i)\bBearer\s+[A-Za-z0-9._~+/=-]+")
_ASSIGNMENT = re.compile(
    r"(?i)(?<![?&])\b(api[_-]?key|access[_-]?token|refresh[_-]?token|token|"
    r"password|passwd|secret|client[_-]?secret|authorization)\s*([=:])\s*"
    r'("[^"]*"|\'[^\']*\'|[^\s,;]+)'
)
_DSN = re.compile(
    r"(?i)\b(postgres(?:ql)?://)[^\s\"'<>]+"
)


def _redact_url(match):
    raw = match.group(0)
    try:
        parts = urlsplit(raw)
        host = parts.hostname or ""
        if not host:
            return "[REDACTED_URL]"
        if ":" in host and not host.startswith("["):
            host = f"[{host}]"
        if parts.port:
            host = f"{host}:{parts.port}"
        query = []
        for key, value in parse_qsl(parts.query, keep_blank_values=True):
            query.append((key, "[REDACTED]" if _SECRET_KEY.search(key) else value))
        return urlunsplit((parts.scheme, host, parts.path, urlencode(query), ""))
    except (TypeError, ValueError):
        return "[REDACTED_URL]"


def sanitize_error(value, max_length=500):
    """Redact common secrets and bound an untrusted diagnostic string."""
    if type(max_length) is not int or max_length < 1:
        raise ValueError("max_length must be a positive integer")
    if value is None:
        return None
    text = str(value)
    text = _DSN.sub(r"\1[REDACTED_DSN]", text)
    text = _URL.sub(_redact_url, text)
    text = _BEARER.sub("Bearer [REDACTED]", text)
    text = _ASSIGNMENT.sub(lambda m: f"{m.group(1)}{m.group(2)}[REDACTED]", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text[:max_length] or None
