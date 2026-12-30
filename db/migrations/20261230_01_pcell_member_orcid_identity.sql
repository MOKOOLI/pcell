-- Verified ORCID identity links for authenticated PCELL members.
-- Stores only the immutable ORCID iD and local member ID; never stores ORCID tokens.
CREATE TABLE IF NOT EXISTS pcell_member_orcid_identities (
  user_id TEXT PRIMARY KEY,
  orcid_id TEXT NOT NULL UNIQUE,
  orcid_name TEXT,
  linked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT pcell_member_orcid_format CHECK (orcid_id ~ '^[0-9]{4}-[0-9]{4}-[0-9]{4}-[0-9]{3}[0-9X]$')
);
CREATE INDEX IF NOT EXISTS pcell_member_orcid_identities_orcid_idx
  ON pcell_member_orcid_identities (orcid_id);
