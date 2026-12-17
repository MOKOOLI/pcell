import sys
import unittest
from pathlib import Path
from unittest.mock import patch

import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import health_canada


class HealthCanadaCircuitBreakerTests(unittest.TestCase):
    def test_stops_after_three_consecutive_connection_failures(self):
        class OfflineSession:
            def __init__(self):
                self.calls = 0

            def get(self, *args, **kwargs):
                self.calls += 1
                raise requests.ConnectTimeout("Health Canada endpoint unavailable")

        session = OfflineSession()
        with patch.object(health_canada, "save", return_value=0):
            with self.assertRaisesRegex(RuntimeError, "unavailable after 3"):
                health_canada.run(session=session)

        self.assertEqual(session.calls, 3)


if __name__ == "__main__":
    unittest.main()
