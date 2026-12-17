import calendar
import time
from datetime import datetime, timezone
from urllib.parse import urlparse

import feedparser

from common import clean, conn, record_collector_metrics
from provider_health import record_provider_run
from taxonomy import classify


CHANNELS = [
    (
        "ASGCT",
        "https://www.youtube.com/feeds/videos.xml?channel_id=UCqBoSnKcP997h96ExhjKPbw",
    ),
    (
        "ISSCR",
        "https://www.youtube.com/feeds/videos.xml?channel_id=UC9ITtSxc8IyMiUVLh2NuD9w",
    ),
    (
        "ESGCT",
        "https://www.youtube.com/feeds/videos.xml?channel_id=UCqEZcFPv1nzdMzLWg7HXmtQ",
    ),
]
SYSTEM_REVIEWER = "PCELL automated video collector"


def _public_youtube_url(entry):
    video_id = clean(entry.get("yt_videoid"))
    if video_id:
        return f"https://www.youtube.com/watch?v={video_id}"
    raw = clean(entry.get("link"))
    if not raw:
        return None
    parsed = urlparse(raw)
    host = (parsed.hostname or "").lower()
    if host == "youtu.be":
        return raw
    if host in {"youtube.com", "www.youtube.com", "m.youtube.com"}:
        return raw
    return None


def build_video_record(entry, organizer, feed_url):
    title = clean(entry.get("title"))
    description = clean(entry.get("summary"))
    video_url = _public_youtube_url(entry)
    published = entry.get("published_parsed") or entry.get("updated_parsed")
    if not title or not video_url or not published:
        return None

    classification = classify(" ".join((title, description)))
    if not classification.get("relevant"):
        return None

    try:
        published_at = datetime.fromtimestamp(calendar.timegm(published), tz=timezone.utc)
    except (OverflowError, TypeError, ValueError):
        return None

    modalities = classification.get("technologies") or ["Cell & gene therapy"]
    if not description:
        description = f"Public recording published by the official {organizer} YouTube channel."

    return {
        "title": title[:500],
        "description": description[:4000],
        "organizer": organizer,
        "start_at": published_at,
        "timezone": "UTC",
        "event_format": "online",
        "modalities": modalities,
        "event_url": video_url,
        "recording_url": video_url,
        "status": "published",
        "registration_open": False,
        "reviewed_at": datetime.now(timezone.utc),
        "reviewed_by": SYSTEM_REVIEWER,
        "review_note": f"Public official-channel RSS ingestion; source feed: {feed_url}",
    }


def persist_video_records(records):
    inserted = 0
    updated = 0
    with conn() as connection, connection.cursor() as cur:
        for record in records:
            values = (
                record["title"],
                record["description"],
                record["organizer"],
                record["start_at"],
                record["timezone"],
                record["event_format"],
                record["modalities"],
                record["event_url"],
                record["recording_url"],
                record["status"],
                record["registration_open"],
                record["reviewed_at"],
                record["reviewed_by"],
                record["review_note"],
            )
            cur.execute(
                """
                INSERT INTO pcell_events (
                    title, description, organizer, start_at, timezone, event_format,
                    modalities, event_url, recording_url, status, registration_open,
                    reviewed_at, reviewed_by, review_note
                )
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                ON CONFLICT DO NOTHING
                """,
                values,
            )
            if cur.rowcount:
                inserted += 1
                continue

            cur.execute(
                """
                UPDATE pcell_events
                SET title=%s, description=%s, organizer=%s, start_at=%s,
                    timezone=%s, event_format=%s, modalities=%s,
                    recording_url=%s, registration_open=FALSE,
                    reviewed_at=%s, reviewed_by=%s, review_note=%s,
                    updated_at=now()
                WHERE lower(event_url)=lower(%s)
                  AND reviewed_by=%s
                  AND status='published'
                """,
                (
                    record["title"],
                    record["description"],
                    record["organizer"],
                    record["start_at"],
                    record["timezone"],
                    record["event_format"],
                    record["modalities"],
                    record["recording_url"],
                    record["reviewed_at"],
                    record["reviewed_by"],
                    record["review_note"],
                    record["event_url"],
                    SYSTEM_REVIEWER,
                ),
            )
            updated += cur.rowcount
    return inserted, updated


def run():
    total_seen = 0
    total_inserted = 0
    total_updated = 0
    failed = []

    for organizer, feed_url in CHANNELS:
        started = time.monotonic()
        seen = 0
        try:
            feed = feedparser.parse(feed_url)
            status = getattr(feed, "status", None)
            if status is not None and int(status) >= 400:
                raise ValueError(f"YouTube RSS returned HTTP {status}")
            if feed.bozo and not feed.entries:
                detail = str(getattr(feed, "bozo_exception", "invalid Atom response"))[:180]
                raise ValueError(f"YouTube Atom parsing failed: {detail}")

            seen = len(feed.entries)
            records = []
            for entry in feed.entries[:50]:
                record = build_video_record(entry, organizer, feed_url)
                if record:
                    records.append(record)

            inserted, updated = persist_video_records(records)
            duration = time.monotonic() - started
            record_provider_run(
                f"YouTube — {organizer}",
                "success",
                duration,
                seen,
                inserted,
            )
            total_seen += seen
            total_inserted += inserted
            total_updated += updated
            print(
                f"YouTube — {organizer}: {inserted} inserted, "
                f"{updated} updated from {seen} feed entries"
            )
            if feed.bozo:
                print(f"YouTube — {organizer}: parser warning with usable entries")
        except Exception as error:
            failed.append(organizer)
            message = f"{type(error).__name__}: {str(error)[:250]}"
            print(f"YouTube — {organizer} unavailable: {message}")
            record_provider_run(
                f"YouTube — {organizer}",
                "failed",
                time.monotonic() - started,
                seen,
                0,
                message,
            )

    record_collector_metrics(
        records_seen=total_seen,
        records_inserted=total_inserted,
        records_updated=total_updated,
    )
    print(
        f"video_radar total: {total_inserted} inserted, {total_updated} updated; "
        f"failed feeds: {len(failed)}/{len(CHANNELS)}"
    )
    if len(failed) == len(CHANNELS):
        raise RuntimeError("All official YouTube video feeds failed")
