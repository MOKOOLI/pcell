"""Free, source-attributed EURAXESS research-job RSS discovery for PCELL.

The feed is a discovery source, not an application API. Every imported item is
kept in pending_review until an editor checks the full employer listing,
eligibility and deadline. No listing is auto-published.
"""
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
import time
import xml.etree.ElementTree as ET
from urllib.parse import urlparse

import requests

from common import conn
from provider_health import record_provider_run
from taxonomy import classify, is_cgt_direct_evidence

FEED_URL = "https://euraxess.ec.europa.eu/job-feed"
USER_AGENT = "PCELL-Global-Cell-Gene-Therapy-Intelligence/1.0 (EURAXESS job discovery)"
REQUEST_TIMEOUT = 30
MAX_FEED_ITEMS = 100


def _local_name(tag):
    return str(tag).rsplit("}", 1)[-1].split(":")[-1].casefold()


def _child_text(node, *names):
    wanted = {name.casefold() for name in names}
    for child in list(node):
        if _local_name(child.tag) in wanted and child.text:
            return child.text.strip()
    return ""


def _parse_published(value):
    if not value:
        return None
    try:
        parsed = parsedate_to_datetime(value)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed.astimezone(timezone.utc)
    except (TypeError, ValueError, OverflowError):
        return None


def _parse_feed(xml_text):
    root = ET.fromstring(xml_text)
    items = [node for node in root.iter() if _local_name(node.tag) == "item"]
    return items[:MAX_FEED_ITEMS]


def _item_record(item, now=None):
    title = _child_text(item, "title")
    description = _child_text(item, "description")
    link = _child_text(item, "link")
    guid = _child_text(item, "guid")
    organization = _child_text(item, "creator", "author")
    pub_date = _parse_published(_child_text(item, "pubDate", "published", "date"))

    parsed_url = urlparse(link)
    if parsed_url.scheme != "https" or parsed_url.hostname not in {
        "euraxess.ec.europa.eu", "www.euraxess.ec.europa.eu"
    } or parsed_url.username or parsed_url.password:
        return None
    if not title or len(title) < 8 or not description or len(description) < 20:
        return None

    searchable = " ".join((title, description))
    if not is_cgt_direct_evidence(searchable):
        return None

    signal = classify(searchable)
    lowered = searchable.casefold()
    if "postdoc" in lowered or "post-doctor" in lowered or "postdoctoral" in lowered:
        opportunity_type = "postdoc"
    elif "phd" in lowered or "doctoral" in lowered or "doctorate" in lowered:
        opportunity_type = "phd"
    elif "intern" in lowered or "trainee" in lowered:
        opportunity_type = "internship"
    else:
        opportunity_type = "job"

    identifier = guid or parsed_url.path.rstrip("/").split("/")[-1]
    if not identifier:
        return None
    posted_text = pub_date.isoformat() if pub_date else "not supplied by feed"
    summary = (
        description[:4200].strip()
        + f" Employer/host: {organization}." if organization else description[:4200].strip()
    )
    summary += (
        f" Feed publication date: {posted_text}. "
        "The RSS feed does not provide a verified application deadline or complete eligibility criteria; "
        "check the full original listing before applying."
    )
    modalities = [name for name in (signal.get("technologies") or []) if name != "Organoid"][:12]
    return {
        "opportunity_type": opportunity_type,
        "title": title[:240],
        "summary": summary[:5000],
        "modalities": modalities,
        "organization": organization[:200] if organization else "EURAXESS-listed employer",
        "country": None,
        "remote": False,
        "funding_amount": None,
        "funding_currency": None,
        "deadline": None,
        "source_url": link,
        "application_url": link,
        "source_key": "euraxess_jobs",
        "external_id": "EURAXESS:" + str(identifier)[:220],
        "source_attribution": (
            "Source: official EURAXESS Jobs RSS feed. PCELL filtered the title and feed description "
            "for direct cell/gene-therapy evidence. Deadline and eligibility are not inferred from RSS; "
            "editorial verification against the full employer listing is required."
        ),
    }


def _upsert_opportunities(records):
    if not records:
        return 0
    statement = """
      INSERT INTO pcell_opportunities (
        opportunity_type,title,summary,modalities,organization,country,remote,
        funding_amount,funding_currency,deadline,source_url,application_url,
        source_key,external_id,source_attribution,status
      ) VALUES (
        %(opportunity_type)s,%(title)s,%(summary)s,%(modalities)s,%(organization)s,%(country)s,%(remote)s,
        %(funding_amount)s,%(funding_currency)s,%(deadline)s,%(source_url)s,%(application_url)s,
        %(source_key)s,%(external_id)s,%(source_attribution)s,'pending_review'
      )
      ON CONFLICT (source_key,external_id)
      WHERE source_key IS NOT NULL AND external_id IS NOT NULL
      DO UPDATE SET
        opportunity_type=EXCLUDED.opportunity_type,
        title=EXCLUDED.title, summary=EXCLUDED.summary, modalities=EXCLUDED.modalities,
        organization=EXCLUDED.organization, source_url=EXCLUDED.source_url,
        application_url=EXCLUDED.application_url, source_attribution=EXCLUDED.source_attribution,
        updated_at=now()
      WHERE pcell_opportunities.status = 'pending_review'
        AND (pcell_opportunities.opportunity_type, pcell_opportunities.title,
             pcell_opportunities.summary, pcell_opportunities.organization,
             pcell_opportunities.source_url)
          IS DISTINCT FROM
              (EXCLUDED.opportunity_type, EXCLUDED.title, EXCLUDED.summary,
               EXCLUDED.organization, EXCLUDED.source_url)
      RETURNING (xmax = 0)
    """
    inserted = 0
    with conn() as db, db.cursor() as cur:
        for record in records:
            cur.execute(statement, record)
            outcome = cur.fetchone()
            if outcome and outcome[0]:
                inserted += 1
    return inserted


def _fetch_feed(session, sleep=time.sleep):
    last_error = None
    for attempt in range(3):
        try:
            response = session.get(
                FEED_URL,
                headers={"User-Agent": USER_AGENT, "Accept": "application/rss+xml, application/xml, text/xml"},
                timeout=REQUEST_TIMEOUT,
            )
            if response.status_code in (429, 500, 502, 503, 504) and attempt < 2:
                sleep(2 ** attempt)
                continue
            response.raise_for_status()
            return response.text
        except requests.RequestException as exc:
            last_error = exc
            if attempt == 2:
                raise
            sleep(2 ** attempt)
    raise last_error


def run(session=requests, sleep=time.sleep):
    started = time.monotonic()
    try:
        items = _parse_feed(_fetch_feed(session, sleep=sleep))
        records = [record for record in (_item_record(item) for item in items) if record]
        inserted = _upsert_opportunities(records)
        record_provider_run(
            "EURAXESS Jobs RSS", "success", time.monotonic() - started,
            records_seen=len(items), records_inserted=inserted,
        )
        print(
            f"euraxess_jobs: {len(items)} feed items checked, {len(records)} CGT-relevant "
            f"review candidates, {inserted} new opportunities (all pending_review)"
        )
        return {"seen": len(items), "candidates": len(records), "inserted": inserted}
    except Exception as exc:
        record_provider_run(
            "EURAXESS Jobs RSS", "failed", time.monotonic() - started,
            error=f"{type(exc).__name__}: {str(exc)[:900]}",
        )
        raise


if __name__ == "__main__":
    run()
