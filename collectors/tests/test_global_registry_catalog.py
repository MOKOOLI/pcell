"""The global WHO-recognized registry catalogue must not overstate API access."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from source_registry import SOURCES


class GlobalTrialRegistryCatalogueTests(unittest.TestCase):
    def test_global_primary_registries_are_catalogued_not_claimed_connected(self):
        expected = {
            "anzctr", "rebec", "chictr", "cris-korea", "ctis", "ctri",
            "rpcec", "eu-ctr", "drks", "irct", "isrctn", "itmctr",
            "jrct", "lbctr", "tctr", "pactr", "repec", "slctr",
        }
        sources = {source["key"]: source for source in SOURCES}
        self.assertTrue(expected.issubset(sources))
        for key in expected:
            self.assertEqual(sources[key]["mode"], "manual_only", key)
            self.assertTrue(sources[key].get("manual_reason"), key)

    def test_euraxess_jobs_feed_is_catalogued_as_a_live_rss_source(self):
        source = next(source for source in SOURCES if source["key"] == "euraxess-jobs-rss")
        self.assertEqual(source["mode"], "rss")
        self.assertEqual(source["kind"], "research-jobs-opportunities")
        self.assertEqual(source["url"], "https://euraxess.ec.europa.eu/job-feed")

    def test_omon_is_catalogued_as_a_data_provider_not_primary_registry(self):
        source = next(source for source in SOURCES if source["key"] == "omon")
        self.assertEqual(source["mode"], "manual_only")
        self.assertEqual(source["kind"], "trial-registry-data-provider")
        self.assertIn("not currently listed", source["manual_reason"])

    def test_who_ictrp_is_not_misrepresented_as_a_primary_registry_api(self):
        source = next(source for source in SOURCES if source["key"] == "who-ictrp")
        self.assertEqual(source["mode"], "manual_only")
        self.assertIn("aggregator", source["kind"])
        self.assertIn("partner", source["manual_reason"])


if __name__ == "__main__":
    unittest.main()
