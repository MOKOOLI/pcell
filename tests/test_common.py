import unittest

from collectors.common import canonicalize_url


class CanonicalizeUrlTests(unittest.TestCase):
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

    def test_leaves_non_http_and_malformed_urls_unchanged(self):
        self.assertEqual(canonicalize_url("doi:10.1000/example"), "doi:10.1000/example")
        self.assertEqual(canonicalize_url("not a url"), "not a url")
        self.assertIsNone(canonicalize_url(None))


if __name__ == "__main__":
    unittest.main()
