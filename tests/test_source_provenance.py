import unittest

from collectors.common import source_evidence_tier, source_host_tag, story_candidate_tag


class SourceProvenanceTests(unittest.TestCase):
    def test_official_regulator_is_primary(self):
        self.assertEqual(
            source_evidence_tier("https://www.fda.gov/vaccines-blood-biologics"),
            "primary",
        )

    def test_trial_registry_is_primary(self):
        self.assertEqual(
            source_evidence_tier("https://clinicaltrials.gov/api/v2/studies"),
            "primary",
        )

    def test_preprint_repository_is_research(self):
        self.assertEqual(
            source_evidence_tier("https://www.biorxiv.org/content/10.1101/example"),
            "research",
        )

    def test_known_media_is_secondary(self):
        self.assertEqual(
            source_evidence_tier("https://www.reuters.com/business/healthcare"),
            "secondary",
        )

    def test_news_aggregator_is_not_primary_evidence(self):
        self.assertEqual(
            source_evidence_tier("https://news.google.com/rss/articles/example"),
            "aggregator",
        )

    def test_unrecognized_host_stays_unknown(self):
        self.assertEqual(source_evidence_tier("https://example.org/story"), "unknown")

    def test_official_domain_lookalike_is_not_primary(self):
        self.assertEqual(
            source_evidence_tier("https://fda.gov.attacker.example/story"),
            "unknown",
        )

    def test_official_domain_suffix_is_not_confused_with_prefix(self):
        self.assertEqual(
            source_evidence_tier("https://notfda.gov.example.com/story"),
            "unknown",
        )

    def test_credentials_in_official_looking_url_are_not_trusted(self):
        self.assertEqual(
            source_evidence_tier("https://fda.gov@attacker.example/story"),
            "unknown",
        )

    def test_non_web_scheme_cannot_receive_primary_tier(self):
        self.assertEqual(source_evidence_tier("javascript://fda.gov/story"), "unknown")

    def test_malformed_port_cannot_receive_primary_tier(self):
        self.assertEqual(source_evidence_tier("https://fda.gov:invalid/story"), "unknown")

    def test_publisher_host_tag_rejects_non_web_and_credentialed_urls(self):
        self.assertEqual(source_host_tag("javascript://fda.gov/story"), "publisher-host:unknown")
        self.assertEqual(source_host_tag("https://fda.gov@attacker.example/story"), "publisher-host:unknown")

    def test_publisher_host_tag_rejects_malformed_and_out_of_range_ports(self):
        self.assertEqual(source_host_tag("https://fda.gov:invalid/story"), "publisher-host:unknown")
        self.assertEqual(source_host_tag("https://fda.gov:70000/story"), "publisher-host:unknown")

    def test_publisher_host_tag_normalizes_valid_web_host(self):
        self.assertEqual(source_host_tag("https://www.fda.gov/story"), "publisher-host:fda.gov")

    def test_syndicated_publisher_suffix_groups_same_headline(self):
        first = story_candidate_tag("Company announces Phase 2 CAR-T results")
        second = story_candidate_tag("Company announces Phase 2 CAR-T results - Reuters")
        self.assertEqual(first, second)

    def test_empty_headline_has_no_grouping_tag(self):
        self.assertIsNone(story_candidate_tag("  "))


if __name__ == "__main__":
    unittest.main()
