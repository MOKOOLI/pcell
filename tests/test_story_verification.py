import unittest
from collectors.story_verification import summarize_group, detect_potential_conflicts, detect_possible_syndication, build_story_evidence_groups, _publisher_url

def row(host, title, summary="", tier="secondary"):
    return {"title_en": title, "summary_en": summary, "original_url": "https://" + host + "/story",
            "source_name": host, "published_at": None,
            "tags": ["publisher-host:" + host, "evidence-tier:" + tier]}

class StoryVerificationTests(unittest.TestCase):
    def test_story_groups_are_time_bounded_and_keep_distinct_source_evidence(self):
        records = [
            {"title_en": "Company reports positive CAR-T trial results - Publisher A",
             "summary_en": "Trial update", "original_url": "https://a.example/story",
             "source_name": "A", "published_at": "2026-12-01T10:00:00Z",
             "tags": ["publisher-host:a.example", "evidence-tier:secondary"]},
            {"title_en": "Company reports positive CAR-T trial results | Publisher B",
             "summary_en": "Trial update", "original_url": "https://b.example/story",
             "source_name": "B", "published_at": "2026-12-12T10:00:00Z",
             "tags": ["publisher-host:b.example", "evidence-tier:secondary"]},
            {"title_en": "Company reports positive CAR-T trial results",
             "summary_en": "Older coverage", "original_url": "https://c.example/story",
             "source_name": "C", "published_at": "2026-10-01T10:00:00Z",
             "tags": ["publisher-host:c.example", "evidence-tier:secondary"]},
        ]
        groups = build_story_evidence_groups(records, window_days=30)
        self.assertEqual(len(groups), 1)
        self.assertEqual(groups[0]["evidence_count"], 2)
        self.assertEqual(groups[0]["distinct_sources"], 2)
        self.assertEqual(groups[0]["verification_status"], "multi-source-unverified")
        self.assertTrue(groups[0]["candidate_key"].endswith(":2026-12-01"))

    def test_story_groups_do_not_merge_same_url_or_undated_records(self):
        records = [
            {"title_en": "CAR-T trial update", "original_url": "https://a.example/story?utm_source=a",
             "published_at": "2026-12-01", "tags": ["publisher-host:a.example", "evidence-tier:secondary"]},
            {"title_en": "CAR-T trial update", "original_url": "https://a.example/story?utm_source=b",
             "published_at": "2026-12-02", "tags": ["publisher-host:a.example", "evidence-tier:secondary"]},
        ]
        self.assertEqual(build_story_evidence_groups(records), [])
        undated = [dict(item, original_url=item["original_url"].replace("a.example", "b.example"),
                        tags=["publisher-host:b.example", "evidence-tier:secondary"], published_at=None)
                   for item in records]
        self.assertEqual(build_story_evidence_groups(undated), [])

    def test_two_independent_media_sources_are_corroborated(self):
        result = summarize_group([row("a.example", "CAR-T trial reports results"), row("b.example", "CAR-T trial reports results")])
        self.assertEqual(result["verification_status"], "multi-source-unverified")
        self.assertEqual(result["distinct_sources"], 2)

    def test_identical_substantial_summaries_flag_possible_syndication(self):
        summary = "The company announced a detailed clinical update with the same wording and substantial factual description. " * 2
        records = [row("a.example", "CAR-T trial update", summary),
                   row("b.example", "CAR-T trial update", summary)]
        flags = detect_possible_syndication(records)
        self.assertEqual(len(flags), 1)
        self.assertEqual(flags[0]["type"], "possible_syndication")
        self.assertEqual(flags[0]["hosts"], ["a.example", "b.example"])

    def test_different_summaries_do_not_flag_possible_syndication(self):
        records = [row("a.example", "CAR-T trial update", "A distinct summary with enough words " * 4),
                   row("b.example", "CAR-T trial update", "A different summary describing another report " * 4)]
        self.assertEqual(detect_possible_syndication(records), [])

    def test_short_or_aggregator_summaries_do_not_flag_syndication(self):
        records = [row("a.example", "CAR-T trial update", "Short text"),
                   row("news.google.com", "CAR-T trial update", "Short text")]
        self.assertEqual(detect_possible_syndication(records), [])

    def test_publisher_website_is_exposed_separately_from_article_discovery_url(self):
        record = row("publisher.example", "CAR-T trial update")
        record["original_url"] = "https://news.google.com/rss/articles/example"
        record["tags"].append("publisher-url:https://publisher.example/article")
        self.assertEqual(_publisher_url(record), "https://publisher.example/article")
        evidence = summarize_group([record])["evidence"][0]
        self.assertEqual(evidence["publisher_url"], "https://publisher.example/article")  # publisher website URL
        self.assertEqual(evidence["url"], "https://news.google.com/rss/articles/example")

    def test_publisher_url_with_credentials_or_mismatched_host_is_ignored(self):
        credentialed = row("publisher.example", "CAR-T trial update")
        credentialed["tags"].append("publisher-url:https://user:pass@publisher.example/article")
        self.assertIsNone(_publisher_url(credentialed))
        mismatched = row("publisher.example", "CAR-T trial update")
        mismatched["tags"].append("publisher-url:https://other.example/article")
        self.assertIsNone(_publisher_url(mismatched))

    def test_invalid_or_aggregator_publisher_url_is_ignored(self):
        record = row("publisher.example", "CAR-T trial update")
        record["tags"].append("publisher-url:https://news.google.com/article")
        self.assertIsNone(_publisher_url(record))

    def test_publisher_url_with_malformed_or_out_of_range_port_is_ignored(self):
        for invalid_url in (
            "https://publisher.example:invalid/article",
            "https://publisher.example:70000/article",
        ):
            record = row("publisher.example", "CAR-T trial update")
            record["tags"].append("publisher-url:" + invalid_url)
            self.assertIsNone(_publisher_url(record), invalid_url)

    def test_google_news_aggregator_is_not_counted_as_publisher(self):
        result = summarize_group([row("news.google.com", "Cell therapy update", tier="aggregator")])
        self.assertEqual(result["distinct_sources"], 0)
        self.assertEqual(result["verification_status"], "unverified")

    def test_repeated_items_from_same_publisher_count_once(self):
        result = summarize_group([row("a.example", "Update"), row("a.example", "Update again")])
        self.assertEqual(result["distinct_sources"], 1)
        self.assertEqual(result["verification_status"], "single-source")

    def test_google_news_attribution_does_not_count_as_primary_evidence(self):
        attributed = row("fda.gov", "FDA announces a cell therapy decision", tier="primary")
        attributed["tags"].append("publisher-attribution:google-news-metadata")
        result = summarize_group([attributed])
        self.assertEqual(result["distinct_sources"], 0)
        self.assertEqual(result["primary_count"], 0)
        self.assertEqual(result["evidence"][0]["evidence_tier"], "attributed")
        self.assertEqual(result["verification_status"], "unverified")

    def test_attributed_publisher_does_not_create_multi_source_status(self):
        attributed = row("fda.gov", "FDA announces a cell therapy decision", tier="primary")
        attributed["tags"].append("publisher-attribution:google-news-metadata")
        direct = row("independent.example", "FDA announces a cell therapy decision", tier="secondary")
        result = summarize_group([attributed, direct])
        self.assertEqual(result["distinct_sources"], 1)
        self.assertEqual(result["verification_status"], "single-source")
        self.assertEqual(result["primary_count"], 0)
        self.assertEqual(len(result["evidence"]), 2)

    def test_direct_publisher_record_is_not_masked_by_attribution_order(self):
        attributed = row("fda.gov", "FDA announces a cell therapy decision", tier="primary")
        attributed["tags"].append("publisher-attribution:google-news-metadata")
        direct = row("fda.gov", "FDA announces a cell therapy decision", tier="secondary")
        for records in ([attributed, direct], [direct, attributed]):
            result = summarize_group(records)
            self.assertEqual(result["distinct_sources"], 1)
            self.assertEqual(result["verification_status"], "single-source")
            self.assertEqual(len(result["evidence"]), 1)
            self.assertEqual(result["evidence"][0]["evidence_tier"], "secondary")
            self.assertEqual(result["primary_count"], 0)
            self.assertEqual(result["secondary_count"], 1)

    def test_primary_plus_independent_source_is_corroborated(self):
        result = summarize_group([row("fda.gov", "Regulatory decision", tier="primary"), row("news.example", "Regulatory decision")])
        self.assertEqual(result["verification_status"], "multi-source-unverified")
        self.assertEqual(result["primary_count"], 1)

    def test_opposing_endpoint_phrases_flag_potential_conflict(self):
        result = detect_potential_conflicts([row("a.example", "Trial met its primary endpoint"), row("b.example", "Trial failed to meet its primary endpoint")])
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["type"], "trial_primary_endpoint")
        self.assertEqual(result[0]["interpretation"], "potential-narrative-conflict")

    def test_regulatory_negative_phrase_is_not_misclassified_as_approval(self):
        result = detect_potential_conflicts([
            row("a.example", "FDA has not approved the therapy"),
            row("b.example", "FDA approved the therapy"),
        ])
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["type"], "regulatory_decision")
        self.assertEqual(result[0]["source_a"]["host"], "b.example")
        self.assertEqual(result[0]["source_b"]["host"], "a.example")

    def test_regulatory_not_yet_approved_phrase_is_not_positive(self):
        result = detect_potential_conflicts([
            row("a.example", "FDA has not yet approved the therapy"),
            row("b.example", "FDA approved the therapy"),
        ])
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["type"], "regulatory_decision")
        self.assertEqual(result[0]["source_a"]["host"], "b.example")
        self.assertEqual(result[0]["source_b"]["host"], "a.example")

    def test_regulatory_did_not_approve_phrase_is_detected(self):
        result = detect_potential_conflicts([
            row("a.example", "FDA did not approve the therapy"),
            row("b.example", "FDA approval granted for the therapy"),
        ])
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["type"], "regulatory_decision")

    def test_generic_approval_denial_is_not_misclassified_as_regulatory_decision(self):
        result = detect_potential_conflicts([
            row("a.example", "Board approval denied for a proposed partnership"),
            row("b.example", "FDA approved the cell therapy"),
        ])
        self.assertEqual(result, [])

    def test_generic_approval_granted_is_not_misclassified_as_regulatory_approval(self):
        result = detect_potential_conflicts([
            row("a.example", "Internal board approval granted for the project"),
            row("b.example", "FDA has not approved the therapy"),
        ])
        self.assertEqual(result, [])

    def test_explicit_regulator_approval_denial_remains_detectable(self):
        result = detect_potential_conflicts([
            row("a.example", "FDA approval denied for the therapy"),
            row("b.example", "FDA approved the therapy"),
        ])
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["type"], "regulatory_decision")

    def test_google_news_attribution_is_excluded_from_conflict_detection(self):
        attributed = row("fda.gov", "FDA has not approved the therapy", tier="primary")
        attributed["tags"].append("publisher-attribution:google-news-metadata")
        result = detect_potential_conflicts([
            attributed,
            row("independent.example", "FDA approved the therapy"),
        ])
        self.assertEqual(result, [])

    def test_google_news_attribution_is_excluded_from_syndication_signals(self):
        summary = "The company announced a detailed clinical update with substantial factual description. " * 2
        attributed = row("publisher-a.example", "CAR-T trial update", summary)
        attributed["tags"].append("publisher-attribution:google-news-metadata")
        result = detect_possible_syndication([
            attributed,
            row("publisher-b.example", "CAR-T trial update", summary),
        ])
        self.assertEqual(result, [])

    def test_unrelated_rejection_is_not_misclassified_as_regulatory_denial(self):
        result = detect_potential_conflicts([
            row("a.example", "Company rejected a proposed partnership"),
            row("b.example", "FDA approved the therapy"),
        ])
        self.assertEqual(result, [])

    def test_same_publisher_does_not_create_cross_source_conflict(self):
        self.assertEqual(detect_potential_conflicts([row("a.example", "Trial met its primary endpoint"), row("a.example", "Trial failed to meet its primary endpoint")]), [])

    def test_ambiguous_single_article_is_not_treated_as_conflict(self):
        self.assertEqual(detect_potential_conflicts([row("a.example", "Trial met its primary endpoint but failed to meet primary endpoint"), row("b.example", "Trial results published")]), [])

if __name__ == "__main__":
    unittest.main()
