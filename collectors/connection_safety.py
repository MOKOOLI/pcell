from urllib.parse import urlsplit

# Neon endpoint for the official PCELL Preview branch (br-super-bread-bdaq0jih).
OFFICIAL_PREVIEW_HOST = "ep-withered-frog-bdt61ubq.c-8.us-east-2.aws.neon.tech"
OFFICIAL_PREVIEW_DATABASE = "neondb"
OFFICIAL_PREVIEW_RUNTIME_ROLE = "pcell_app_preview"


def normalize_neon_host(host):
    """Treat the pooled and direct endpoint for one Neon branch as equivalent."""
    return (host or "").replace("-pooler.", ".")


def validate_preview_runtime_url(connection_url):
    """Fail closed unless the runtime URL targets the official restricted Preview branch."""
    if not connection_url:
        raise ValueError("PCELL_PREVIEW_DATABASE_URL is missing")

    parsed = urlsplit(connection_url)
    if parsed.scheme not in ("postgres", "postgresql") or not parsed.hostname or not parsed.username:
        raise ValueError("PCELL_PREVIEW_DATABASE_URL is not a valid PostgreSQL URL")

    if normalize_neon_host(parsed.hostname) != OFFICIAL_PREVIEW_HOST:
        raise ValueError(
            "PCELL_PREVIEW_DATABASE_URL must target the official PCELL Preview Neon endpoint "
            f"{OFFICIAL_PREVIEW_HOST}"
        )
    if parsed.path != f"/{OFFICIAL_PREVIEW_DATABASE}":
        raise ValueError(
            f"PCELL_PREVIEW_DATABASE_URL must target database {OFFICIAL_PREVIEW_DATABASE}"
        )
    if parsed.username != OFFICIAL_PREVIEW_RUNTIME_ROLE:
        raise ValueError(
            f"PCELL_PREVIEW_DATABASE_URL must use the restricted {OFFICIAL_PREVIEW_RUNTIME_ROLE} role"
        )
    return parsed
