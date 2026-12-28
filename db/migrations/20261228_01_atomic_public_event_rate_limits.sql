-- Atomic rate limiting for public event questions and submissions.
-- Additive migration. Apply only after review and explicit production approval.

CREATE OR REPLACE FUNCTION pcell_submit_event_question(
  p_event_id BIGINT,
  p_display_name TEXT,
  p_question TEXT,
  p_is_anonymous BOOLEAN,
  p_ip_hash TEXT
) RETURNS TABLE(result TEXT, question_id BIGINT)
LANGUAGE plpgsql
AS $$
DECLARE
  v_count INTEGER;
  v_question_id BIGINT;
BEGIN
  PERFORM pg_advisory_xact_lock(
    hashtextextended('pcell:event-question:' || p_event_id::TEXT || ':' || p_ip_hash, 0)
  );

  IF NOT EXISTS (
    SELECT 1 FROM pcell_events
    WHERE id = p_event_id AND status = 'published'
  ) THEN
    RETURN QUERY SELECT 'event_unavailable'::TEXT, NULL::BIGINT;
    RETURN;
  END IF;

  SELECT count(*)::INTEGER INTO v_count
  FROM pcell_event_questions
  WHERE event_id = p_event_id
    AND submitter_ip_hash = p_ip_hash
    AND created_at > now() - interval '24 hours';

  IF v_count >= 5 THEN
    RETURN QUERY SELECT 'rate_limited'::TEXT, NULL::BIGINT;
    RETURN;
  END IF;

  INSERT INTO pcell_event_questions(
    event_id, display_name, question, is_anonymous, submitter_ip_hash
  )
  VALUES (
    p_event_id,
    CASE WHEN p_is_anonymous THEN NULL ELSE NULLIF(p_display_name, '') END,
    p_question,
    p_is_anonymous,
    p_ip_hash
  )
  RETURNING id INTO v_question_id;

  RETURN QUERY SELECT 'accepted'::TEXT, v_question_id;
END;
$$;

CREATE OR REPLACE FUNCTION pcell_submit_event(
  p_title TEXT,
  p_description TEXT,
  p_organizer TEXT,
  p_organizer_email TEXT,
  p_start_at TIMESTAMPTZ,
  p_end_at TIMESTAMPTZ,
  p_timezone TEXT,
  p_event_format TEXT,
  p_venue TEXT,
  p_country TEXT,
  p_modalities TEXT[],
  p_event_url TEXT,
  p_registration_url TEXT,
  p_meeting_url TEXT,
  p_submitted_by_email TEXT,
  p_ip_hash TEXT
) RETURNS TABLE(result TEXT, event_id BIGINT)
LANGUAGE plpgsql
AS $$
DECLARE
  v_count INTEGER;
  v_event_id BIGINT;
BEGIN
  PERFORM pg_advisory_xact_lock(
    hashtextextended('pcell:event-submission:' || p_ip_hash, 0)
  );

  SELECT count(*)::INTEGER INTO v_count
  FROM pcell_events
  WHERE submitter_ip_hash = p_ip_hash
    AND created_at > now() - interval '24 hours';

  IF v_count >= 5 THEN
    RETURN QUERY SELECT 'rate_limited'::TEXT, NULL::BIGINT;
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pcell_events
    WHERE lower(event_url) = lower(p_event_url)
      AND status IN ('pending_review', 'published')
  ) THEN
    RETURN QUERY SELECT 'duplicate'::TEXT, NULL::BIGINT;
    RETURN;
  END IF;

  INSERT INTO pcell_events(
    title, description, organizer, organizer_email, start_at, end_at,
    timezone, event_format, venue, country, modalities, event_url,
    registration_url, meeting_url, submitted_by_email, submitter_ip_hash
  )
  VALUES (
    p_title, p_description, p_organizer, p_organizer_email, p_start_at, p_end_at,
    p_timezone, p_event_format, p_venue, p_country, p_modalities, p_event_url,
    p_registration_url, p_meeting_url, p_submitted_by_email, p_ip_hash
  )
  RETURNING id INTO v_event_id;

  RETURN QUERY SELECT 'accepted'::TEXT, v_event_id;
EXCEPTION
  WHEN unique_violation THEN
    RETURN QUERY SELECT 'duplicate'::TEXT, NULL::BIGINT;
END;
$$;
