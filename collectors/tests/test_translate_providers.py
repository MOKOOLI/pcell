import os
import unittest
from unittest.mock import Mock, patch

import translate


class TranslationProviderTests(unittest.TestCase):
    @patch.dict(os.environ, {"GOOGLE_CLOUD_TRANSLATE_API_KEY": "test-google-key"}, clear=True)
    @patch("translate.requests.post")
    def test_google_provider_is_used_first(self, post):
        response = Mock()
        response.raise_for_status.return_value = None
        response.json.return_value = {
            "data": {"translations": [{"translatedText": "سلام"}]}
        }
        post.return_value = response

        self.assertEqual(translate.translate("Hello"), "سلام")
        self.assertIn("translation.googleapis.com/language/translate/v2", post.call_args.args[0])
        self.assertEqual(post.call_args.kwargs["params"], {"key": "test-google-key"})

    @patch.dict(
        os.environ,
        {
            "GOOGLE_CLOUD_TRANSLATE_API_KEY": "test-google-key",
            "LIBRETRANSLATE_URL": "https://libre.example",
        },
        clear=True,
    )
    @patch("translate.requests.post")
    def test_falls_back_to_libretranslate_when_google_fails(self, post):
        google_error = Mock()
        google_error.raise_for_status.side_effect = RuntimeError("Google unavailable")
        libre_response = Mock()
        libre_response.raise_for_status.return_value = None
        libre_response.json.return_value = {"translatedText": "سلام"}
        post.side_effect = [google_error, libre_response]

        self.assertEqual(translate.translate("Hello"), "سلام")
        self.assertEqual(post.call_count, 2)
        self.assertIn("https://libre.example/translate", post.call_args.args[0])


if __name__ == "__main__":
    unittest.main()
