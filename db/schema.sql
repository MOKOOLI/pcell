CREATE TABLE IF NOT EXISTS news_items (
  id SERIAL PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_fa TEXT,
  summary_en TEXT,
  summary_fa TEXT,
  original_url TEXT NOT NULL UNIQUE,
  source_name TEXT,
  source_type TEXT NOT NULL CHECK (source_type IN ('clinical_trial','patent','journal','research','preprint','company','news')),
  published_at TIMESTAMPTZ,
  fetched_at TIMESTAMPTZ DEFAULT now(),
  language_original TEXT DEFAULT 'en',
  tags TEXT[] DEFAULT '{}',
  trial_phase TEXT,
  patent_number TEXT,
  patent_application_number TEXT,
  patent_publication_number TEXT,
  patent_publication_date DATE,
  patent_filing_date DATE,
  patent_grant_date DATE,
  patent_applicant TEXT,
  patent_family_id TEXT,
  patent_family_source TEXT,
  company TEXT,
  image_url TEXT,
  is_translated BOOLEAN DEFAULT FALSE,
  status TEXT DEFAULT 'published',
  external_id TEXT,
  trial_status TEXT,
  study_type TEXT,
  enrollment_count INTEGER,
  start_date DATE,
  completion_date DATE,
  conditions TEXT[] NOT NULL DEFAULT '{}',
  interventions TEXT[] NOT NULL DEFAULT '{}',
  countries TEXT[] NOT NULL DEFAULT '{}',
  results_available BOOLEAN,
  source_confidence TEXT,
  source_evidence_tier TEXT NOT NULL DEFAULT 'unknown'
);
CREATE INDEX IF NOT EXISTS idx_news_pub ON news_items (published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_type ON news_items (source_type, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_trial_status ON news_items(trial_status,published_at DESC) WHERE source_type='clinical_trial';
CREATE INDEX IF NOT EXISTS idx_news_external_id ON news_items(external_id) WHERE external_id IS NOT NULL;

-- PCELL newsletter: only confirmed subscribers may receive editorial mail.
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
  ON newsletter_subscribers(confirmation_expires_at)
  WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS newsletter_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0 CHECK (hits >= 0)
);
CREATE INDEX IF NOT EXISTS idx_newsletter_rate_limits_window
  ON newsletter_rate_limits(window_start);

-- Campaign drafts only. Sending is intentionally not implemented in this stage.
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

-- Append-only editorial audit events for newsletter campaign lifecycle changes.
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

-- Dormant dispatch ledger. No sender endpoint exists in this release.
-- Unique campaign/idempotency and per-subscriber constraints prevent duplicate work
-- when a future sender is implemented; provider-side delivery semantics still need reconciliation.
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


-- CGT opportunities, jobs, academic applications and investment-ready projects.
CREATE TABLE IF NOT EXISTS pcell_opportunities (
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
  review_note TEXT,
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review','published','rejected','expired')),
  verified_at TIMESTAMPTZ,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (funding_amount IS NULL OR funding_amount >= 0)
);
CREATE INDEX IF NOT EXISTS pcell_opportunities_public_idx
  ON pcell_opportunities (opportunity_type, deadline, created_at DESC)
  WHERE status='published';
CREATE INDEX IF NOT EXISTS pcell_opportunities_review_idx
  ON pcell_opportunities (status, created_at DESC);
CREATE INDEX IF NOT EXISTS pcell_opportunities_modalities_idx
  ON pcell_opportunities USING GIN (modalities);
CREATE UNIQUE INDEX IF NOT EXISTS pcell_opportunities_source_external_uidx
  ON pcell_opportunities(source_key, external_id)
  WHERE source_key IS NOT NULL AND external_id IS NOT NULL;
