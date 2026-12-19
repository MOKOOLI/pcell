-- Production parity for collector-owned intelligence, editorial and newsletter tables.
-- Additive only: creates missing tables and indexes; does not alter or delete existing records.

CREATE TABLE IF NOT EXISTS story_evidence_groups (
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
);
ALTER TABLE story_evidence_groups
  ADD COLUMN IF NOT EXISTS conflict_flags JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS intelligence_entities (
  entity_key TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  canonical_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS story_entity_links (
  id BIGSERIAL PRIMARY KEY,
  news_item_id INTEGER NOT NULL REFERENCES news_items(id) ON DELETE CASCADE,
  entity_key TEXT NOT NULL REFERENCES intelligence_entities(entity_key) ON DELETE CASCADE,
  evidence_field TEXT NOT NULL,
  evidence_value TEXT NOT NULL,
  confidence TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(news_item_id, entity_key, evidence_field, evidence_value)
);
CREATE INDEX IF NOT EXISTS idx_story_entity_links_entity
  ON story_entity_links(entity_key, news_item_id);
CREATE INDEX IF NOT EXISTS idx_intelligence_entities_type_name
  ON intelligence_entities(entity_type, canonical_name);

CREATE TABLE IF NOT EXISTS entity_alias_candidates (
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
);
CREATE INDEX IF NOT EXISTS idx_entity_alias_candidates_review
  ON entity_alias_candidates(review_status, created_at DESC);

CREATE TABLE IF NOT EXISTS editorial_queue (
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
);
CREATE INDEX IF NOT EXISTS idx_editorial_queue_status_discovered
  ON editorial_queue(status, discovered_at DESC);
CREATE INDEX IF NOT EXISTS idx_editorial_queue_source_type
  ON editorial_queue(source_type, discovered_at DESC);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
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
);
CREATE INDEX IF NOT EXISTS idx_newsletter_subscribers_status_created
  ON newsletter_subscribers(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_newsletter_subscribers_pending_expiry
  ON newsletter_subscribers(confirmation_expires_at) WHERE status='pending';

CREATE TABLE IF NOT EXISTS newsletter_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0 CHECK (hits >= 0)
);
CREATE INDEX IF NOT EXISTS idx_newsletter_rate_limits_window
  ON newsletter_rate_limits(window_start);

CREATE TABLE IF NOT EXISTS newsletter_campaigns (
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
);
CREATE INDEX IF NOT EXISTS idx_newsletter_campaigns_status_updated
  ON newsletter_campaigns(status, updated_at DESC);

CREATE TABLE IF NOT EXISTS newsletter_campaign_events (
  id BIGSERIAL PRIMARY KEY,
  campaign_id BIGINT NOT NULL REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('created','updated','approved','archived')),
  actor TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_newsletter_campaign_events_campaign_created
  ON newsletter_campaign_events(campaign_id, created_at DESC);

CREATE TABLE IF NOT EXISTS newsletter_campaign_dispatches (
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
);
CREATE INDEX IF NOT EXISTS idx_newsletter_dispatch_status_created
  ON newsletter_campaign_dispatches(status, created_at);

CREATE TABLE IF NOT EXISTS newsletter_campaign_deliveries (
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
);
CREATE INDEX IF NOT EXISTS idx_newsletter_deliveries_dispatch_status
  ON newsletter_campaign_deliveries(dispatch_id, status);

-- Review-only organization candidates extracted from ClinicalTrials.gov collaborators.
-- These rows are evidence candidates, not canonical entity links; no auto-merge occurs.
CREATE TABLE IF NOT EXISTS trial_collaborator_entity_candidates (
  id BIGSERIAL PRIMARY KEY,
  news_item_id INTEGER NOT NULL REFERENCES news_items(id) ON DELETE CASCADE,
  entity_key TEXT NOT NULL,
  canonical_name_candidate TEXT NOT NULL,
  match_key TEXT NOT NULL,
  source_name TEXT NOT NULL DEFAULT 'ClinicalTrials.gov',
  source_record_id TEXT NOT NULL,
  evidence_field TEXT NOT NULL,
  registry_class TEXT,
  confidence TEXT NOT NULL DEFAULT 'registry_named_collaborator',
  review_status TEXT NOT NULL DEFAULT 'unresolved'
    CHECK (review_status IN ('unresolved','accepted','rejected')),
  reviewed_by TEXT,
  review_note TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(news_item_id, match_key)
);
CREATE INDEX IF NOT EXISTS idx_trial_collaborator_candidates_review
  ON trial_collaborator_entity_candidates(review_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trial_collaborator_candidates_source_record
  ON trial_collaborator_entity_candidates(source_record_id);
