-- Editorial moderation metadata for submitted and imported CGT opportunities.
ALTER TABLE pcell_opportunities
  ADD COLUMN IF NOT EXISTS review_note TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_by TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
