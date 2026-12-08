import unittest

from collectors.common import story_candidate_tag


class StoryCandidateTagTests(unittest.TestCase):
    def test_same_title_has_stable_tag(self):
        self.assertEqual(
            story_candidate_tag("FDA announces CAR-T decision"),
            story_candidate_tag("FDA announces CAR-T decision"),
        )

    def test_case_and_punctuation_do_not_change_tag(self):
        self.assertEqual(
            story_candidate_tag("FDA: CAR-T decision!"),
            story_candidate_tag("fda car t decision"),
        )

    def test_different_titles_have_different_tags(self):
        self.assertNotEqual(
            story_candidate_tag("FDA approves a cell therapy"),
            story_candidate_tag("Company opens a new cell therapy facility"),
        )

    def test_empty_title_has_no_tag(self):
        self.assertIsNone(story_candidate_tag("   "))


if __name__ == "__main__":
    unittest.main()
