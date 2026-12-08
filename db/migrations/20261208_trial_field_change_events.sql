-- PCELL Preview-safe migration: field-level ClinicalTrials.gov change history.
-- Additive and idempotent. Apply to the isolated Preview branch first.
-- Production must remain untouched until separately reviewed and approved.

CREATE TABLE IF NOT EXISTS trial_field_change_events (
    id BIGSERIAL PRIMARY KEY,
    external_id TEXT NOT NULL,
    original_url TEXT NOT NULL,
    company TEXT,
    source_name TEXT,
    field_name TEXT NOT NULL,
    old_value JSONB,
    new_value JSONB,
    detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trial_field_change_events_detected_at
    ON trial_field_change_events (detected_at DESC);

CREATE INDEX IF NOT EXISTS idx_trial_field_change_events_external_id_detected_at
    ON trial_field_change_events (external_id, detected_at DESC);
