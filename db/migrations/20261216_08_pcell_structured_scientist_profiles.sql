-- Structured, consent-based scientific profile fields.
-- Additive migration; existing profiles remain valid and empty fields stay NULL/empty.
ALTER TABLE pcell_scientist_profiles
  ADD COLUMN IF NOT EXISTS researcher_id TEXT,
  ADD COLUMN IF NOT EXISTS lab_skills TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS career_history TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS publication_links TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS collaboration_interests TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

CREATE INDEX IF NOT EXISTS pcell_scientist_profiles_lab_skills_gin_idx
  ON pcell_scientist_profiles USING GIN (lab_skills);
CREATE INDEX IF NOT EXISTS pcell_scientist_profiles_collaboration_interests_gin_idx
  ON pcell_scientist_profiles USING GIN (collaboration_interests);

COMMENT ON COLUMN pcell_scientist_profiles.researcher_id IS 'Optional Scopus Author ID, Web of Science ResearcherID, or other researcher identifier; label is supplied by the profile owner.';
COMMENT ON COLUMN pcell_scientist_profiles.lab_skills IS 'Laboratory and technical skills explicitly supplied by the profile owner.';
COMMENT ON COLUMN pcell_scientist_profiles.career_history IS 'Short career or appointment entries explicitly supplied by the profile owner.';
COMMENT ON COLUMN pcell_scientist_profiles.publication_links IS 'HTTPS links to publications or researcher publication lists supplied by the profile owner.';
COMMENT ON COLUMN pcell_scientist_profiles.collaboration_interests IS 'Research topics or collaboration areas explicitly supplied by the profile owner.';
