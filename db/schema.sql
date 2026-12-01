CREATE TABLE IF NOT EXISTS news_items (
  id SERIAL PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_fa TEXT,
  summary_en TEXT,
  summary_fa TEXT,
  original_url TEXT NOT NULL UNIQUE,
  source_name TEXT,
  source_type TEXT NOT NULL CHECK (source_type IN ('clinical_trial','patent','journal','company','news')),
  published_at TIMESTAMPTZ,
  fetched_at TIMESTAMPTZ DEFAULT now(),
  language_original TEXT DEFAULT 'en',
  tags TEXT[] DEFAULT '{}',
  trial_phase TEXT,
  patent_number TEXT,
  company TEXT,
  image_url TEXT,
  is_translated BOOLEAN DEFAULT FALSE,
  status TEXT DEFAULT 'published',
  external_id TEXT,
  trial_status TEXT,
  study_type TEXT,
  enrollment_count INTEGER,
  start_date DATE,
  completion_date DATE,
  conditions TEXT[] NOT NULL DEFAULT '{}',
  interventions TEXT[] NOT NULL DEFAULT '{}',
  countries TEXT[] NOT NULL DEFAULT '{}',
  results_available BOOLEAN,
  source_confidence TEXT
);
CREATE INDEX IF NOT EXISTS idx_news_pub ON news_items (published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_type ON news_items (source_type, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_trial_status ON news_items(trial_status,published_at DESC) WHERE source_type='clinical_trial';
CREATE INDEX IF NOT EXISTS idx_news_external_id ON news_items(external_id) WHERE external_id IS NOT NULL;
