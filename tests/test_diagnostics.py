import unittest

from collectors.diagnostics import sanitize_error


class SanitizeErrorTests(unittest.TestCase):
    def test_redacts_database_dsn(self):
        value = "connect failed postgres://alice:supersecret@db.example:5432/pcell"
        result = sanitize_error(value)
        self.assertNotIn("alice", result)
        self.assertNotIn("supersecret", result)
        self.assertIn("[REDACTED_DSN]", result)

    def test_redacts_url_userinfo_and_sensitive_query_parameters(self):
        value = "request failed https://user:pass@example.org/path?api_key=abc&region=us"
        result = sanitize_error(value)
        self.assertNotIn("user", result)
        self.assertNotIn("pass", result)
        self.assertNotIn("abc", result)
        self.assertIn("region=us", result)

    def test_redacts_bearer_and_secret_assignments(self):
        value = "Bearer eyJhbGciOi.test token=abc123 password: hunter2"
        result = sanitize_error(value)
        for secret in ("eyJhbGciOi.test", "abc123", "hunter2"):
            self.assertNotIn(secret, result)
        self.assertIn("[REDACTED]", result)

    def test_bounds_output_and_collapses_whitespace(self):
        self.assertEqual(sanitize_error(" a  b\n c ", max_length=5), "a b c"[:5])

    def test_none_and_empty_values(self):
        self.assertIsNone(sanitize_error(None))
        self.assertIsNone(sanitize_error("   "))

    def test_rejects_invalid_limit(self):
        for limit in (0, -1, 1.5, True):
            with self.subTest(limit=limit):
                with self.assertRaises(ValueError):
                    sanitize_error("error", limit)


if __name__ == "__main__":
    unittest.main()
