-- Safe registration function: serializes capacity checks per event.
CREATE OR REPLACE FUNCTION pcell_register_event(
  p_event_id BIGINT,
  p_full_name TEXT,
  p_email TEXT,
  p_institution TEXT,
  p_country TEXT,
  p_consent BOOLEAN
) RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  v_event pcell_events%ROWTYPE;
  v_count INTEGER;
BEGIN
  IF NOT p_consent THEN RAISE EXCEPTION 'consent_required'; END IF;
  PERFORM pg_advisory_xact_lock(74123, p_event_id::INTEGER);
  SELECT * INTO v_event FROM pcell_events WHERE id=p_event_id AND status='published' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'event_unavailable'; END IF;
  IF NOT COALESCE(v_event.registration_open, TRUE) THEN RAISE EXCEPTION 'registration_closed'; END IF;
  IF v_event.registration_deadline IS NOT NULL AND v_event.registration_deadline <= now() THEN
    RAISE EXCEPTION 'registration_closed';
  END IF;
  SELECT count(*)::INTEGER INTO v_count FROM pcell_event_registrations
    WHERE event_id=p_event_id AND registration_status IN ('registered','waitlisted');
  IF v_event.capacity IS NOT NULL AND v_count >= v_event.capacity THEN
    INSERT INTO pcell_event_registrations(event_id,full_name,email,institution,country,registration_status,consent_at)
    VALUES(p_event_id,p_full_name,p_email,p_institution,p_country,'waitlisted',now());
    RETURN 'waitlisted';
  END IF;
  INSERT INTO pcell_event_registrations(event_id,full_name,email,institution,country,registration_status,consent_at)
  VALUES(p_event_id,p_full_name,p_email,p_institution,p_country,'registered',now());
  RETURN 'registered';
EXCEPTION WHEN unique_violation THEN
  RETURN 'already_registered';
END;
$$;
