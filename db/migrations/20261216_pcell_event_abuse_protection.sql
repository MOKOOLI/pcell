ALTER TABLE pcell_event_registrations ADD COLUMN IF NOT EXISTS submitter_ip_hash TEXT;
ALTER TABLE pcell_event_questions ADD COLUMN IF NOT EXISTS submitter_ip_hash TEXT;
CREATE INDEX IF NOT EXISTS pcell_event_registrations_ip_idx ON pcell_event_registrations(event_id,submitter_ip_hash,created_at DESC);
CREATE INDEX IF NOT EXISTS pcell_event_questions_ip_idx ON pcell_event_questions(event_id,submitter_ip_hash,created_at DESC);

CREATE OR REPLACE FUNCTION pcell_register_event(
  p_event_id BIGINT,
  p_full_name TEXT,
  p_email TEXT,
  p_institution TEXT,
  p_country TEXT,
  p_consent BOOLEAN,
  p_ip_hash TEXT
) RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE v_event pcell_events%ROWTYPE; v_count INTEGER; v_ip_count INTEGER;
BEGIN
  IF NOT p_consent THEN RAISE EXCEPTION 'consent_required'; END IF;
  PERFORM pg_advisory_xact_lock(74123, p_event_id::INTEGER);
  SELECT * INTO v_event FROM pcell_events WHERE id=p_event_id AND status='published' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'event_unavailable'; END IF;
  IF NOT COALESCE(v_event.registration_open, TRUE) OR (v_event.registration_deadline IS NOT NULL AND v_event.registration_deadline <= now()) THEN
    RAISE EXCEPTION 'registration_closed';
  END IF;
  SELECT count(*)::INTEGER INTO v_ip_count FROM pcell_event_registrations
    WHERE event_id=p_event_id AND submitter_ip_hash=p_ip_hash AND created_at > now()-interval '24 hours';
  IF v_ip_count >= 10 THEN RAISE EXCEPTION 'rate_limited'; END IF;
  SELECT count(*)::INTEGER INTO v_count FROM pcell_event_registrations
    WHERE event_id=p_event_id AND registration_status IN ('registered','waitlisted');
  IF v_event.capacity IS NOT NULL AND v_count >= v_event.capacity THEN
    INSERT INTO pcell_event_registrations(event_id,full_name,email,institution,country,registration_status,consent_at,submitter_ip_hash)
    VALUES(p_event_id,p_full_name,p_email,p_institution,p_country,'waitlisted',now(),p_ip_hash);
    RETURN 'waitlisted';
  END IF;
  INSERT INTO pcell_event_registrations(event_id,full_name,email,institution,country,registration_status,consent_at,submitter_ip_hash)
  VALUES(p_event_id,p_full_name,p_email,p_institution,p_country,'registered',now(),p_ip_hash);
  RETURN 'registered';
EXCEPTION WHEN unique_violation THEN RETURN 'already_registered';
END;
$$;
