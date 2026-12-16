-- EU Funding & Tenders public API provenance for imported opportunity records.
ALTER TABLE pcell_opportunities
  ADD COLUMN IF NOT EXISTS source_key TEXT,
  ADD COLUMN IF NOT EXISTS external_id TEXT,
  ADD COLUMN IF NOT EXISTS source_attribution TEXT;
ALTER TABLE pcell_opportunities
  ALTER COLUMN submitter_name DROP NOT NULL,
  ALTER COLUMN submitter_email DROP NOT NULL,
  ALTER COLUMN consent_at DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS pcell_opportunities_source_external_uidx
  ON pcell_opportunities(source_key, external_id)
  WHERE source_key IS NOT NULL AND external_id IS NOT NULL;
