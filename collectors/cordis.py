"""CORDIS Data Extraction Tool REST API collector for PCELL.

One bounded extraction is submitted at a time because CORDIS allows only one
running extraction per account. The personal API key is read only from the
CORDIS_API_KEY environment variable and is never printed.
"""
import hashlib
import io
import json
import os
import time
import zipfile
from pathlib import Path
from urllib.parse import quote, urlencode, urljoin, urlparse

import requests

from common import clean, save, source_host_tag
from provider_health import record_provider_run
from taxonomy import classify, is_direct_therapeutic_cgt_evidence, therapy_class_tags

BASE_URL = "https://cordis.europa.eu"
SUBMIT_URL = BASE_URL + "/api/dataextractions/getExtraction"
STATUS_URL = BASE_URL + "/api/dataextractions/getExtractionStatus"
SEARCH_QUERY = (
    "contenttype='project' AND (cell AND therapy OR gene AND therapy "
    "OR 'CAR-T' OR 'stem cell' OR 'regenerative medicine' "
    "OR 'advanced therapy' OR 'hematopoietic' OR 'AAV' OR 'CRISPR' "
    "OR 'genome editing' OR 'base editing' OR 'prime editing' "
    "OR 'lentiviral vector' OR 'gene replacement') "
    "AND contentUpdateDate>=2020-01-01"
)
POLL_SECONDS = 5
MAX_WAIT_SECONDS = 600
REQUEST_TIMEOUT = 45

USER_AGENT = "PCELL-Global-Cell-Gene-Therapy-Intelligence/1.0"

def _redact_secret(value, secret):
    """Redact a credential in both raw and URL-encoded error strings."""
    text = str(value)
    if secret:
        for candidate in (str(secret), quote(str(secret), safe="")):
            if candidate:
                text = text.replace(candidate, "[REDACTED]")
    return text


def _safe_error_detail(payload, secret=None):
    """Extract provider diagnostics from nested CORDIS errors without leaking credentials."""
    candidates = []
    message_keys = (
        "message", "error", "detail", "description", "error_description",
        "errorMessage", "errorCode", "reason", "statusMessage",
    )

    def visit(value, depth=0):
        if depth > 4:
            return
        if isinstance(value, str):
            if value.strip():
                candidates.append(value.strip())
            return
        if isinstance(value, dict):
            for key in message_keys:
                item = value.get(key)
                if isinstance(item, (str, int, float)) and str(item).strip():
                    candidates.append(str(item).strip())
            for key in ("payload", "data", "errors", "error", "result"):
                if key in value and isinstance(value[key], (dict, list)):
                    visit(value[key], depth + 1)
            return
        if isinstance(value, list):
            for item in value[:8]:
                visit(item, depth + 1)

    visit(payload)
    detail = " | ".join(dict.fromkeys(item for item in candidates if item))[:500]
    return _redact_secret(detail, secret)


def _get_json(session, url, params):
    # CORDIS expects percent-encoded spaces (%20), not plus signs.
    query = urlencode(params, quote_via=quote)
    try:
        response = session.get(
            url + "?" + query,
            timeout=REQUEST_TIMEOUT,
            headers={"Accept": "application/json", "User-Agent": USER_AGENT},
        )
    except requests.RequestException as exc:
        # requests exceptions can embed the full URL, including the API key.
        raise RuntimeError(
            "CORDIS API request failed: " + _redact_secret(exc, params.get("key"))
        ) from None
    try:
        response.raise_for_status()
    except requests.HTTPError:
        status_code = getattr(response, "status_code", "unknown")
        try:
            payload = response.json()
        except (ValueError, json.JSONDecodeError):
            payload = None
        detail = _safe_error_detail(payload, params.get("key"))
        message = f"CORDIS API request failed (HTTP {status_code})"
        raise RuntimeError(message + (f": {detail}" if detail else "")) from None
    try:
        payload = response.json()
    except (ValueError, json.JSONDecodeError):
        content_type = getattr(response, "headers", {}).get("Content-Type", "unknown")
        status_code = getattr(response, "status_code", "unknown")
        raise RuntimeError(
            f"CORDIS returned a non-JSON response (HTTP {status_code}, content-type {content_type})"
        ) from None
    status_value = payload.get("status") if isinstance(payload, dict) else None
    # The live CORDIS extraction API currently serializes success as the string
    # "true" (while older/test responses may use a JSON boolean). Accept only
    # explicit true representations; never treat arbitrary non-empty strings
    # such as "false" as success.
    status_ok = status_value is True or (
        isinstance(status_value, str) and status_value.strip().casefold() == "true"
    )
    if not status_ok:
        detail = _safe_error_detail(payload, params.get("key"))
        status_code = getattr(response, "status_code", "unknown")
        if not detail:
            # CORDIS can return HTTP 200 with status=false. Preserve a short,
            # redacted body excerpt so the next failed run explains the cause.
            body = _redact_secret(getattr(response, "text", ""), params.get("key"))
            detail = "response=" + body[:300].replace("\\n", " ").replace("\\r", " ")
        message = f"CORDIS API rejected request (HTTP {status_code})"
        status_value = payload.get("status") if isinstance(payload, dict) else type(payload).__name__
        raise RuntimeError(
            message + f"; status={status_value!r}"
            + (f"; {detail}" if detail else "")
        )
    return payload.get("payload") or {}


