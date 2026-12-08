import unittest
from collectors.taxonomy import classify, classify_events

class TaxonomyTests(unittest.TestCase):
    def test_distinguishes_cell_therapy_modalities(self):
        result = classify("Phase 2 CAR-T and TCR-T clinical trial in relapsed lymphoma")
        self.assertTrue(result["relevant"])
        self.assertIn("CAR-T", result["technologies"])
        self.assertIn("TCR-T", result["technologies"])
        self.assertIn(result["importance"], {"medium", "high"})

    def test_captures_regenerative_and_nk_topics(self):
        result = classify("Mesenchymal stromal cells and natural killer cell therapy")
        self.assertIn("MSC", result["technologies"])
        self.assertIn("NK", result["technologies"])

    def test_detects_breaking_candidate_events(self):\n        result = classify_events("FDA places CAR-T clinical trial on clinical hold after safety signal")\n        self.assertTrue(result["breaking_candidate"])\n        self.assertIn("clinical-hold", result["event_types"])\n        self.assertIn("safety-signal", result["event_types"])\n\n    def test_detects_financing_and_manufacturing_without_breaking_flag(self):\n        result = classify_events("Company announces Series B financing and new GMP manufacturing facility")\n        self.assertIn("financing-or-ma", result["event_types"])\n        self.assertIn("manufacturing", result["event_types"])\n        self.assertFalse(result["breaking_candidate"])\n\n    def test_rejects_unrelated_cell_mentions(self):
        self.assertFalse(classify("New mobile cell phone network announced")["relevant"])

if __name__ == "__main__":
    unittest.main()
