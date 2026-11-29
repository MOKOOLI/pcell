"""Persist trial record snapshots and emit auditable change events.

The feed stores only fields already present in the ClinicalTrials.gov-derived
news_items row. It does not claim field-level history before monitoring began.
"""
import hashlib
import json
import re
from common import conn

def run():
    with conn() as c, c.cursor() as cur:
        cur.execute("""
        CREATE TABLE IF NOT EXISTS trial_snapshots (
          nct_id TEXT PRIMARY KEY,
          fingerprint TEXT NOT NULL,
          title TEXT NOT NULL,
          summary TEXT,
          phase TEXT,
          sponsor TEXT,
          source_url TEXT NOT NULL,
          first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS trial_change_events (
          id BIGSERIAL PRIMARY KEY,
          nct_id TEXT NOT NULL,
          title TEXT NOT NULL,
          source_url TEXT NOT NULL,
          change_type TEXT NOT NULL,
          previous_data JSONB,
          current_data JSONB NOT NULL,
          detected_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS idx_trial_change_detected ON trial_change_events(detected_at DESC);
        """)
        cur.execute("""
          SELECT title_en, summary_en, trial_phase, company, original_url
          FROM news_items WHERE source_type='clinical_trial' AND original_url LIKE 'https://clinicaltrials.gov/study/%'
        """)
        rows=cur.fetchall()
        changed=0
        for title,summary,phase,sponsor,url in rows:
            match=re.search(r'/study/(NCT[0-9]+)',url or '')
            if not match: continue
            nct=match.group(1)
            payload={"title":title,"summary":summary or "","phase":phase or "","sponsor":sponsor or ""}
            fingerprint=hashlib.sha256(json.dumps(payload,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
            cur.execute("SELECT fingerprint,title,summary,phase,sponsor FROM trial_snapshots WHERE nct_id=%s",(nct,))
            old=cur.fetchone()
            if old is None:
                cur.execute("""INSERT INTO trial_snapshots(nct_id,fingerprint,title,summary,phase,sponsor,source_url)
                               VALUES(%s,%s,%s,%s,%s,%s,%s)""",(nct,fingerprint,title,summary,phase,sponsor,url))
                continue
            if old[0]!=fingerprint:
                previous={"title":old[1],"summary":old[2] or "","phase":old[3] or "","sponsor":old[4] or ""}
                kinds=[]
                for field in ("title","summary","phase","sponsor"):
                    if previous[field]!=payload[field]: kinds.append(field)
                cur.execute("""INSERT INTO trial_change_events(nct_id,title,source_url,change_type,previous_data,current_data)
                               VALUES(%s,%s,%s,%s,%s::jsonb,%s::jsonb)""",
                            (nct,title,url,", ".join(kinds) or "record_updated",json.dumps(previous),json.dumps(payload)))
                cur.execute("""UPDATE trial_snapshots SET fingerprint=%s,title=%s,summary=%s,phase=%s,sponsor=%s,
                               source_url=%s,last_seen_at=now() WHERE nct_id=%s""",
                            (fingerprint,title,summary,phase,sponsor,url,nct))
                changed+=1
            else:
                cur.execute("UPDATE trial_snapshots SET last_seen_at=now() WHERE nct_id=%s",(nct,))
    print(f"trial monitor: scanned {len(rows)} studies; {changed} changed since prior snapshot")
if __name__=="__main__": run()