def _validate_extraction_url(value):
    """Accept only short-lived download URLs issued by the official CORDIS S3 host."""
    parsed = urlparse((value or "").strip())
    if (
        parsed.scheme != "https"
        or parsed.hostname != "s3.cordis.europa.eu"
        or parsed.username
        or parsed.password
        or not parsed.path.startswith("/det-")
        or not parsed.query
    ):
        raise ValueError("CORDIS extraction URL must be a signed HTTPS URL from s3.cordis.europa.eu")
    return value.strip()


def _read_local_extraction(value):
    """Read an explicitly configured archive located inside this repository."""
    repository_root = Path(__file__).resolve().parents[1]
    candidate = Path(value)
    if not candidate.is_absolute():
        candidate = repository_root / candidate
    try:
        path = candidate.resolve(strict=True)
        path.relative_to(repository_root)
    except (OSError, ValueError) as exc:
        raise ValueError("CORDIS_EXTRACTION_FILE must resolve to a file inside the repository") from exc
    if not path.is_file():
        raise ValueError("CORDIS_EXTRACTION_FILE is not a regular file")
    max_bytes = 512 * 1024 * 1024
    if path.stat().st_size <= 0 or path.stat().st_size > max_bytes:
        raise ValueError("CORDIS extraction archive must be between 1 byte and 512 MiB")
    raw = path.read_bytes()
    if not raw:
        raise ValueError("CORDIS extraction archive is empty")
    return raw, hashlib.sha256(raw).hexdigest()


def _is_extraction_quota_error(error):
    """Recognize CORDIS account-level extraction caps as a deferred condition."""
    message = str(error).casefold()
    return (
        "maximum number of possible extractions" in message
        or "wait for the oldest extractions to expire" in message
    )


def _submit(session, api_key, query=SEARCH_QUERY):
    payload = _get_json(session, SUBMIT_URL, {
        "query": query,
        "key": api_key,
        "outputFormat": "json",
        "archived": "false",
    })
    task_id = payload.get("taskID")
    if task_id is None:
        raise RuntimeError("CORDIS extraction response did not contain taskID")
    return task_id


def _wait_for_file(session, api_key, task_id, sleep=time.sleep, max_wait=MAX_WAIT_SECONDS):
    elapsed = 0
    while elapsed <= max_wait:
        status = _get_json(session, STATUS_URL, {"key": api_key, "taskId": task_id})
        uri = status.get("destinationFileUri")
        if uri:
            return urljoin(BASE_URL, uri)
        progress = str(status.get("progress") or "").casefold()
        if any(word in progress for word in ("failed", "error", "cancelled")):
            raise RuntimeError("CORDIS extraction ended without a result file")
        sleep(POLL_SECONDS)
        elapsed += POLL_SECONDS
    raise TimeoutError(f"CORDIS extraction task {task_id} timed out")


