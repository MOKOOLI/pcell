-- Stable, explainable category for each observed ClinicalTrials.gov field change.
-- Additive and backward-compatible; legacy trial_change_events remain unchanged.
ALTER TABLE trial_field_change_events
  ADD COLUMN IF NOT EXISTS event_category TEXT NOT NULL DEFAULT 'other';

CREATE INDEX IF NOT EXISTS idx_trial_field_change_events_category_detected
  ON trial_field_change_events(event_category, detected_at DESC);
