import feedparser, time, re
from datetime import datetime
from common import save, clean, relevant, story_candidate_tag, source_evidence_tier, source_host_tag
from taxonomy import classify_events
from provider_health import record_provider_run

GN = "https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q="
FEEDS = [
  ("bioRxiv", "https://connect.biorxiv.org/biorxiv_xml.php?subject=cell_biology", "preprint", None, True),
  ("medRxiv", "https://connect.medrxiv.org/medrxiv_xml.php?subject=all", "preprint", None, True),
  ("Nature News", "https://www.nature.com/nature.rss", "news", None, True),
  ("Cell therapy news", GN + '"CAR-T"+OR+"cell therapy"+when:3d', "news", None, False),
  ("Google News — Iran Cell & Gene Therapy", "https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q=(Iran+OR+Iranian)+(%22cell+therapy%22+OR+%22stem+cell%22+OR+%22CAR-T%22+OR+%22gene+therapy%22+OR+%22regenerative+medicine%22)", "news", None, False),
  ("Kian Immune Cell", GN + '%22Kian Immune Cell%22+OR+Nikcell+when:30d', "company", "Kian Immune Cell", False),
  ("Middle East Gene Therapy Company", GN + '%22Middle East Gene Therapy%22+OR+MEGCT+when:30d', "company", "Middle East Gene Therapy Company", False),
  ("Taskin Bioregeneration", GN + '%22Taskin Bioregeneration%22+OR+Taskin+CAR-T+when:30d', "company", "Taskin Bioregeneration", False),
  ("Sinacell", GN + 'Sinacell+OR+%22Cell-Amniosin%22+when:30d', "company", "Sinacell", False),
  ("Royan Institute — Cell & Gene Research", GN + '%22Royan Institute%22+(stem+cell+OR+cell+therapy+OR+gene+therapy)+when:30d', "research", None, False),
  ("INSF — Biotechnology & Stem Cell Funding", GN + 'site:insf.org/fa+(زیست+فناوری+OR+سلول+بنیادی+OR+زیست+پزشکی)+فراخوان+when:30d', "news", None, False),
  ("Patent monitoring news", GN + '"cell therapy"+patent+when:14d', "news", None, False),
  ("CRISPR Therapeutics", GN + '"CRISPR Therapeutics"+when:7d', "company", "CRISPR Therapeutics", False),
  ("NV Therapeutics", GN + '"NV Therapeutics"+hemophilia+when:30d', "company", "NV Therapeutics", False),
  ("Intellia Therapeutics", GN + '"Intellia Therapeutics"+when:7d', "company", "Intellia Therapeutics", False),
  ("Kite / Gilead", GN + '"Kite Pharma"+when:7d', "company", "Kite / Gilead", False),
  ("Bluebird Bio", GN + '"bluebird bio"+when:7d', "company", "bluebird bio", False),
  ("Novartis", GN + 'Novartis+"CAR-T"+when:7d', "company", "Novartis", False),
  ("Bristol Myers Squibb", GN + '"Bristol Myers"+"cell therapy"+when:7d', "company", "Bristol Myers Squibb", False),
  ("Adaptimmune", GN + 'Adaptimmune+when:7d', "company", "Adaptimmune", False),
  ("Iovance Biotherapeutics", GN + '"Iovance"+TIL+therapy+when:7d', "company", "Iovance Biotherapeutics", False),
  ("Autolus Therapeutics", GN + '"Autolus"+CAR-T+when:7d', "company", "Autolus Therapeutics", False),
  ("Legend Biotech", GN + '"Legend Biotech"+CAR-T+when:7d', "company", "Legend Biotech", False),
  ("Arcellx", GN + 'Arcellx+cell+therapy+when:7d', "company", "Arcellx", False),
  ("Allogene Therapeutics", GN + '"Allogene Therapeutics"+when:7d', "company", "Allogene Therapeutics", False),
  ("Cellectis", GN + 'Cellectis+cell+therapy+when:7d', "company", "Cellectis", False),
  ("Fate Therapeutics", GN + '"Fate Therapeutics"+when:7d', "company", "Fate Therapeutics", False),
  ("Nkarta", GN + 'Nkarta+NK+cell+when:7d', "company", "Nkarta", False),
  ("Mesoblast", GN + 'Mesoblast+stem+cell+when:7d', "company", "Mesoblast", False),
  ("Sana Biotechnology", GN + '"Sana Biotechnology"+cell+when:7d', "company", "Sana Biotechnology", False),
  ("Century Therapeutics", GN + '"Century Therapeutics"+cell+when:7d', "company", "Century Therapeutics", False),
  ("Cargo Therapeutics", GN + '"Cargo Therapeutics"+cell+when:7d', "company", "Cargo Therapeutics", False),
  ("Orca Bio", GN + '"Orca Bio"+cell+therapy+when:7d', "company", "Orca Bio", False),
  ("Regeneron", GN + 'Regeneron+cell+therapy+when:7d', "company", "Regeneron", False),
]

