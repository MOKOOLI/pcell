"""Discover events directly from official cell/gene-therapy society calendars.

Only links hosted on the organizer's own domain are indexed. A calendar listing is
primary-source evidence that an organizer lists an event, not proof that the event
will proceed or that dates/registration details have not changed.
"""
from html.parser import HTMLParser
from html import unescape as html_unescape
import json
import re
import time
from datetime import datetime
from urllib.parse import urljoin, urlparse

import requests

from common import clean, save, source_evidence_tier, source_host_tag
from provider_health import record_provider_run

USER_AGENT = "PCELL-Global-Intelligence/1.2 (official event calendar discovery)"
EVENT_TERMS = (
    "conference", "congress", "symposium", "meeting", "webinar",
    "workshop", "summit", "annual meeting", "annual congress",
)

CALENDARS = [
    {
        "key": "asgct-events",
        "name": "American Society of Gene & Cell Therapy (ASGCT)",
        "url": "https://www.asgct.org/events",
        "host": "asgct.org",
    },
    {
        "key": "isct-events",
        "name": "International Society for Cell & Gene Therapy (ISCT)",
        "url": "https://www.isctglobal.org/education/upcoming-events1",
        "host": "isctglobal.org",
    },
    {
        "key": "esgct-events",
        "name": "European Society of Gene and Cell Therapy (ESGCT)",
        "url": "https://www.esgct.eu/",
        "host": "esgct.eu",
    },
    {
        "key": "isscr-events",
        "name": "International Society for Stem Cell Research (ISSCR)",
        "url": "https://www.isscr.org/upcoming-events",
        "host": "isscr.org",
    },
    {
        "key": "ebmt-events",
        "name": "European Society for Blood and Marrow Transplantation (EBMT)",
        "url": "https://www.ebmt.org/events",
        "host": "ebmt.org",
    },
    {
        "key": "bio-events",
        "name": "BIO International",
        "url": "https://www.bio.org/events",
        "host": "bio.org",
    },
]


class CalendarLinkParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
        self._anchor = None
        self._text = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "a":
            href = dict(attrs).get("href")
            if href:
                self._anchor = href
                self._text = []

    def handle_data(self, data):
        if self._anchor is not None:
            self._text.append(data)

    def handle_endtag(self, tag):
        if tag.lower() == "a" and self._anchor is not None:
            title = clean(" ".join(self._text))
            if title:
                self.links.append((self._anchor, title))
            self._anchor = None
            self._text = []


def _is_official_link(url, host):
    try:
        parsed = urlparse(url)
        hostname = (parsed.hostname or "").lower().removeprefix("www.")
        return (
            parsed.scheme in ("http", "https")
            and (hostname == host or hostname.endswith("." + host))
            and not parsed.username and not parsed.password
        )
    except ValueError:
        return False


def _nearest_iso_event_date(snippet, anchor_offset):
    """Read machine-readable event dates near an official calendar link."""
    patterns = (
        r'(?:datetime|data-start-date)\s*=\s*["\'](20\d{2}-\d{2}-\d{2})',
        r'"startDate"\s*:\s*"?(20\d{2}-\d{2}-\d{2})',
    )
    matches = []
    for pattern in patterns:
        matches.extend(re.finditer(pattern, snippet or "", re.I))
    if not matches:
        return None
    nearest = min(matches, key=lambda match: abs(match.start() - anchor_offset))
    try:
        return datetime.strptime(nearest.group(1), "%Y-%m-%d").date()
    except ValueError:
        return None



def _json_ld_event_dates(html_content):
    """Extract Event start dates from JSON-LD anywhere on the calendar page.

    Calendar pages often place JSON-LD in the document head, far outside the
    short card snippet around each event link. Match by canonical event URL,
    falling back to an exact title only when JSON-LD has no URL.
    """
    events = []

    def walk(value):
        if isinstance(value, list):
            for child in value:
                yield from walk(child)
        elif isinstance(value, dict):
            event_type = value.get("@type", [])
            if isinstance(event_type, str):
                event_type = [event_type]
            if any(str(kind).casefold().endswith("event") for kind in event_type):
                yield value
            for child in value.values():
                if isinstance(child, (dict, list)):
                    yield from walk(child)

    pattern = re.compile(
        r'<script\b[^>]*type\s*=\s*["\']application/ld\+json["\'][^>]*>(.*?)</script\s*>',
        re.I | re.S,
    )
    for match in pattern.finditer(html_content or ""):
        try:
            payload = json.loads(html_unescape(match.group(1)).strip())
        except (TypeError, ValueError):
            continue
        for item in walk(payload):
            raw_date = item.get("startDate") or item.get("start_date")
            if not raw_date:
                continue
            try:
                event_date = datetime.strptime(str(raw_date)[:10], "%Y-%m-%d").date()
            except ValueError:
                continue
            event_url = item.get("url") or item.get("@id")
            if isinstance(event_url, dict):
                event_url = event_url.get("@id") or event_url.get("url")
            events.append({
                "title": clean(str(item.get("name") or "")),
                "url": str(event_url).strip() if event_url else None,
                "date": event_date,
            })
    return events


def _structured_event_date(events, url, title, calendar):
    target = urlparse(url)
    target_url = target._replace(query="", fragment="").geturl().rstrip("/")
    for event in events:
        event_url = event.get("url")
        if event_url:
            parsed = urlparse(urljoin(calendar["url"], event_url))
            candidate = parsed._replace(query="", fragment="").geturl().rstrip("/")
            matches = candidate == target_url
        elif event.get("title"):
            matches = event["title"].casefold() == title.casefold()
        else:
            # A single anonymous Event object is unambiguous on this page.
            matches = len(events) == 1
        if matches:
            return event["date"]
    return None

