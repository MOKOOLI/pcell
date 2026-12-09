import unittest
from collectors.story_verification import summarize_group, detect_potential_conflicts

def row(host, title, summary="", tier="secondary"):
    return {"title_en": title, "summary_en": summary, "original_url": "https://" + host + "/story",
            "source_name": host, "published_at": None,
            "tags": ["publisher-host:" + host, "evidence-tier:" + tier]}

class StoryVerificationTests(unittest.TestCase):
    def test_two_independent_media_sources_are_corroborated(self):
        result = summarize_group([row("a.example", "CAR-T trial reports results"), row("b.example", "CAR-T trial reports results")])
        self.assertEqual(result["verification_status"], "corroborated")
        self.assertEqual(result["distinct_sources"], 2)

    def test_google_news_aggregator_is_not_counted_as_publisher(self):
        result = summarize_group([row("news.google.com", "Cell therapy update", tier="aggregator")])
        self.assertEqual(result["distinct_sources"], 0)
        self.assertEqual(result["verification_status"], "unverified")

    def test_repeated_items_from_same_publisher_count_once(self):
        result = summarize_group([row("a.example", "Update"), row("a.example", "Update again")])
        self.assertEqual(result["distinct_sources"], 1)
        self.assertEqual(result["verification_status"], "single-source")

    def test_primary_plus_independent_source_is_corroborated(self):
        result = summarize_group([row("fda.gov", "Regulatory decision", tier="primary"), row("news.example", "Regulatory decision")])
        self.assertEqual(result["verification_status"], "corroborated")
        self.assertEqual(result["primary_count"], 1)

    def test_opposing_endpoint_phrases_flag_potential_conflict(self):
        result = detect_potential_conflicts([row("a.example", "Trial met its primary endpoint"), row("b.example", "Trial failed to meet its primary endpoint")])
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["type"], "trial_primary_endpoint")
        self.assertEqual(result[0]["interpretation"], "potential-narrative-conflict")

    def test_same_publisher_does_not_create_cross_source_conflict(self):
        self.assertEqual(detect_potential_conflicts([row("a.example", "Trial met its primary endpoint"), row("a.example", "Trial failed to meet its primary endpoint")]), [])

    def test_ambiguous_single_article_is_not_treated_as_conflict(self):
        self.assertEqual(detect_potential_conflicts([row("a.example", "Trial met its primary endpoint but failed to meet primary endpoint"), row("b.example", "Trial results published")]), [])

if __name__ == "__main__":
    unittest.main()
