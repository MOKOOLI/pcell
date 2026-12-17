-- Separate source provenance tier from editorial/source confidence.
-- This field describes the publisher class only; it does not verify claims.
ALTER TABLE news_items
  ADD COLUMN IF NOT EXISTS source_evidence_tier TEXT NOT NULL DEFAULT 'unknown';

UPDATE news_items
SET source_evidence_tier = CASE
  WHEN lower(regexp_replace(original_url, '^https?://([^/:?#]+).*$', '\\1')) = 'news.google.com' THEN 'aggregator'
  WHEN lower(regexp_replace(original_url, '^https?://([^/:?#]+).*$', '\\1')) ~ '(^|\\.)(clinicaltrials\\.gov|who\\.int|fda\\.gov|ema\\.europa\\.eu|pmda\\.go\\.jp|tga\\.gov\\.au|gov\\.uk|gov\\.au|gov\\.cn|gov\\.in|gov\\.ir|irct\\.ir|asgct\\.org|isctglobal\\.org|esgct\\.eu|isscr\\.org|ebmt\\.org|bio\\.org)$' THEN 'primary'
  WHEN lower(regexp_replace(original_url, '^https?://([^/:?#]+).*$', '\\1')) ~ '(^|\\.)(biorxiv\\.org|medrxiv\\.org|pubmed\\.ncbi\\.nlm\\.nih\\.gov|europepmc\\.org|ebi\\.ac\\.uk)$' THEN 'research'
  WHEN lower(regexp_replace(original_url, '^https?://([^/:?#]+).*$', '\\1')) ~ '\\.(gov|go\\.jp)$' THEN 'primary'
  WHEN lower(regexp_replace(original_url, '^https?://([^/:?#]+).*$', '\\1')) ~ '(^|\\.)(reuters\\.com|statnews\\.com|fiercebiotech\\.com|endpts\\.com|biopharmadive\\.com|theguardian\\.com|bbc\\.com|bbc\\.co\\.uk)$' THEN 'secondary'
  ELSE 'unknown'
END
WHERE source_evidence_tier IS NULL OR source_evidence_tier = 'unknown';

CREATE INDEX IF NOT EXISTS idx_news_items_source_evidence_tier
  ON news_items(source_evidence_tier, published_at DESC)
  WHERE status = 'published';
