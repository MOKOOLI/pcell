import unittest
from collectors.taxonomy import classify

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

    def test_rejects_unrelated_cell_mentions(self):
        self.assertFalse(classify("New mobile cell phone network announced")["relevant"])

if __name__ == "__main__":
    unittest.main()
