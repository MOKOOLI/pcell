CREATE TABLE IF NOT EXISTS news_items (
  id SERIAL PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_fa TEXT,
  summary_en TEXT,
  summary_fa TEXT,
  original_url TEXT NOT NULL UNIQUE,
  source_name TEXT,
  source_type TEXT NOT NULL CHECK (source_type IN ('clinical_trial','patent','journal','company','news')),
  published_at TIMESTAMPTZ,
  fetched_at TIMESTAMPTZ DEFAULT now(),
  language_original TEXT DEFAULT 'en',
  tags TEXT[] DEFAULT '{}',
  trial_phase TEXT,
  patent_number TEXT,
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
  source_confidence TEXT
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
