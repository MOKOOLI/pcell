import unittest

from collectors.story_verification import summarize_group


class StoryVerificationTests(unittest.TestCase):
    def test_two_independent_media_sources_are_corroborated(self):
        rows = [
            {"title_en": "CAR-T trial reports results", "original_url": "https://a.example/x",
             "source_name": "Feed A", "published_at": None,
             "tags": ["publisher-host:a.example", "evidence-tier:secondary"]},
            {"title_en": "CAR-T trial reports results", "original_url": "https://b.example/y",
             "source_name": "Feed B", "published_at": None,
             "tags": ["publisher-host:b.example", "evidence-tier:secondary"]},
        ]
        result = summarize_group(rows)
        self.assertEqual(result["verification_status"], "corroborated")
        self.assertEqual(result["distinct_sources"], 2)

    def test_google_news_aggregator_is_not_counted_as_publisher(self):
        rows = [
            {"title_en": "Cell therapy update", "original_url": "https://news.google.com/x",
             "source_name": "Google News", "published_at": None,
             "tags": ["publisher-host:news.google.com", "evidence-tier:aggregator"]},
        ]
        result = summarize_group(rows)
        self.assertEqual(result["distinct_sources"], 0)
        self.assertEqual(result["verification_status"], "unverified")

    def test_repeated_items_from_same_publisher_count_once(self):
        rows = [
            {"title_en": "Update", "original_url": "https://a.example/1",
             "source_name": "Feed A", "published_at": None,
             "tags": ["publisher-host:a.example", "evidence-tier:secondary"]},
            {"title_en": "Update", "original_url": "https://a.example/2",
             "source_name": "Feed B", "published_at": None,
             "tags": ["publisher-host:a.example", "evidence-tier:secondary"]},
        ]
        result = summarize_group(rows)
        self.assertEqual(result["distinct_sources"], 1)
        self.assertEqual(result["verification_status"], "single-source")

    def test_primary_plus_independent_source_is_corroborated(self):
        rows = [
            {"title_en": "Regulatory decision", "original_url": "https://fda.gov/a",
             "source_name": "Regulator", "published_at": None,
             "tags": ["publisher-host:fda.gov", "evidence-tier:primary"]},
            {"title_en": "Regulatory decision", "original_url": "https://news.example/a",
             "source_name": "Media", "published_at": None,
             "tags": ["publisher-host:news.example", "evidence-tier:secondary"]},
        ]
        result = summarize_group(rows)
        self.assertEqual(result["verification_status"], "corroborated")
        self.assertEqual(result["primary_count"], 1)


if __name__ == "__main__":
    unittest.main()
