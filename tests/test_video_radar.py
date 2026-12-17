import time
import unittest

from video_radar import build_video_record


class VideoRadarTests(unittest.TestCase):
    def _entry(self, title, link="https://www.youtube.com/watch?v=abc123", summary=""):
        return {
            "title": title,
            "summary": summary,
            "link": link,
            "published_parsed": time.strptime("2026-12-01T10:00:00", "%Y-%m-%dT%H:%M:%S"),
        }

    def test_builds_public_cgt_video_record(self):
        record = build_video_record(
            self._entry(
                "CD19 CAR-T cell therapy: clinical and manufacturing webinar",
                summary="Public educational recording about engineered T cells.",
            ),
            "ASGCT",
            "https://www.youtube.com/feeds/videos.xml?channel_id=official",
        )
        self.assertIsNotNone(record)
        self.assertEqual(record["organizer"], "ASGCT")
        self.assertEqual(record["event_format"], "online")
        self.assertEqual(record["status"], "published")
        self.assertEqual(record["event_url"], "https://www.youtube.com/watch?v=abc123")
        self.assertEqual(record["recording_url"], record["event_url"])
        self.assertIn("CAR-T", record["modalities"])

    def test_rejects_non_cgt_video(self):
        record = build_video_record(
            self._entry("Annual society governance and board meeting"),
            "ASGCT",
            "https://www.youtube.com/feeds/videos.xml?channel_id=official",
        )
        self.assertIsNone(record)

    def test_rejects_non_youtube_and_undated_links(self):
        self.assertIsNone(
            build_video_record(
                self._entry("CAR-T cell therapy webinar", link="https://example.org/video"),
                "ASGCT",
                "https://www.youtube.com/feeds/videos.xml?channel_id=official",
            )
        )
        entry = self._entry("CAR-T cell therapy webinar")
        entry["published_parsed"] = None
        self.assertIsNone(
            build_video_record(
                entry,
                "ASGCT",
                "https://www.youtube.com/feeds/videos.xml?channel_id=official",
            )
        )


if __name__ == "__main__":
    unittest.main()
