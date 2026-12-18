import sys
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import fda


class Response:
    def __init__(self, status_code, text="Unauthorized", url=fda.URL):
        self.status_code = status_code
        self.text = text
        self.url = url

    def raise_for_status(self):
        raise RuntimeError(f"unexpected raise_for_status for HTTP {self.status_code}")


def test_fda_cber_auth_block_is_a_non_fatal_source_skip():
    with (
        patch.object(fda.requests, "get", return_value=Response(401)),
        patch.object(fda, "save") as save,
    ):
        fda.run()
    save.assert_not_called()


def test_fda_cber_edge_block_statuses_are_non_fatal():
    for status in (403, 404, 429):
        with (
            patch.object(fda.requests, "get", return_value=Response(status)),
            patch.object(fda, "save") as save,
        ):
            fda.run()
        save.assert_not_called()


def test_fda_cber_apology_redirect_is_a_non_fatal_skip():
    response = Response(
        200,
        text="<html>abuse-detection-apology</html>",
        url="https://www.fda.gov/apology_objects/blocked",
    )
    with (
        patch.object(fda.requests, "get", return_value=response),
        patch.object(fda, "save") as save,
    ):
        fda.run()
    save.assert_not_called()
