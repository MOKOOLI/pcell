-- PCELL private scientific messaging v1.
-- Additive schema only. No public access to messages or member identifiers.
ALTER TABLE pcell_scientist_profiles
  ADD COLUMN IF NOT EXISTS auth_user_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS pcell_scientist_profiles_auth_user_unique
  ON pcell_scientist_profiles(auth_user_id) WHERE auth_user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS pcell_member_conversations (
  id BIGSERIAL PRIMARY KEY,
  participant_a TEXT NOT NULL,
  participant_b TEXT NOT NULL,
  initiator_user_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','blocked','closed')),
  blocked_by_user_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (participant_a < participant_b),
  CHECK (initiator_user_id = participant_a OR initiator_user_id = participant_b),
  CHECK (blocked_by_user_id IS NULL OR blocked_by_user_id = participant_a OR blocked_by_user_id = participant_b),
  UNIQUE (participant_a, participant_b)
);
CREATE INDEX IF NOT EXISTS pcell_member_conversations_a_idx
  ON pcell_member_conversations(participant_a,updated_at DESC);
CREATE INDEX IF NOT EXISTS pcell_member_conversations_b_idx
  ON pcell_member_conversations(participant_b,updated_at DESC);

CREATE TABLE IF NOT EXISTS pcell_member_messages (
  id BIGSERIAL PRIMARY KEY,
  conversation_id BIGINT NOT NULL REFERENCES pcell_member_conversations(id) ON DELETE CASCADE,
  sender_user_id TEXT NOT NULL,
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ,
  CHECK (length(trim(body)) > 0)
);
CREATE INDEX IF NOT EXISTS pcell_member_messages_conversation_idx
  ON pcell_member_messages(conversation_id,created_at DESC);

CREATE TABLE IF NOT EXISTS pcell_member_message_rate_limits (
  user_id_hash TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY(user_id_hash,window_start)
);
CREATE OR REPLACE FUNCTION pcell_consume_member_message_limit(
  p_user_id_hash TEXT,
  p_limit INTEGER DEFAULT 30
) RETURNS INTEGER LANGUAGE plpgsql AS $$
DECLARE v_count INTEGER;
BEGIN
  IF p_user_id_hash IS NULL OR length(p_user_id_hash) <> 64 OR p_limit < 1 OR p_limit > 200 THEN
    RAISE EXCEPTION 'invalid_message_rate_limit_input';
  END IF;
  INSERT INTO pcell_member_message_rate_limits(user_id_hash,window_start,request_count,updated_at)
  VALUES(p_user_id_hash,date_trunc('hour',now()),1,now())
  ON CONFLICT(user_id_hash,window_start)
  DO UPDATE SET request_count=pcell_member_message_rate_limits.request_count+1,updated_at=now()
  RETURNING request_count INTO v_count;
  RETURN v_count;
END;
$$;
