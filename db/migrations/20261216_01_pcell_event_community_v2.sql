-- PCELL Events & Scientific Community v2
-- Additive only. Does not expose attendee data publicly or send email by itself.

ALTER TABLE pcell_events
  ADD COLUMN IF NOT EXISTS capacity INTEGER CHECK (capacity IS NULL OR capacity > 0),
  ADD COLUMN IF NOT EXISTS registration_deadline TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS registration_open BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS pcell_scientist_profiles (
  id BIGSERIAL PRIMARY KEY,
  display_name TEXT NOT NULL,
  headline TEXT,
  institution TEXT,
  country TEXT,
  bio TEXT,
  expertise TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  orcid TEXT,
  website_url TEXT,
  scholar_url TEXT,
  linkedin_url TEXT,
  contact_email TEXT,
  public_slug TEXT UNIQUE,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','public')),
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending','verified','rejected')),
  consent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS pcell_scientist_profiles_public_idx
  ON pcell_scientist_profiles (display_name) WHERE visibility='public' AND verification_status='verified';

CREATE TABLE IF NOT EXISTS pcell_event_speakers (
  event_id BIGINT NOT NULL REFERENCES pcell_events(id) ON DELETE CASCADE,
  profile_id BIGINT NOT NULL REFERENCES pcell_scientist_profiles(id) ON DELETE CASCADE,
  speaker_role TEXT,
  talk_title TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (event_id, profile_id)
);

CREATE TABLE IF NOT EXISTS pcell_event_registrations (
  id BIGSERIAL PRIMARY KEY,
  event_id BIGINT NOT NULL REFERENCES pcell_events(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  institution TEXT,
  country TEXT,
  registration_status TEXT NOT NULL DEFAULT 'registered'
    CHECK (registration_status IN ('registered','waitlisted','cancelled')),
  consent_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS pcell_event_registrations_unique_email_idx
  ON pcell_event_registrations (event_id, lower(email)) WHERE registration_status <> 'cancelled';
CREATE INDEX IF NOT EXISTS pcell_event_registrations_event_idx
  ON pcell_event_registrations (event_id, created_at DESC);

CREATE TABLE IF NOT EXISTS pcell_event_questions (
  id BIGSERIAL PRIMARY KEY,
  event_id BIGINT NOT NULL REFERENCES pcell_events(id) ON DELETE CASCADE,
  display_name TEXT,
  question TEXT NOT NULL CHECK (char_length(question) BETWEEN 10 AND 2000),
  is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review','approved','answered','rejected')),
  answer TEXT,
  answered_by TEXT,
  answered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS pcell_event_questions_moderation_idx
  ON pcell_event_questions (event_id, status, created_at);

CREATE TABLE IF NOT EXISTS pcell_event_resources (
  id BIGSERIAL PRIMARY KEY,
  event_id BIGINT NOT NULL REFERENCES pcell_events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('slides','recording','paper','dataset','protocol','other')),
  resource_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review','published','rejected')),
  submitted_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by TEXT
);
CREATE INDEX IF NOT EXISTS pcell_event_resources_public_idx
  ON pcell_event_resources (event_id, created_at DESC) WHERE status='published';

-- Queue records only; a worker/provider must be configured before any email is sent.
CREATE TABLE IF NOT EXISTS pcell_event_notification_outbox (
  id BIGSERIAL PRIMARY KEY,
  event_id BIGINT NOT NULL REFERENCES pcell_events(id) ON DELETE CASCADE,
  registration_id BIGINT REFERENCES pcell_event_registrations(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL CHECK (notification_type IN ('registration_confirmation','reminder_24h','reminder_1h','event_update','event_cancelled')),
  scheduled_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sent','failed','cancelled')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS pcell_event_notification_due_idx
  ON pcell_event_notification_outbox (scheduled_at) WHERE status='queued';
