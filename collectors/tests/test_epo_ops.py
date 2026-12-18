"""Regression tests for EPO OPS transient failure handling and date parsing."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import unittest
import epo_ops


class Response:
    def __init__(self, status=200, headers=None, text="ok"):
        self.status_code = status
        self.headers = headers or {}
        self.text = text

    def raise_for_status(self):
        if self.status_code >= 400:
            raise RuntimeError(f"HTTP {self.status_code}")


class Session:
    def __init__(self, responses):
        self.responses = list(responses)
        self.calls = 0

    def get(self, *args, **kwargs):
        self.calls += 1
        return self.responses.pop(0)


def test_retries_transient_gateway_failure_then_succeeds():
    session = Session([Response(500), Response(200, text="<ok/>")])
    delays = []
    response = epo_ops._search_response(
        session, 'ta="CAR-T"', "token", sleep=delays.append
    )
    assert response.status_code == 200
    assert session.calls == 2
    assert delays == [2]


def test_respects_bounded_retry_after_for_rate_limit():
    session = Session([Response(429, {"Retry-After": "45"}), Response(200)])
    delays = []
    epo_ops._search_response(session, 'ta="CAR-T"', "token", sleep=delays.append)
    assert delays == [30.0]


def test_does_not_retry_permanent_client_errors():
    session = Session([Response(401)])
    delays = []
    with unittest.TestCase().assertRaisesRegex(RuntimeError, "HTTP 401"):
        epo_ops._search_response(session, 'ta="CAR-T"', "token", sleep=delays.append)
    assert session.calls == 1
    assert delays == []


def test_fails_after_three_transient_responses():
    session = Session([Response(503), Response(502), Response(500)])
    delays = []
    with unittest.TestCase().assertRaisesRegex(RuntimeError, "HTTP 500"):
        epo_ops._search_response(session, 'ta="CAR-T"', "token", sleep=delays.append)
    assert session.calls == 3
    assert delays == [2, 4]


def test_epo_date_rejects_impossible_or_malformed_dates():
    assert epo_ops._epo_date("20261218") == "2026-12-18"
    assert epo_ops._epo_date("20260230") is None
    assert epo_ops._epo_date("2026-12-18") is None
    assert epo_ops._epo_date(None) is None
