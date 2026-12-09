import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "collectors"))
from editorial_queue import evidence_tier


def test_evidence_tier_uses_explicit_tag():
    assert evidence_tier(["news", "evidence-tier:primary"]) == "primary"


def test_evidence_tier_defaults_to_unknown():
    assert evidence_tier(["news", "publisher-host:example.com"]) == "unknown"


def test_evidence_tier_does_not_guess_from_source_name():
    assert evidence_tier(["company", "CRISPR Therapeutics"]) == "unknown"
