-- Review-only organization candidates extracted from ClinicalTrials.gov collaborators.
-- Additive migration: no canonical entity is created or merged automatically.
CREATE TABLE IF NOT EXISTS trial_collaborator_entity_candidates (
  id BIGSERIAL PRIMARY KEY,
  news_item_id INTEGER NOT NULL REFERENCES news_items(id) ON DELETE CASCADE,
  entity_key TEXT NOT NULL,
  canonical_name_candidate TEXT NOT NULL,
  match_key TEXT NOT NULL,
  source_name TEXT NOT NULL DEFAULT 'ClinicalTrials.gov',
  source_record_id TEXT NOT NULL,
  evidence_field TEXT NOT NULL,
  registry_class TEXT,
  confidence TEXT NOT NULL DEFAULT 'registry_named_collaborator',
  review_status TEXT NOT NULL DEFAULT 'unresolved'
    CHECK (review_status IN ('unresolved','accepted','rejected')),
  reviewed_by TEXT,
  review_note TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(news_item_id, match_key)
);
CREATE INDEX IF NOT EXISTS idx_trial_collaborator_candidates_review
  ON trial_collaborator_entity_candidates(review_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trial_collaborator_candidates_source_record
  ON trial_collaborator_entity_candidates(source_record_id);
