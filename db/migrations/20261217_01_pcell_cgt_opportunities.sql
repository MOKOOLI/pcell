-- PCELL CGT opportunities, career listings and investable project proposals.
-- Additive only. All public records require editorial review and explicit CGT relevance.
CREATE TABLE IF NOT EXISTS pcell_opportunities (
  id BIGSERIAL PRIMARY KEY,
  opportunity_type TEXT NOT NULL CHECK (opportunity_type IN (
    'job','internship','phd','postdoc','scholarship','grant','investment_project','partnership','collaboration','training'
  )),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 8 AND 240),
  title_fa TEXT,
  summary TEXT NOT NULL CHECK (char_length(summary) BETWEEN 30 AND 5000),
  summary_fa TEXT,
  modalities TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  organization TEXT,
  country TEXT,
  remote BOOLEAN NOT NULL DEFAULT FALSE,
  project_stage TEXT,
  funding_amount NUMERIC(18,2),
  funding_currency CHAR(3),
  deadline TIMESTAMPTZ,
  source_url TEXT,
  application_url TEXT,
  contact_email TEXT,
  submitter_name TEXT NOT NULL,
  submitter_email TEXT NOT NULL,
  consent_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review','published','rejected','expired')),
  verified_at TIMESTAMPTZ,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (funding_amount IS NULL OR funding_amount >= 0)
);
CREATE INDEX IF NOT EXISTS pcell_opportunities_public_idx
  ON pcell_opportunities (opportunity_type, deadline, created_at DESC)
  WHERE status='published';
CREATE INDEX IF NOT EXISTS pcell_opportunities_review_idx
  ON pcell_opportunities (status, created_at DESC);
CREATE INDEX IF NOT EXISTS pcell_opportunities_modalities_idx
  ON pcell_opportunities USING GIN (modalities);