def _json_records(raw):
    """Read plain JSON or CORDIS's nested ZIP/JSON export layout."""
    # ZIP's local-file header is the four-byte PK signature. Keep this as
    # actual bytes (not a literal backslash sequence) before attempting UTF-8.
    if raw.startswith(b"PK\x03\x04"):
        records = []
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            names = sorted(
                name for name in archive.namelist()
                if name.casefold().endswith(".json")
                and not name.casefold().startswith("information/")
                and "/information/" not in name.casefold()
            )
            for name in names:
                try:
                    records.extend(_json_records(archive.read(name)))
                except (ValueError, UnicodeDecodeError, zipfile.BadZipFile):
                    continue
            if not records:
                nested_archives = [
                    name for name in archive.namelist()
                    if name.casefold().endswith(".zip")
                    and "json" in name.casefold()
                    and "information" not in name.casefold()
                ]
                for name in nested_archives:
                    try:
                        records.extend(_json_records(archive.read(name)))
                    except (ValueError, UnicodeDecodeError, zipfile.BadZipFile):
                        continue
        return records
    data = json.loads(raw.decode("utf-8-sig"))
    if isinstance(data, list):
        return [item for item in data if isinstance(item, dict)]
    if isinstance(data, dict):
        for key in ("results", "data", "projects", "records"):
            value = data.get(key)
            if isinstance(value, list):
                return [item for item in value if isinstance(item, dict)]
        return [data]
    return []


def _flatten_text(value):
    if value is None:
        return ""
    if isinstance(value, (str, int, float)):
        return clean(str(value))
    if isinstance(value, list):
        return " ".join(filter(None, (_flatten_text(item) for item in value)))
    if isinstance(value, dict):
        preferred = ("en", "eng", "title", "name", "description", "text")
        selected = [value[key] for key in preferred if key in value]
        return _flatten_text(selected if selected else list(value.values()))
    return ""


def _project_record(project):
    project_id = str(project.get("id") or project.get("rcn") or "").strip()
    title = _flatten_text(project.get("title") or project.get("acronym"))
    if not project_id or not title:
        return None

    relations = project.get("relations") or {}
    associations = relations.get("associations") or []
    organisations = []
    programmes = []
    for association in associations:
        if not isinstance(association, dict):
            continue
        kind = association.get("contenttype")
        if kind == "organization":
            organisations.append(_flatten_text(
                association.get("legalName") or association.get("name") or association.get("shortName")
            ))
        elif kind == "programme":
            programmes.append(_flatten_text(association.get("title") or association.get("code")))

    categories = project.get("categories") or []
    category_text = " ".join(_flatten_text(item) for item in categories)
    objective = _flatten_text(
        project.get("objective") or project.get("objectiveSummary")
        or project.get("abstract") or project.get("description")
    )
    context = " ".join((title, objective, category_text, " ".join(organisations)))
    normalized = context.casefold().replace("car t", "car-t")
    terms = (
        "cell therap", "gene therap", "car-t", "tcr-t", "nk cell",
        "stem cell", "hematopoietic", "haematopoietic", "mesenchymal",
        "induced pluripotent", "ipsc", "regenerative medicine",
        "advanced therapy", "atmp", "cellular therapy", "aav", "crispr",
        "genome editing", "gene editing", "base editing", "prime editing",
        "lentiviral vector", "adeno-associated virus", "gene replacement",
    )
    if not any(term in normalized for term in terms):
        return None

    acronym = _flatten_text(project.get("acronym"))
    status = _flatten_text(project.get("status"))
    start = _flatten_text(project.get("startDate"))
    end = _flatten_text(project.get("endDate"))
    updated = _flatten_text(project.get("contentUpdateDate"))
    contribution = _flatten_text(project.get("ecMaxContribution"))
    total_cost = _flatten_text(project.get("totalCost"))
    details = [
        f"CORDIS project ID: {project_id}",
        f"Acronym: {acronym}" if acronym else None,
        f"Status: {status}" if status else None,
        f"Start: {start}" if start else None,
        f"End: {end}" if end else None,
        f"EU contribution: {contribution}" if contribution else None,
        f"Total project cost: {total_cost}" if total_cost else None,
        f"Participating organisations: {'; '.join(filter(None, organisations[:20]))}" if organisations else None,
        f"Programmes: {'; '.join(filter(None, programmes[:10]))}" if programmes else None,
        objective or None,
        "Source: European Commission CORDIS project record.",
    ]
    # Broad CORDIS search terms are discovery-only. A project is admitted only
    # when its title/objective contains direct cell- or gene-therapy evidence.
    if not is_direct_therapeutic_cgt_evidence(context):
        return None

    signal = classify(context)
    tags = [
        "funding-radar", "eu-funded-research", "cell-gene-therapy",
        "source:cordis", "evidence-tier:primary", source_host_tag(
            f"https://cordis.europa.eu/project/id/{project_id}"
        ),
    ]
    if signal["relevant"]:
        tags += therapy_class_tags(signal["technologies"])
        tags += ["tech:" + name.lower().replace(" ", "-").replace("/", "-") for name in signal["technologies"]]
    if status:
        tags.append("cordis-status:" + status[:80].casefold().replace(" ", "-"))
    return {
        "title_en": (f"{acronym} — {title}" if acronym and acronym.casefold() not in title.casefold() else title)[:500],
        "summary_en": " · ".join(part for part in details if part)[:1500],
        "original_url": f"https://cordis.europa.eu/project/id/{project_id}",
        "source_name": "CORDIS · European Commission",
        "source_type": "industry_news",
        "published_at": updated or None,
        "company": None,
        "external_id": "CORDIS:" + project_id,
        "tags": tags,
        "source_confidence": "primary_registry",
    }


