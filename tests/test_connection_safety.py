import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "collectors"))
from connection_safety import (
    OFFICIAL_PREVIEW_HOST,
    validate_preview_runtime_url,
)


class PreviewConnectionSafetyTests(unittest.TestCase):
    def test_accepts_official_direct_preview_endpoint(self):
        url = (
            "postgresql://pcell_app_preview:test-secret@"
            f"{OFFICIAL_PREVIEW_HOST}/neondb?sslmode=require"
        )
        parsed = validate_preview_runtime_url(url)
        self.assertEqual(parsed.username, "pcell_app_preview")
        self.assertEqual(parsed.path, "/neondb")

    def test_accepts_official_pooled_preview_endpoint(self):
        host = OFFICIAL_PREVIEW_HOST.replace(".c-8.", "-pooler.c-8.")
        url = f"postgresql://pcell_app_preview:test-secret@{host}/neondb"
        self.assertEqual(validate_preview_runtime_url(url).hostname, host)

    def test_rejects_an_unrecognized_neon_branch(self):
        url = "postgresql://pcell_app_preview:test-secret@ep-cold-bar.c-8.us-east-2.aws.neon.tech/neondb"
        with self.assertRaisesRegex(ValueError, "official PCELL Preview Neon endpoint"):
            validate_preview_runtime_url(url)

    def test_rejects_wrong_database_and_runtime_role(self):
        wrong_database = (
            f"postgresql://pcell_app_preview:test-secret@{OFFICIAL_PREVIEW_HOST}/otherdb"
        )
        with self.assertRaisesRegex(ValueError, "database neondb"):
            validate_preview_runtime_url(wrong_database)

        wrong_role = f"postgresql://owner:test-secret@{OFFICIAL_PREVIEW_HOST}/neondb"
        with self.assertRaisesRegex(ValueError, "restricted pcell_app_preview role"):
            validate_preview_runtime_url(wrong_role)

    def test_rejects_missing_or_invalid_connection_urls(self):
        with self.assertRaisesRegex(ValueError, "is missing"):
            validate_preview_runtime_url("")
        with self.assertRaisesRegex(ValueError, "valid PostgreSQL URL"):
            validate_preview_runtime_url("https://example.com/neondb")


if __name__ == "__main__":
    unittest.main()