def parse_calendar_html(html_content, calendar):
    """Parse organizer HTML without shadowing the imported html utility module."""
    parser = CalendarLinkParser()
    parser.feed(html_content or "")
    records = []
    seen = set()
    structured_events = _json_ld_event_dates(html_content)
    for href, title in parser.links:
        url = urljoin(calendar["url"], href)
        if not _is_official_link(url, calendar["host"]):
            continue
        if url.rstrip("/") == calendar["url"].rstrip("/"):
            continue
        if not any(term in title.casefold() for term in EVENT_TERMS):
            continue
        if url in seen:
            continue
        seen.add(url)
        # Capture nearby card text so dates and venues shown beside a title are
        # retained without treating the page's crawl time as the event date.
        position = (html_content or "").find(href)
        snippet = (html_content or "")[max(0, position - 350):position + 900] if position >= 0 else ""
        context = clean(html_unescape(snippet))
        context = context.replace(title, " ").strip()
        # Search the original card snippet, including the anchor title. The
        # display context intentionally removes the title below, but many
        # official calendars put the only event date directly in that title.
        date_search_text = clean(html_unescape(snippet))
        date_match = re.search(
            r"\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|"
            r"Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|"
            r"Dec(?:ember)?)\s+(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?"
            r"(?:,?\s*(20\d{2}))?\b",
            date_search_text,
            re.I,
        )
        tags = [
            "industry-radar",
            "event-type:conference",
            "event-class:conference",
            "event:official-event-calendar",
            "discovery-source:official-calendar",
            "calendar-owner:" + calendar["key"],
            "evidence-tier:" + source_evidence_tier(url, "industry_news", calendar["name"]),
            source_host_tag(url),
        ]
        if date_match and date_match.group(4):
            try:
                date_text = f"{date_match.group(1)} {date_match.group(2)} {date_match.group(4)}"
                try:
                    event_date = datetime.strptime(date_text, "%b %d %Y").date()
                except ValueError:
                    event_date = datetime.strptime(date_text, "%B %d %Y").date()
                tags.append("event-date:" + event_date.isoformat())
            except ValueError:
                pass
        if not any(tag.startswith("event-date:") for tag in tags):
            machine_date = _structured_event_date(structured_events, url, title, calendar)
            if not machine_date:
                # Do not let an unrelated JSON-LD Event elsewhere in the card
                # masquerade as the date for this anchor.
                local_snippet = re.sub(
                    r'<script\b[^>]*type\s*=\s*["\']application/ld\+json["\'][^>]*>.*?</script\s*>',
                    "",
                    snippet,
                    flags=re.I | re.S,
                )
                machine_date = _nearest_iso_event_date(local_snippet, min(350, position) if position >= 0 else 0)
            if machine_date:
                tags.append("event-date:" + machine_date.isoformat())
        detail_text = ("Calendar details as displayed: " + context[:420] + ". ") if context else ""
        records.append({
            "title_en": title[:500],
            "summary_en": (
                "Listed on the official event calendar of "
                + calendar["name"]
                + ". " + detail_text
                + "Follow the organizer's event page for current dates, venue, "
                  "registration and abstract deadlines."
            ),
            "original_url": url,
            "source_name": calendar["name"],
            "source_type": "industry_news",
            "published_at": None,
            "tags": tags,
            "source_confidence": "official_calendar_listing",
        })
    return records


def collect_calendar(calendar, session=requests):
    response = session.get(
        calendar["url"], timeout=25,
        headers={"User-Agent": USER_AGENT, "Accept": "text/html"},
    )
    response.raise_for_status()
    return parse_calendar_html(response.text, calendar)


def run():
    seen = saved = failures = 0
    for calendar in CALENDARS:
        started = time.monotonic()
        records_seen = records_saved = 0
        try:
            records = collect_calendar(calendar)
            records_seen = len(records)
            # Refresh existing official listings so newly parsed dates and metadata
            # are added to their current records instead of being ignored as duplicates.
            records_saved = save(records, update_existing=True)
            seen += records_seen
            saved += records_saved
            try:
                record_provider_run(
                    f"Official events — {calendar['name']}", "success",
                    time.monotonic() - started, records_seen, records_saved,
                )
            except Exception as telemetry_error:
                print(f"official_events/{calendar['key']} health telemetry failed: {type(telemetry_error).__name__}")
            print(
                f"official_events/{calendar['key']}: "
                f"{records_saved} inserted/refreshed from {records_seen} official listings"
            )
        except Exception as exc:
            failures += 1
            message = f"{type(exc).__name__}: {str(exc)[:250]}"
            try:
                record_provider_run(
                    f"Official events — {calendar['name']}", "failed",
                    time.monotonic() - started, records_seen, records_saved, message,
                )
            except Exception as telemetry_error:
                print(f"official_events/{calendar['key']} health telemetry failed: {type(telemetry_error).__name__}")
            print(f"official_events/{calendar['key']} failed: {message}")
    print(
        f"official event radar complete: {saved} inserted/refreshed / {seen} candidates; "
        f"failed calendars {failures}/{len(CALENDARS)}"
    )
    if failures == len(CALENDARS):
        raise RuntimeError("all official event calendar sources failed")


if __name__ == "__main__":
    run()
