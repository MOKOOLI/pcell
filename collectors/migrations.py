"""Idempotent schema upgrades for the PCELL collectors.

Run before any provider so inserts always target a known schema.
"""
import hashlib
from pathlib import Path

from common import conn


def _apply_repository_sql_migrations(cur, migrations_dir=None):
    """Apply ordered repository SQL migrations once, with checksum protection."""
    directory = Path(migrations_dir) if migrations_dir else Path(__file__).resolve().parents[1] / "db" / "migrations"
    if not directory.exists():
        print(f"schema migrations: no SQL directory at {directory}")
        return

    cur.execute("""CREATE TABLE IF NOT EXISTS pcell_schema_migrations (
        migration_name TEXT PRIMARY KEY,
        checksum_sha256 TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )""")

    for path in sorted(directory.glob("*.sql"), key=lambda item: item.name):
        sql_text = path.read_text(encoding="utf-8")
        checksum = hashlib.sha256(sql_text.encode("utf-8")).hexdigest()
        cur.execute(
            "SELECT checksum_sha256 FROM pcell_schema_migrations WHERE migration_name = %s",
            (path.name,),
        )
        applied = cur.fetchone()
        if applied:
            if applied[0] != checksum:
                raise RuntimeError(
                    f"Applied SQL migration changed: {path.name}. Add a new migration instead."
                )
            continue

        cur.execute(sql_text)
        cur.execute(
            "INSERT INTO pcell_schema_migrations (migration_name, checksum_sha256) VALUES (%s, %s)",
            (path.name, checksum),
        )
        print(f"schema migration applied: {path.name}")


