import unittest

from collectors.common import canonicalize_url, find_duplicate_story_candidates, _conflict_update_assignments, reset_collector_metrics, collector_metrics, _accumulate_collector_metrics, record_collector_metrics


class CanonicalizeUrlTests(unittest.TestCase):

    def test_source_evidence_tier_uses_conservative_host_boundaries(self):
        from collectors.common import source_evidence_tier

        self.assertEqual(source_evidence_tier("https://www.fda.gov/news-events"), "primary")
        self.assertEqual(source_evidence_tier("https://clinicaltrials.gov/study/NCT00000000"), "primary")
        self.assertEqual(source_evidence_tier("https://pubmed.ncbi.nlm.nih.gov/12345/"), "research")
        self.assertEqual(source_evidence_tier("https://www.reuters.com/business/healthcare"), "secondary")
        self.assertEqual(source_evidence_tier("https://fda.gov.example.com/fake"), "unknown")
        self.assertEqual(source_evidence_tier("https://example-fda.gov/article"), "primary")
        self.assertEqual(source_evidence_tier("https://www.nature.com/articles/example"), "unknown")
        self.assertEqual(source_evidence_tier("https://news.google.com/rss"), "aggregator")
        self.assertEqual(source_evidence_tier("javascript://fda.gov/payload"), "unknown")
        self.assertEqual(source_evidence_tier("ftp://clinicaltrials.gov/study/NCT00000000"), "unknown")
        self.assertEqual(source_evidence_tier("https://fda.gov@evil.example/story"), "unknown")
        self.assertEqual(source_evidence_tier("https://fda.gov:invalid/story"), "unknown")

    def test_public_metric_recorder_supports_non_news_collectors(self):
        reset_collector_metrics()
        record_collector_metrics(records_seen=12, records_inserted=3, records_updated=2)
        self.assertEqual(
            collector_metrics(),
            {"records_seen": 12, "records_inserted": 3, "records_updated": 2},
        )
        reset_collector_metrics()

    def test_collector_metrics_accumulate_seen_inserted_and_updated_counts(self):
        reset_collector_metrics()
        _accumulate_collector_metrics(records_seen=10, records_inserted=6, records_updated=2)
        _accumulate_collector_metrics(records_seen=4, records_inserted=1, records_updated=3)
        self.assertEqual(
            collector_metrics(),
            {"records_seen": 14, "records_inserted": 7, "records_updated": 5},
        )
        reset_collector_metrics()
        self.assertEqual(
            collector_metrics(),
            {"records_seen": 0, "records_inserted": 0, "records_updated": 0},
        )

    def test_upsert_preserves_existing_values_when_incoming_fields_are_blank(self):
        assignments = _conflict_update_assignments()
        self.assertIn("title_en=COALESCE(NULLIF(BTRIM(EXCLUDED.title_en), ''), news_items.title_en)", assignments)
        self.assertIn("summary_en=COALESCE(NULLIF(BTRIM(EXCLUDED.summary_en), ''), news_items.summary_en)", assignments)
        self.assertIn("image_url=COALESCE(NULLIF(BTRIM(EXCLUDED.image_url), ''), news_items.image_url)", assignments)
        self.assertIn("published_at=COALESCE(EXCLUDED.published_at, news_items.published_at)", assignments)
        self.assertIn("patent_grant_date=COALESCE(EXCLUDED.patent_grant_date, news_items.patent_grant_date)", assignments)
        self.assertIn("THEN EXCLUDED.conditions ELSE news_items.conditions END", assignments)
        self.assertIn("COALESCE(news_items.tags, ARRAY[]::text[]) || COALESCE(EXCLUDED.tags, ARRAY[]::text[])", assignments)

    def test_collector_health_schema_and_production_workflow_are_guarded(self):
        from pathlib import Path

        root = Path(__file__).resolve().parents[1]
        migrations = (root / "collectors" / "migrations.py").read_text(encoding="utf-8")
        health = (root / "collectors" / "health.py").read_text(encoding="utf-8")
        workflow = (root / ".github" / "workflows" / "collect-production.yml").read_text(encoding="utf-8")
        runner = (root / "collectors" / "run_all.py").read_text(encoding="utf-8")
        for metric in ("records_seen", "records_inserted", "records_updated"):
            self.assertIn(metric, migrations)
            self.assertIn(metric, health)
        self.assertIn("PCELL_PRODUCTION_COLLECTOR_ENABLED", workflow)
        self.assertIn("confirm_production", workflow)
        self.assertIn("PCELL_PRODUCTION_COLLECTOR_ENABLED", runner)
        self.assertIn("has_table_privilege", runner)
        self.assertIn("has_sequence_privilege", runner)
        self.assertIn("story_evidence_groups", runner)
        self.assertIn("public.provider_runs", runner)
        self.assertIn("public.intelligence_sources", runner)
        self.assertIn("CREATE TABLE IF NOT EXISTS provider_runs", migrations)
        self.assertIn("CREATE TABLE IF NOT EXISTS intelligence_sources", migrations)
        self.assertIn("CREATE TABLE IF NOT EXISTS daily_briefings", migrations)
        self.assertIn("Preview connection is required", runner)
        self.assertIn("Preview Neon branch", runner)
        self.assertIn('"PCELL_PREVIEW_DATABASE_URL",\n          )', workflow)

    def test_database_schema_accepts_research_and_preprint_source_types(self):
        from pathlib import Path

        root = Path(__file__).resolve().parents[1]
        schema = (root / "db" / "schema.sql").read_text(encoding="utf-8")
        migration = (root / "collectors" / "migrations.py").read_text(encoding="utf-8")
        for source_type in ("research", "preprint"):
            self.assertIn(source_type, schema)
            self.assertIn(source_type, migration)
        self.assertIn("DO $$ BEGIN", migration)
        self.assertIn("END " + "$", migration)
        self.assertIn("patent_grant_date DATE", schema)
        self.assertIn("ADD COLUMN IF NOT EXISTS patent_grant_date DATE", migration)

    def test_removes_tracking_parameters_and_fragment(self):
        self.assertEqual(
            canonicalize_url("HTTPS://Example.ORG:443/article?id=42&utm_source=newsletter&fbclid=abc#section"),
            "https://example.org/article?id=42",
        )

    def test_preserves_non_tracking_query_parameters(self):
        self.assertEqual(
            canonicalize_url("https://example.org/study?query=CAR-T&page=2"),
            "https://example.org/study?query=CAR-T&page=2",
        )

    def test_preserves_record_identifiers_in_query(self):
        self.assertEqual(
            canonicalize_url("https://example.org/article?id=42&article=cell"),
            "https://example.org/article?id=42&article=cell",
        )

    def test_removes_root_slash_noise_and_default_http_port(self):
        self.assertEqual(canonicalize_url("http://EXAMPLE.org:80"), "http://example.org/")

    def test_groups_same_headline_from_distinct_sources_within_window(self):
        records = [
            {"title_en": "Company reports positive CAR-T trial results - Publisher A",
             "original_url": "https://publisher-a.example/story?utm_source=rss",
             "source_name": "Publisher A", "published_at": "2026-12-01T10:00:00Z"},
            {"title_en": "Company reports positive CAR-T trial results | Publisher B",
             "original_url": "https://publisher-b.example/story",
             "source_name": "Publisher B", "published_at": "2026-12-10T10:00:00Z"},
        ]
        groups = find_duplicate_story_candidates(records)
        self.assertEqual(len(groups), 1)
        self.assertEqual(groups[0]["record_count"], 2)
        self.assertEqual(groups[0]["sources"], ["Publisher A", "Publisher B"])
        self.assertTrue(groups[0]["review_only"])

    def test_does_not_group_same_headline_outside_date_window(self):
        records = [
            {"title_en": "Company reports positive CAR-T trial results",
             "original_url": "https://publisher-a.example/story", "published_at": "2026-01-01"},
            {"title_en": "Company reports positive CAR-T trial results",
             "original_url": "https://publisher-b.example/story", "published_at": "2026-03-15"},
        ]
        self.assertEqual(find_duplicate_story_candidates(records), [])

    def test_requires_distinct_urls_and_parseable_publication_dates(self):
        same_url = [
            {"title_en": "Company reports positive CAR-T trial results",
             "original_url": "https://publisher.example/story?utm_source=a", "published_at": "2026-12-01"},
            {"title_en": "Company reports positive CAR-T trial results",
             "original_url": "https://publisher.example/story?utm_source=b", "published_at": "2026-12-02"},
        ]
        missing_date = [
            {"title_en": "Company reports positive CAR-T trial results", "original_url": "https://publisher-a.example/story"},
            {"title_en": "Company reports positive CAR-T trial results", "original_url": "https://publisher-b.example/story"},
        ]
        self.assertEqual(find_duplicate_story_candidates(same_url), [])
        self.assertEqual(find_duplicate_story_candidates(missing_date), [])

    def test_duplicate_window_does_not_chain_from_the_previous_record(self):
        records = [
            {"title_en": "Company reports positive CAR-T trial results",
             "original_url": "https://publisher-a.example/story", "published_at": "2026-12-01T10:00:00Z"},
            {"title_en": "Company reports positive CAR-T trial results",
             "original_url": "https://publisher-b.example/story", "published_at": "2026-12-20T10:00:00Z"},
            {"title_en": "Company reports positive CAR-T trial results",
             "original_url": "https://publisher-c.example/story", "published_at": "2027-01-01T10:00:00Z"},
        ]
        groups = find_duplicate_story_candidates(records, window_days=30)
        self.assertEqual(len(groups), 1)
        self.assertEqual(groups[0]["record_count"], 2)
        self.assertEqual(
            {record["original_url"] for record in groups[0]["records"]},
            {"https://publisher-a.example/story", "https://publisher-b.example/story"},
        )

    def test_duplicate_candidates_normalize_mixed_timezones(self):
        records = [
            {"title_en": "Company reports positive CAR-T trial results",
             "original_url": "https://publisher-a.example/story", "published_at": "2026-12-01T10:00:00Z"},
            {"title_en": "Company reports positive CAR-T trial results",
             "original_url": "https://publisher-b.example/story", "published_at": "2026-12-01T05:00:00-05:00"},
        ]
        groups = find_duplicate_story_candidates(records)
        self.assertEqual(len(groups), 1)
        self.assertEqual(groups[0]["record_count"], 2)

    def test_rejects_negative_or_non_integer_window(self):
        with self.assertRaises(ValueError):
            find_duplicate_story_candidates([], window_days=-1)
        with self.assertRaises(ValueError):
            find_duplicate_story_candidates([], window_days=1.5)

    def test_leaves_non_http_and_malformed_urls_unchanged(self):
        self.assertEqual(canonicalize_url("doi:10.1000/example"), "doi:10.1000/example")
        self.assertEqual(canonicalize_url("not a url"), "not a url")
        self.assertIsNone(canonicalize_url(None))


if __name__ == "__main__":
    unittest.main()


class SourceEvidenceTierPersistenceTests(unittest.TestCase):
    def test_source_evidence_tier_is_preserved_on_conflict(self):
        assignments = _conflict_update_assignments()
        self.assertIn("source_evidence_tier=COALESCE(EXCLUDED.source_evidence_tier, news_items.source_evidence_tier)", assignments)
