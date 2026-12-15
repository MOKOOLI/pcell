-- PCELL community events and live sessions
-- Additive migration: preserves existing news_items and collector records.
CREATE TABLE IF NOT EXISTS pcell_events (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  organizer TEXT NOT NULL,
  organizer_email TEXT,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  event_format TEXT NOT NULL CHECK (event_format IN ('in_person','online','hybrid')),
  venue TEXT,
  country TEXT,
  modalities TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  event_url TEXT NOT NULL,
  registration_url TEXT,
  meeting_url TEXT,
  recording_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review','published','rejected','cancelled')),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  submitted_by_email TEXT,
  submitter_ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by TEXT,
  review_note TEXT
);
CREATE INDEX IF NOT EXISTS pcell_events_public_start_idx ON pcell_events (start_at) WHERE status='published';
CREATE INDEX IF NOT EXISTS pcell_events_review_idx ON pcell_events (created_at DESC) WHERE status='pending_review';
CREATE INDEX IF NOT EXISTS pcell_events_submitter_rate_idx ON pcell_events (submitter_ip_hash, created_at DESC) WHERE submitter_ip_hash IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS pcell_events_unique_active_event_url_idx ON pcell_events (lower(event_url)) WHERE status IN ('pending_review','published');
