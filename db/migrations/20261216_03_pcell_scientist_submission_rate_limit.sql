-- Privacy-preserving daily rate limit for public scientist profile requests.
CREATE TABLE IF NOT EXISTS pcell_public_submission_limits (
  scope TEXT NOT NULL,
  subject_hash TEXT NOT NULL,
  window_start DATE NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (scope, subject_hash, window_start)
);

CREATE INDEX IF NOT EXISTS pcell_public_submission_limits_updated_idx
  ON pcell_public_submission_limits(updated_at);

CREATE OR REPLACE FUNCTION pcell_consume_public_submission_limit(
  p_scope TEXT,
  p_subject_hash TEXT,
  p_daily_limit INTEGER DEFAULT 3
) RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE v_count INTEGER;
BEGIN
  IF p_scope IS NULL OR length(p_scope) < 1 OR length(p_scope) > 80
     OR p_subject_hash IS NULL OR length(p_subject_hash) <> 64
     OR p_daily_limit < 1 OR p_daily_limit > 100 THEN
    RAISE EXCEPTION 'invalid_rate_limit_input';
  END IF;

  INSERT INTO pcell_public_submission_limits(scope, subject_hash, window_start, request_count, updated_at)
  VALUES (p_scope, p_subject_hash, CURRENT_DATE, 1, now())
  ON CONFLICT (scope, subject_hash, window_start)
  DO UPDATE SET request_count = pcell_public_submission_limits.request_count + 1,
                updated_at = now()
  RETURNING request_count INTO v_count;

  RETURN v_count;
END;
$$;

