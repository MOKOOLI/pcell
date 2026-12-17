-- PCELL Research Collaboration Board v1.
-- Additive schema. Public readers see published opportunities only.
CREATE TABLE IF NOT EXISTS pcell_collaboration_opportunities (
 id BIGSERIAL PRIMARY KEY,
 owner_user_id TEXT NOT NULL,
 owner_profile_id BIGINT NOT NULL REFERENCES pcell_scientist_profiles(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK (char_length(title) BETWEEN 12 AND 180),
 summary TEXT NOT NULL CHECK (char_length(summary) BETWEEN 40 AND 5000),
 opportunity_type TEXT NOT NULL CHECK (opportunity_type IN ('research','clinical','data_analysis','grant','publication','training','industry')),
 research_areas TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
 skills TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
 institution TEXT,
 country TEXT,
 commitment TEXT CHECK (commitment IS NULL OR char_length(commitment) <= 120),
 deadline TIMESTAMPTZ,
 status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review','published','paused','closed','rejected')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CHECK (cardinality(research_areas) <= 12),
 CHECK (cardinality(skills) <= 20)
);
CREATE INDEX IF NOT EXISTS pcell_collaboration_opportunities_public_idx
 ON pcell_collaboration_opportunities(status,deadline,created_at DESC)
 WHERE status='published';
CREATE INDEX IF NOT EXISTS pcell_collaboration_opportunities_owner_idx
 ON pcell_collaboration_opportunities(owner_user_id,created_at DESC);

CREATE TABLE IF NOT EXISTS pcell_collaboration_applications (
 id BIGSERIAL PRIMARY KEY,
 opportunity_id BIGINT NOT NULL REFERENCES pcell_collaboration_opportunities(id) ON DELETE CASCADE,
 applicant_user_id TEXT NOT NULL,
 applicant_profile_id BIGINT REFERENCES pcell_scientist_profiles(id) ON DELETE SET NULL,
 message TEXT NOT NULL CHECK (char_length(message) BETWEEN 30 AND 3000),
 status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined','withdrawn')),
 owner_response TEXT CHECK (owner_response IS NULL OR char_length(owner_response) <= 2000),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(opportunity_id,applicant_user_id)
);
CREATE INDEX IF NOT EXISTS pcell_collaboration_applications_owner_idx
 ON pcell_collaboration_applications(opportunity_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS pcell_collaboration_applications_member_idx
 ON pcell_collaboration_applications(applicant_user_id,created_at DESC);

CREATE TABLE IF NOT EXISTS pcell_collaboration_rate_limits (
 user_id_hash TEXT NOT NULL,
 window_start TIMESTAMPTZ NOT NULL,
 request_count INTEGER NOT NULL DEFAULT 0 CHECK(request_count>=0),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id_hash,window_start)
);
CREATE OR REPLACE FUNCTION pcell_consume_collaboration_limit(p_user_id_hash TEXT,p_limit INTEGER DEFAULT 5)
RETURNS INTEGER LANGUAGE plpgsql AS $$
DECLARE v_count INTEGER;
BEGIN
 IF p_user_id_hash IS NULL OR length(p_user_id_hash)<>64 OR p_limit<1 OR p_limit>50 THEN
  RAISE EXCEPTION 'invalid_collaboration_rate_limit_input';
 END IF;
 INSERT INTO pcell_collaboration_rate_limits(user_id_hash,window_start,request_count,updated_at)
 VALUES(p_user_id_hash,date_trunc('hour',now()),1,now())
 ON CONFLICT(user_id_hash,window_start)
 DO UPDATE SET request_count=pcell_collaboration_rate_limits.request_count+1,updated_at=now()
 RETURNING request_count INTO v_count;
 RETURN v_count;
END;
$$;