COMPANY_ALIASES = {
    "kian immune cell": ("Kian Immune Cell", "Nikcell"),
    "middle east gene therapy company": ("Middle East Gene Therapy Company", "Middle East Gene Therapy", "MEGCT"),
    "taskin bioregeneration": ("Taskin Bioregeneration", "Taskin"),
    "sinacell": ("Sinacell", "Cell-Amniosin"),
    "kite / gilead": ("Kite Pharma", "Kite", "Gilead"),
    "bristol myers squibb": ("Bristol Myers Squibb", "BMS"),
    "iovance biotherapeutics": ("Iovance",),
    "autolus therapeutics": ("Autolus",),
    "allogene therapeutics": ("Allogene",),
    "fate therapeutics": ("Fate Therapeutics", "Fate"),
    "sana biotechnology": ("Sana Biotechnology", "Sana"),
    "century therapeutics": ("Century Therapeutics", "Century"),
    "cargo therapeutics": ("Cargo Therapeutics", "Cargo"),
}


def _matches_company(company, title, summary=""):
    """Reject Google News spillover that is not actually about the monitored company."""
    if not company:
        return False
    value = f"{title or ''} {summary or ''}"
    aliases = COMPANY_ALIASES.get(str(company).casefold(), (str(company),))
    return any(
        re.search(rf"(?<![A-Za-z0-9]){re.escape(alias)}(?![A-Za-z0-9])", value, re.I)
        for alias in aliases if alias
    )


def _company_event_tags(value):
    """Add conservative, queryable deal tags to verified company-feed matches."""
    tags = []
    for event_type in classify_events(value).get("event_types", []):
        if event_type == "financing-or-ma":
            continue
        tags.extend((f"event-type:{event_type}", f"event-class:{event_type}"))
    return tags


def run():
    total = 0
    failed = []
    for name, url, typ, company, filt in FEEDS:
        started = time.monotonic()
        seen = inserted = 0
        try:
            # Google News query strings contain quoted phrases with spaces.
            # urllib/feedparser rejects literal spaces in URLs.
            d = feedparser.parse(url.replace(" ", "%20"))
            status = getattr(d, "status", None)
            if status is not None and int(status) >= 400:
                raise ValueError(f"feed endpoint returned HTTP {status}")
            headers = getattr(d, "headers", {}) or {}
            content_type = str(headers.get("content-type", headers.get("Content-Type", ""))).lower()
            if "text/html" in content_type and not getattr(d, "entries", []):
                raise ValueError("feed endpoint returned HTML instead of RSS/Atom")
            if d.bozo and not d.entries:
                detail = str(getattr(d, "bozo_exception", "invalid RSS/Atom response"))[:180]
                raise ValueError(f"RSS/Atom parsing failed without usable entries: {detail}")
            seen = len(d.entries)
            items = []
            for e in d.entries[:40]:
                title, sm = clean(e.get("title")), clean(e.get("summary"))
                if not title or not e.get("link"):
                    continue
                if filt and not relevant(title + " " + sm):
                    continue
                if typ == "company" and not _matches_company(company, title, sm):
                    continue
                pp = e.get("published_parsed") or e.get("updated_parsed")
                tags = [typ, "company-monitor"] if typ == "company" else [typ]
                candidate_tag = story_candidate_tag(title) if typ in {"news", "journal", "research", "preprint"} else None
                if candidate_tag:
                    tags.append(candidate_tag)
                publisher_url = (e.get("source") or {}).get("href") or e.get("link")
                if typ == "company":
                    tags.append("company-mention:" + company)
                    tags.extend(_company_event_tags(title + " " + sm))
                tags.append("evidence-tier:" + source_evidence_tier(publisher_url, typ, name))
                tags.append(source_host_tag(publisher_url))
                items.append({"title_en": title, "summary_en": sm[:1500], "original_url": e.link,
                    "source_name": name, "source_type": typ, "company": company, "tags": tags,
                    "published_at": datetime.fromtimestamp(time.mktime(pp)) if pp else None})
        except Exception as ex:
            failed.append(name)
            message = f"{type(ex).__name__}: {str(ex)[:250]}"
            print(f"{name} feed unavailable (continuing): {message}")
            try:
                record_provider_run(name, "failed", time.monotonic() - started, seen, inserted, message)
            except Exception as telemetry_error:
                print(f"{name} health telemetry failed: {type(telemetry_error).__name__}")
            continue

        # Database persistence errors remain fatal instead of being mislabeled as feed outages.
        inserted = save(items, update_existing=(typ == "company"))
        total += inserted
        record_provider_run(name, "success", time.monotonic() - started, seen, inserted)
        if d.bozo:
            print(f"{name}: parser warning with {seen} usable entries")
        print(f"{name}: {inserted} inserted from {seen} feed entries")
    print(f"rss total: {total}; failed feeds: {len(failed)}/{len(FEEDS)}")
    if failed:
        print("RSS feed failures (recorded; remaining feeds completed): " + ", ".join(failed))
