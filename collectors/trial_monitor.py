"""Persist structured trial snapshots and field-level observed change events."""
import hashlib
import json
from common import conn

FIELDS = (
    "title", "summary", "phase", "sponsor", "status", "study_type",
    "enrollment_count", "enrollment_type", "start_date", "start_date_raw", "completion_date",
    "completion_date_raw", "primary_completion_date", "primary_completion_date_raw", "conditions",
    "interventions", "countries", "results_available", "primary_outcomes", "secondary_outcomes", "collaborators",
)


def canonical(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"))


def fingerprint(payload):
    return hashlib.sha256(canonical(payload).encode("utf-8")).hexdigest()


def needs_baseline_upgrade(previous):
    """Return true when a stored snapshot predates one or more tracked fields."""
    return not isinstance(previous, dict) or any(field not in previous for field in FIELDS)


def changed_fields(previous, current):
    """Return tracked fields whose values actually changed."""
    return [field for field in FIELDS if previous.get(field) != current.get(field)]


def change_category(field):
    """Map a tracked registry field to a stable, non-clinical event category."""
    categories = {
        "status": {"status"},
        "enrollment": {"enrollment_count", "enrollment_type"},
        "timeline": {
            "start_date", "start_date_raw", "completion_date", "completion_date_raw",
            "primary_completion_date", "primary_completion_date_raw",
        },
        "outcomes": {"primary_outcomes", "secondary_outcomes"},
        "collaboration": {"collaborators"},
        "interventions": {"interventions"},
        "geography": {"countries"},
        "results_availability": {"results_available"},
        "trial_design": {"phase", "study_type", "conditions"},
        "record_metadata": {"title", "summary", "sponsor"},
    }
    for category, fields in categories.items():
        if field in fields:
            return category
    return "other"


def run():
    with conn() as db, db.cursor() as cur:
        cur.execute("""
          SELECT title_en, summary_en, trial_phase, company, trial_status,
                 study_type, enrollment_count, enrollment_type, start_date, start_date_raw,
                 completion_date, completion_date_raw, primary_completion_date, primary_completion_date_raw,
                 conditions, interventions, countries, results_available,
                 primary_outcomes, secondary_outcomes, collaborators, original_url, external_id
          FROM news_items
          WHERE source_type='clinical_trial'
            AND original_url LIKE 'https://clinicaltrials.gov/study/%'
        """)
        rows = cur.fetchall()
        changed = 0
        baselined = 0
        for row in rows:
            (title, summary, phase, sponsor, status, study_type, enrollment, enrollment_type,
             start_date, start_date_raw, completion_date, completion_date_raw,
             primary_completion_date, primary_completion_date_raw, conditions, interventions, countries,
             results_available, primary_outcomes, secondary_outcomes, collaborators, url, external_id) = row
            nct = external_id or url.rstrip("/").split("/")[-1]
            if not nct.startswith("NCT"):
                continue
            payload = {
                "title": title or "", "summary": summary or "", "phase": phase or "",
                "sponsor": sponsor or "", "status": status or "",
                "study_type": study_type or "", "enrollment_count": enrollment, "enrollment_type": enrollment_type or "",
                "start_date": start_date.isoformat() if start_date else None, "start_date_raw": start_date_raw or "",
                "completion_date": completion_date.isoformat() if completion_date else None, "completion_date_raw": completion_date_raw or "",
                "primary_completion_date": primary_completion_date.isoformat() if primary_completion_date else None,
                "primary_completion_date_raw": primary_completion_date_raw or "",
                "conditions": sorted(conditions or []),
                "interventions": sorted(interventions or []),
                "countries": sorted(countries or []),
                "results_available": results_available,
                "primary_outcomes": primary_outcomes or [],
                "secondary_outcomes": secondary_outcomes or [],
                "collaborators": collaborators or [],
            }
            fp = fingerprint(payload)
            cur.execute(
                "SELECT fingerprint, snapshot_data FROM trial_snapshots WHERE nct_id=%s",
                (nct,),
            )
            old = cur.fetchone()
            if old is None:
                cur.execute("""
                  INSERT INTO trial_snapshots
                    (nct_id,fingerprint,title,summary,phase,sponsor,source_url,snapshot_data)
                  VALUES (%s,%s,%s,%s,%s,%s,%s,%s::jsonb)
                """, (nct, fp, title, summary, phase, sponsor, url, canonical(payload)))
                baselined += 1
                continue
            old_data = old[1]
            previous = old_data if isinstance(old_data, dict) else json.loads(old_data) if old_data else None
            # A schema expansion is a baseline upgrade, not a registry change.
            # This avoids generating false change events for fields that the
            # older snapshot format never stored.
            if needs_baseline_upgrade(previous):
                cur.execute("""
                  UPDATE trial_snapshots SET fingerprint=%s,title=%s,summary=%s,
                    phase=%s,sponsor=%s,source_url=%s,snapshot_data=%s::jsonb,
                    last_seen_at=now() WHERE nct_id=%s
                """, (fp, title, summary, phase, sponsor, url, canonical(payload), nct))
                baselined += 1
                continue
            if old[0] != fp:
                kinds = changed_fields(previous, payload)
                # Keep the legacy event stream intact for existing consumers.
                cur.execute("""
                  INSERT INTO trial_change_events
                    (nct_id,title,source_url,change_type,previous_data,current_data)
                  VALUES (%s,%s,%s,%s,%s::jsonb,%s::jsonb)
                """, (nct, title, url, ", ".join(kinds) or "record_updated",
                      canonical(previous), canonical(payload)))
                # The Trial Intelligence UI reads the normalized, field-level
                # event table. Write one row per changed field so it can show
                # exact old/new values without parsing the legacy JSON blobs.
                for field in kinds:
                    cur.execute("""
                      INSERT INTO trial_field_change_events
                        (external_id,original_url,company,source_name,field_name,event_category,old_value,new_value)
                      VALUES (%s,%s,%s,%s,%s,%s,%s::jsonb,%s::jsonb)
                    """, (nct, url, sponsor, "ClinicalTrials.gov", field, change_category(field),
                          canonical(previous.get(field)), canonical(payload.get(field))))
                cur.execute("""
                  UPDATE trial_snapshots SET fingerprint=%s,title=%s,summary=%s,
                    phase=%s,sponsor=%s,source_url=%s,snapshot_data=%s::jsonb,
                    last_seen_at=now() WHERE nct_id=%s
                """, (fp, title, summary, phase, sponsor, url, canonical(payload), nct))
                changed += 1
            else:
                cur.execute("UPDATE trial_snapshots SET last_seen_at=now() WHERE nct_id=%s", (nct,))
    print(f"trial monitor: scanned {len(rows)} studies; {baselined} baselined/upgraded; {changed} changed")


if __name__ == "__main__":
    run()
