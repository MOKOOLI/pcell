-- PCELL Scientific Conference Agenda v1
-- Additive schema: structured sessions, tracks and external room links.
-- No video is hosted by this migration; meeting_url points to the organizer's provider.

CREATE TABLE IF NOT EXISTS pcell_event_sessions (
  id BIGSERIAL PRIMARY KEY,
  event_id BIGINT NOT NULL REFERENCES pcell_events(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 240),
  abstract TEXT,
  session_type TEXT NOT NULL DEFAULT 'talk'
    CHECK (session_type IN ('keynote','talk','panel','workshop','qa','networking','break')),
  track_name TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  speaker_name TEXT,
  speaker_title TEXT,
  speaker_institution TEXT,
  speaker_profile_id BIGINT REFERENCES pcell_scientist_profiles(id) ON DELETE SET NULL,
  moderator_name TEXT,
  room_name TEXT,
  meeting_url TEXT,
  recording_url TEXT,
  slides_url TEXT,
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft','published','live','completed','cancelled')),
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  CHECK (meeting_url IS NULL OR meeting_url ~* '^https://'),
  CHECK (recording_url IS NULL OR recording_url ~* '^https://'),
  CHECK (slides_url IS NULL OR slides_url ~* '^https://')
);

CREATE INDEX IF NOT EXISTS pcell_event_sessions_schedule_idx
  ON pcell_event_sessions (event_id, starts_at, display_order)
  WHERE status IN ('published','live','completed');

CREATE INDEX IF NOT EXISTS pcell_event_sessions_speaker_idx
  ON pcell_event_sessions (speaker_profile_id)
  WHERE speaker_profile_id IS NOT NULL;

COMMENT ON TABLE pcell_event_sessions IS
  'Structured PCELL conference agenda. External meeting links only; PCELL does not host calls.';
