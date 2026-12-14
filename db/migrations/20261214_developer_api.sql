-- PCELL Developer API: hashed credentials, daily quotas and minimal usage audit.
CREATE TABLE IF NOT EXISTS pcell_api_keys (
  key_hash TEXT PRIMARY KEY,
  key_prefix TEXT NOT NULL,
  name TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'developer',
  daily_limit INTEGER NOT NULL DEFAULT 1000 CHECK (daily_limit > 0),
  scopes TEXT[] NOT NULL DEFAULT ARRAY['*']::text[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  usage_date DATE,
  requests_today INTEGER NOT NULL DEFAULT 0 CHECK (requests_today >= 0)
);
CREATE INDEX IF NOT EXISTS idx_pcell_api_keys_active ON pcell_api_keys (created_at DESC) WHERE revoked_at IS NULL;
CREATE TABLE IF NOT EXISTS pcell_api_usage (
  id BIGSERIAL PRIMARY KEY,
  key_prefix TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  status_code INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pcell_api_usage_key_created ON pcell_api_usage (key_prefix, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pcell_api_usage_created ON pcell_api_usage (created_at DESC);
