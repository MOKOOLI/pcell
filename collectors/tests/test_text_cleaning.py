import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import clean


class CollectorTextCleaningTests(unittest.TestCase):
    def test_decodes_named_and_numeric_html_entities(self):
        self.assertEqual(clean("CAR-T &amp; gene therapy &#946;"), "CAR-T & gene therapy β")

    def test_strips_real_markup_before_unescaping_encoded_markup(self):
        self.assertEqual(clean("<p>Cell &amp; gene therapy</p>"), "Cell & gene therapy")
        self.assertEqual(clean("literal &lt;marker&gt; remains text"), "literal <marker> remains text")

    def test_normalizes_nonbreaking_spaces(self):
        self.assertEqual(clean("cell&nbsp;therapy"), "cell therapy")


if __name__ == "__main__":
    unittest.main()