def _record_health(status, duration_seconds, records_seen=0, records_inserted=0, error=None):
    """Persist CORDIS provider telemetry without hiding the collection outcome."""
    try:
        record_provider_run(
            "CORDIS", status, duration_seconds, records_seen,
            records_inserted, error,
        )
    except Exception as exc:
        print(f"CORDIS telemetry warning: {type(exc).__name__}: {str(exc)[:200]}")


def run(session=requests, sleep=time.sleep):
    # Prefer an explicitly supplied official signed export URL, then a local
    # repository archive, and finally the authenticated CORDIS API workflow.
    # Signed URLs are secrets and are never logged.
    started = time.monotonic()
    extraction_url = os.getenv("CORDIS_EXTRACTION_URL", "").strip()
    extraction_file = os.getenv("CORDIS_EXTRACTION_FILE", "").strip()
    api_key = os.getenv("CORDIS_API_KEY", "").strip()
    raw = None
    if not extraction_url and not extraction_file and not api_key:
        print("cordis: skipped; configure CORDIS_EXTRACTION_URL, CORDIS_EXTRACTION_FILE or CORDIS_API_KEY")
        return
    try:
        if extraction_url:
            destination = _validate_extraction_url(extraction_url)
            print("cordis: downloading user-authorized CORDIS data extraction")
        elif extraction_file:
            raw, archive_sha256 = _read_local_extraction(extraction_file)
            print(f"cordis: reading repository archive (sha256={archive_sha256})")
        else:
            try:
                task_id = _submit(session, api_key)
            except RuntimeError as exc:
                if _is_extraction_quota_error(exc):
                    print("cordis: deferred; CORDIS extraction quota is full; retry after an existing extraction expires")
                    return
                raise
            print(f"cordis: extraction submitted (task {task_id}); waiting for completion")
            destination = _wait_for_file(session, api_key, task_id, sleep=sleep)

        if raw is None:
            response = session.get(
                destination, timeout=120,
                headers={"User-Agent": USER_AGENT},
            )
            response.raise_for_status()
            raw = response.content

        projects = _json_records(raw)
        records = [_project_record(project) for project in projects]
        records = [record for record in records if record]
        inserted = save(records)
        _record_health(
            "success", time.monotonic() - started,
            records_seen=len(projects), records_inserted=inserted,
        )
        print(
            f"cordis complete: {len(projects)} projects downloaded, "
            f"{len(records)} relevant cell/gene therapy projects, {inserted} inserted"
        )
        return inserted
    except Exception as exc:
        # Keep the actionable provider diagnostic, but never persist API keys
        # or short-lived signed extraction URLs in provider telemetry.
        diagnostic = _redact_secret(exc, api_key)
        if extraction_url:
            diagnostic = diagnostic.replace(extraction_url, "[REDACTED_SIGNED_URL]")
        safe_error = RuntimeError(f"{type(exc).__name__}: {diagnostic[:500]}")
        _record_health(
            "failed", time.monotonic() - started,
            error=str(safe_error),
        )
        # run_all.py prints uncaught exception messages to the Actions log;
        # re-raise only the sanitized diagnostic, never the original URL.
        raise safe_error from None


if __name__ == "__main__":
    run()