def run():
    statements = [
        """CREATE TABLE IF NOT EXISTS collector_runs (
           id BIGSERIAL PRIMARY KEY,
           module TEXT NOT NULL,
           status TEXT NOT NULL CHECK (status IN ('success','failed')),
           duration_seconds NUMERIC(10,2) NOT NULL DEFAULT 0,
           error TEXT,
           records_seen BIGINT NOT NULL DEFAULT 0,
           records_inserted BIGINT NOT NULL DEFAULT 0,
           records_updated BIGINT NOT NULL DEFAULT 0,
           finished_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )""",
        "ALTER TABLE collector_runs ADD COLUMN IF NOT EXISTS records_seen BIGINT NOT NULL DEFAULT 0",
        "ALTER TABLE collector_runs ADD COLUMN IF NOT EXISTS records_inserted BIGINT NOT NULL DEFAULT 0",
        "ALTER TABLE collector_runs ADD COLUMN IF NOT EXISTS records_updated BIGINT NOT NULL DEFAULT 0",
        "CREATE INDEX IF NOT EXISTS idx_collector_runs_finished_at ON collector_runs(finished_at DESC)",
        """CREATE TABLE IF NOT EXISTS provider_runs (
           id BIGSERIAL PRIMARY KEY,
           provider TEXT NOT NULL,
           status TEXT NOT NULL CHECK (status IN ('success','failed')),
           duration_seconds NUMERIC(10,2) NOT NULL DEFAULT 0,
           records_seen INTEGER NOT NULL DEFAULT 0,
           records_inserted INTEGER NOT NULL DEFAULT 0,
           error TEXT,
           finished_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )""",
        "CREATE INDEX IF NOT EXISTS idx_provider_runs_provider_finished ON provider_runs(provider, finished_at DESC)",
        """CREATE TABLE IF NOT EXISTS intelligence_sources (
           source_key TEXT PRIMARY KEY,
           name TEXT NOT NULL,
           country TEXT NOT NULL,
           language TEXT NOT NULL,
           source_kind TEXT NOT NULL,
           endpoint TEXT NOT NULL,
           access_mode TEXT NOT NULL,
           connection_status TEXT NOT NULL DEFAULT 'catalogued',
           last_checked_at TIMESTAMPTZ,
           last_success_at TIMESTAMPTZ,
           http_status INTEGER,
           entries_seen INTEGER,
           last_error TEXT,
           updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )""",
        "CREATE INDEX IF NOT EXISTS idx_intelligence_sources_status ON intelligence_sources(connection_status)",
        """CREATE TABLE IF NOT EXISTS daily_briefings (
           briefing_date DATE PRIMARY KEY,
           generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
           item_count INTEGER NOT NULL DEFAULT 0,
           items JSONB NOT NULL DEFAULT '[]'::jsonb,
           methodology TEXT NOT NULL DEFAULT 'CGT taxonomy + event weighting + source provenance + publication freshness'
        )""",
        """ALTER TABLE news_items
           ADD COLUMN IF NOT EXISTS external_id TEXT,
           ADD COLUMN IF NOT EXISTS trial_status TEXT,
           ADD COLUMN IF NOT EXISTS study_type TEXT,
           ADD COLUMN IF NOT EXISTS enrollment_count INTEGER,
           ADD COLUMN IF NOT EXISTS enrollment_type TEXT,
           ADD COLUMN IF NOT EXISTS start_date DATE,
           ADD COLUMN IF NOT EXISTS start_date_raw TEXT,
           ADD COLUMN IF NOT EXISTS completion_date DATE,
           ADD COLUMN IF NOT EXISTS completion_date_raw TEXT,
           ADD COLUMN IF NOT EXISTS primary_completion_date DATE,
           ADD COLUMN IF NOT EXISTS primary_completion_date_raw TEXT,
           ADD COLUMN IF NOT EXISTS primary_outcomes JSONB NOT NULL DEFAULT '[]'::jsonb,
           ADD COLUMN IF NOT EXISTS secondary_outcomes JSONB NOT NULL DEFAULT '[]'::jsonb,
           ADD COLUMN IF NOT EXISTS collaborators JSONB NOT NULL DEFAULT '[]'::jsonb,
           ADD COLUMN IF NOT EXISTS conditions TEXT[] NOT NULL DEFAULT '{}',
           ADD COLUMN IF NOT EXISTS interventions TEXT[] NOT NULL DEFAULT '{}',
           ADD COLUMN IF NOT EXISTS countries TEXT[] NOT NULL DEFAULT '{}',
           ADD COLUMN IF NOT EXISTS results_available BOOLEAN,
           ADD COLUMN IF NOT EXISTS source_confidence TEXT,
           ADD COLUMN IF NOT EXISTS patent_application_number TEXT,
           ADD COLUMN IF NOT EXISTS patent_publication_number TEXT,
           ADD COLUMN IF NOT EXISTS patent_publication_date DATE,
           ADD COLUMN IF NOT EXISTS patent_filing_date DATE,
           ADD COLUMN IF NOT EXISTS patent_grant_date DATE,
           ADD COLUMN IF NOT EXISTS patent_applicant TEXT,
           ADD COLUMN IF NOT EXISTS patent_family_id TEXT,
           ADD COLUMN IF NOT EXISTS patent_family_source TEXT""",
        """DO $$ BEGIN
           IF NOT EXISTS (
             SELECT 1 FROM pg_constraint
             WHERE conrelid = 'news_items'::regclass
               AND conname = 'news_items_source_type_check'
               AND pg_get_constraintdef(oid) LIKE '%research%'
               AND pg_get_constraintdef(oid) LIKE '%preprint%'
               AND pg_get_constraintdef(oid) LIKE '%industry_news%'
           ) THEN
             ALTER TABLE news_items DROP CONSTRAINT IF EXISTS news_items_source_type_check;
             ALTER TABLE news_items ADD CONSTRAINT news_items_source_type_check
               CHECK (source_type IN ('clinical_trial','patent','journal','research','preprint','company','news','industry_news'));
           END IF;
        END $$""",
        """ALTER TABLE trial_snapshots
           ADD COLUMN IF NOT EXISTS snapshot_data JSONB""",
        """CREATE INDEX IF NOT EXISTS idx_news_trial_status
           ON news_items(trial_status, published_at DESC)
           WHERE source_type='clinical_trial'""",
        """CREATE INDEX IF NOT EXISTS idx_news_external_id
           ON news_items(external_id) WHERE external_id IS NOT NULL""",
        """CREATE INDEX IF NOT EXISTS idx_trial_events_nct
           ON trial_change_events(nct_id, detected_at DESC)""",
        """CREATE TABLE IF NOT EXISTS trial_field_change_events (
           id BIGSERIAL PRIMARY KEY,
           external_id TEXT NOT NULL,
           original_url TEXT NOT NULL,
           company TEXT,
           source_name TEXT,
           field_name TEXT NOT NULL,
           old_value JSONB,
           new_value JSONB,
           detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )""",
        """CREATE INDEX IF NOT EXISTS idx_trial_field_change_events_detected_at
           ON trial_field_change_events(detected_at DESC)""",
        """CREATE INDEX IF NOT EXISTS idx_trial_field_change_events_external_id_detected_at
           ON trial_field_change_events(external_id, detected_at DESC)""",
        """CREATE TABLE IF NOT EXISTS story_evidence_groups (
           candidate_key TEXT PRIMARY KEY,
           headline TEXT NOT NULL,
           evidence_count INTEGER NOT NULL DEFAULT 0,
           distinct_sources INTEGER NOT NULL DEFAULT 0,
           primary_count INTEGER NOT NULL DEFAULT 0,
           research_count INTEGER NOT NULL DEFAULT 0,
           secondary_count INTEGER NOT NULL DEFAULT 0,
           verification_status TEXT NOT NULL DEFAULT 'unverified',
           evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
           conflict_flags JSONB NOT NULL DEFAULT '[]'::jsonb,
           refreshed_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )""",
        "ALTER TABLE story_evidence_groups ADD COLUMN IF NOT EXISTS conflict_flags JSONB NOT NULL DEFAULT '[]'::jsonb",
        """CREATE TABLE IF NOT EXISTS intelligence_entities (
           entity_key TEXT PRIMARY KEY,
           entity_type TEXT NOT NULL,
           canonical_name TEXT NOT NULL,
           created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
           updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )""",
        """CREATE TABLE IF NOT EXISTS story_entity_links (
           id BIGSERIAL PRIMARY KEY,
           news_item_id INTEGER NOT NULL REFERENCES news_items(id) ON DELETE CASCADE,
           entity_key TEXT NOT NULL REFERENCES intelligence_entities(entity_key) ON DELETE CASCADE,
           evidence_field TEXT NOT NULL,
           evidence_value TEXT NOT NULL,
           confidence TEXT NOT NULL,
           created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
           UNIQUE(news_item_id, entity_key, evidence_field, evidence_value)
        )""",
        "CREATE INDEX IF NOT EXISTS idx_story_entity_links_entity ON story_entity_links(entity_key, news_item_id)",
        "CREATE INDEX IF NOT EXISTS idx_intelligence_entities_type_name ON intelligence_entities(entity_type, canonical_name)",
        """CREATE TABLE IF NOT EXISTS entity_alias_candidates (
           id BIGSERIAL PRIMARY KEY,
           left_entity_key TEXT NOT NULL REFERENCES intelligence_entities(entity_key) ON DELETE CASCADE,
           right_entity_key TEXT NOT NULL REFERENCES intelligence_entities(entity_key) ON DELETE CASCADE,
           left_name TEXT NOT NULL,
           right_name TEXT NOT NULL,
           match_key TEXT NOT NULL,
           matching_rule TEXT NOT NULL,
           review_status TEXT NOT NULL DEFAULT 'pending_review'
             CHECK (review_status IN ('pending_review','accepted','rejected')),
           reviewed_by TEXT,
           review_note TEXT,
           reviewed_at TIMESTAMPTZ,
           created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
           updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
           CHECK (left_entity_key < right_entity_key),
           UNIQUE(left_entity_key, right_entity_key)
        )""",
        "CREATE INDEX IF NOT EXISTS idx_entity_alias_candidates_review ON entity_alias_candidates(review_status, created_at DESC)",
        """CREATE TABLE IF NOT EXISTS editorial_queue (
           id BIGSERIAL PRIMARY KEY,
           news_item_id INTEGER NOT NULL UNIQUE REFERENCES news_items(id) ON DELETE CASCADE,
           status TEXT NOT NULL DEFAULT 'pending_review'
             CHECK (status IN ('pending_review','approved','rejected','published')),
           editorial_title TEXT NOT NULL,
           source_summary TEXT,
           source_url TEXT NOT NULL,
           source_name TEXT,
           source_type TEXT,
           evidence_tier TEXT NOT NULL DEFAULT 'unknown',
           discovered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
           reviewed_at TIMESTAMPTZ,
           reviewed_by TEXT,
           review_note TEXT,
           published_at TIMESTAMPTZ,
           created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
           updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )""",
        "CREATE INDEX IF NOT EXISTS idx_editorial_queue_status_discovered ON editorial_queue(status, discovered_at DESC)",
        "CREATE INDEX IF NOT EXISTS idx_editorial_queue_source_type ON editorial_queue(source_type, discovered_at DESC)",
        """CREATE TABLE IF NOT EXISTS newsletter_subscribers (
           id BIGSERIAL PRIMARY KEY,
           email TEXT NOT NULL,
           email_normalized TEXT NOT NULL UNIQUE,
           status TEXT NOT NULL DEFAULT 'pending'
             CHECK (status IN ('pending','active','unsubscribed')),
           interests TEXT[] NOT NULL DEFAULT '{}',
           consent_text_version TEXT NOT NULL,
           consent_at TIMESTAMPTZ NOT NULL,
           confirmed_at TIMESTAMPTZ,
           unsubscribed_at TIMESTAMPTZ,
           confirmation_token_hash TEXT UNIQUE,
           confirmation_expires_at TIMESTAMPTZ,
           unsubscribe_token_hash TEXT UNIQUE NOT NULL,
           source_path TEXT,
           created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
           updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )""",
        "CREATE INDEX IF NOT EXISTS idx_newsletter_subscribers_status_created ON newsletter_subscribers(status, created_at DESC)",
        "CREATE INDEX IF NOT EXISTS idx_newsletter_subscribers_pending_expiry ON newsletter_subscribers(confirmation_expires_at) WHERE status='pending'",
        """CREATE TABLE IF NOT EXISTS newsletter_rate_limits (
           bucket_key TEXT PRIMARY KEY,
           window_start TIMESTAMPTZ NOT NULL,
           hits INTEGER NOT NULL DEFAULT 0 CHECK (hits >= 0)
        )""",
        "CREATE INDEX IF NOT EXISTS idx_newsletter_rate_limits_window ON newsletter_rate_limits(window_start)",
        """CREATE TABLE IF NOT EXISTS newsletter_campaigns (
           id BIGSERIAL PRIMARY KEY,
           internal_title TEXT NOT NULL,
           language TEXT NOT NULL CHECK (language IN ('fa','en')),
           subject TEXT NOT NULL,
           preheader TEXT NOT NULL DEFAULT '',
           body_text TEXT NOT NULL,
           audience_interests TEXT[] NOT NULL DEFAULT '{}',
           status TEXT NOT NULL DEFAULT 'draft'
             CHECK (status IN ('draft','approved','archived')),
           created_by TEXT NOT NULL DEFAULT 'editor',
           approved_by TEXT,
           approved_at TIMESTAMPTZ,
           created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
           updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )""",
        "CREATE INDEX IF NOT EXISTS idx_newsletter_campaigns_status_updated ON newsletter_campaigns(status, updated_at DESC)",
        """CREATE TABLE IF NOT EXISTS newsletter_campaign_events (
           id BIGSERIAL PRIMARY KEY,
           campaign_id BIGINT NOT NULL REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
           event_type TEXT NOT NULL CHECK (event_type IN ('created','updated','approved','archived')),
           actor TEXT NOT NULL,
           metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
           created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )""",
        "CREATE INDEX IF NOT EXISTS idx_newsletter_campaign_events_campaign_created ON newsletter_campaign_events(campaign_id, created_at DESC)",
        """CREATE TABLE IF NOT EXISTS newsletter_campaign_dispatches (
           id BIGSERIAL PRIMARY KEY,
           campaign_id BIGINT NOT NULL UNIQUE REFERENCES newsletter_campaigns(id) ON DELETE RESTRICT,
           idempotency_key TEXT NOT NULL UNIQUE,
           status TEXT NOT NULL DEFAULT 'queued'
             CHECK (status IN ('queued','processing','completed','failed','cancelled','needs_reconciliation')),
           requested_by TEXT NOT NULL,
           provider_batch_id TEXT,
           started_at TIMESTAMPTZ,
           completed_at TIMESTAMPTZ,
           created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
           updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )""",
        "CREATE INDEX IF NOT EXISTS idx_newsletter_dispatch_status_created ON newsletter_campaign_dispatches(status, created_at)",
        """CREATE TABLE IF NOT EXISTS newsletter_campaign_deliveries (
           id BIGSERIAL PRIMARY KEY,
           dispatch_id BIGINT NOT NULL REFERENCES newsletter_campaign_dispatches(id) ON DELETE RESTRICT,
           subscriber_id BIGINT NOT NULL REFERENCES newsletter_subscribers(id) ON DELETE RESTRICT,
           status TEXT NOT NULL DEFAULT 'pending'
             CHECK (status IN ('pending','sending','sent','failed','suppressed','needs_reconciliation')),
           provider_message_id TEXT UNIQUE,
           attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
           last_error_code TEXT,
           sent_at TIMESTAMPTZ,
           created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
           updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
           UNIQUE(dispatch_id, subscriber_id)
        )""",
        "CREATE INDEX IF NOT EXISTS idx_newsletter_deliveries_dispatch_status ON newsletter_campaign_deliveries(dispatch_id, status)",

        """CREATE TABLE IF NOT EXISTS pcell_opportunities (
           id BIGSERIAL PRIMARY KEY,
           opportunity_type TEXT NOT NULL CHECK (opportunity_type IN (
             'job','internship','phd','postdoc','scholarship','grant','investment_project','partnership','collaboration','training'
           )),
           title TEXT NOT NULL CHECK (char_length(title) BETWEEN 8 AND 240),
           title_fa TEXT,
           summary TEXT NOT NULL CHECK (char_length(summary) BETWEEN 30 AND 5000),
           summary_fa TEXT,
           modalities TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
           organization TEXT,
           country TEXT,
           remote BOOLEAN NOT NULL DEFAULT FALSE,
           project_stage TEXT,
           funding_amount NUMERIC(18,2),
           funding_currency CHAR(3),
           deadline TIMESTAMPTZ,
           source_url TEXT,
           application_url TEXT,
           contact_email TEXT,
           submitter_name TEXT,
           submitter_email TEXT,
           consent_at TIMESTAMPTZ,
           source_key TEXT,
           external_id TEXT,
           source_attribution TEXT,
           status TEXT NOT NULL DEFAULT 'pending_review'
             CHECK (status IN ('pending_review','published','rejected','expired')),
           verified_at TIMESTAMPTZ,
           featured BOOLEAN NOT NULL DEFAULT FALSE,
           created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
           updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
           CHECK (funding_amount IS NULL OR funding_amount >= 0)
        )""",
        "CREATE INDEX IF NOT EXISTS pcell_opportunities_public_idx ON pcell_opportunities(opportunity_type, deadline, created_at DESC) WHERE status='published'",
        "CREATE INDEX IF NOT EXISTS pcell_opportunities_review_idx ON pcell_opportunities(status, created_at DESC)",
        "ALTER TABLE pcell_opportunities ADD COLUMN IF NOT EXISTS source_key TEXT, ADD COLUMN IF NOT EXISTS external_id TEXT, ADD COLUMN IF NOT EXISTS source_attribution TEXT",
        "ALTER TABLE pcell_opportunities ADD COLUMN IF NOT EXISTS review_note TEXT, ADD COLUMN IF NOT EXISTS reviewed_by TEXT, ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ",
        "ALTER TABLE pcell_opportunities ALTER COLUMN submitter_name DROP NOT NULL, ALTER COLUMN submitter_email DROP NOT NULL, ALTER COLUMN consent_at DROP NOT NULL",
        "CREATE INDEX IF NOT EXISTS pcell_opportunities_modalities_idx ON pcell_opportunities USING GIN(modalities)",
        "CREATE UNIQUE INDEX IF NOT EXISTS pcell_opportunities_source_external_uidx ON pcell_opportunities(source_key, external_id) WHERE source_key IS NOT NULL AND external_id IS NOT NULL",
    ]
    with conn() as db, db.cursor() as cur:
        # trial_snapshots is created by trial_monitor on first run; create it
        # here as well so its additive migration is deterministic.
        cur.execute("""CREATE TABLE IF NOT EXISTS trial_snapshots (
          nct_id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, title TEXT NOT NULL,
          summary TEXT, phase TEXT, sponsor TEXT, source_url TEXT NOT NULL,
          first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(), snapshot_data JSONB
        )""")
        cur.execute("""CREATE TABLE IF NOT EXISTS trial_change_events (
          id BIGSERIAL PRIMARY KEY, nct_id TEXT NOT NULL, title TEXT NOT NULL,
          source_url TEXT NOT NULL, change_type TEXT NOT NULL,
          previous_data JSONB, current_data JSONB NOT NULL,
          detected_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )""")
        for statement in statements:
            cur.execute(statement)
        _apply_repository_sql_migrations(cur)
    print("schema migrations: current")


if __name__ == "__main__":
    run()
