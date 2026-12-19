from datetime import datetime, timezone

from collectors.story_verification import (
    _stable_identifiers,
    build_story_evidence_groups,
    summarize_group,
    detect_potential_conflicts,
    detect_possible_syndication,
)


def _record(title, url, **extra):
    return {
        "title_en": title,
        "summary_en": extra.pop("summary_en", ""),
        "original_url": url,
        "external_id": extra.pop("external_id", ""),
        "source_name": extra.pop("source_name", "Research source"),
        "source_type": extra.pop("source_type", "journal"),
        "tags": extra.pop("tags", []),
        "published_at": extra.pop("published_at", datetime(2026, 12, 1, tzinfo=timezone.utc)),
        **extra,
    }


def test_publication_doi_groups_different_source_records():
    first = _record(
        "A new CAR-T study reports durable response",
        "https://doi.org/10.1000/cgt.paper-2026",
        tags=["publisher-host:pubmed.ncbi.nlm.nih.gov", "evidence-tier:research"],
    )
    second = _record(
        "Independent coverage of the CAR-T publication",
        "https://publisher.example/articles/cgt-paper",
        external_id="doi:10.1000/cgt.paper-2026",
        tags=["publisher-host:publisher.example", "evidence-tier:primary"],
    )
    groups = build_story_evidence_groups([first, second])
    group = next(item for item in groups if item["candidate_key"] == "stable-id:doi:10.1000/cgt.paper-2026")
    assert group["evidence_count"] == 2
    assert group["distinct_sources"] == 2
    assert group["verification_status"] == "multi-source-unverified"


def test_abstract_citations_do_not_create_publication_identity_links():
    first = _record(
        "A cell therapy review",
        "https://journal.example/review-a",
        summary_en="This review cites DOI 10.9999/unrelated.paper and PMID: 12345678.",
    )
    second = _record(
        "Another review",
        "https://journal.example/review-b",
        summary_en="This paper also discusses DOI 10.9999/unrelated.paper and PMID: 12345678.",
    )
    assert not _stable_identifiers(first)
    assert not _stable_identifiers(second)
    assert not any(item["candidate_key"].startswith("stable-id:") for item in build_story_evidence_groups([first, second]))


def test_same_clinical_trial_identifier_creates_review_group():
    first = _record(
        "NCT01234567 CAR-T study opens recruitment",
        "https://clinicaltrials.gov/study/NCT01234567",
        tags=["publisher-host:clinicaltrials.gov", "evidence-tier:primary"],
    )
    second = _record(
        "New report on NCT01234567 clinical trial",
        "https://news.example/clinical-trial-update",
        tags=["publisher-host:news.example", "evidence-tier:secondary"],
    )
    groups = build_story_evidence_groups([first, second])
    assert any(item["candidate_key"] == "stable-id:trial:NCT01234567" for item in groups)


def test_patent_family_and_publication_numbers_create_distinct_review_groups():
    first = _record(
        "Cell therapy patent filing",
        "https://patents.example/record/1",
        patent_publication_number="WO2026123456A1",
        patent_family_id="EPF-12345",
        tags=["publisher-host:patents.example", "evidence-tier:primary"],
    )
    second = _record(
        "Patent family indexed by another office",
        "https://patents.example/record/2",
        patent_publication_number="WO2026123456A1",
        patent_family_id="EPF-12345",
        tags=["publisher-host:other-patents.example", "evidence-tier:primary"],
    )
    groups = build_story_evidence_groups([first, second])
    keys = {item["candidate_key"] for item in groups}
    assert "stable-id:patent-publication:WO2026123456A1" in keys
    assert "stable-id:patent-family:EPF-12345" in keys


def test_duplicate_url_does_not_count_as_independent_evidence():
    first = _record(
        "One paper",
        "https://doi.org/10.1000/same.paper",
        tags=["publisher-host:publisher.example", "evidence-tier:research"],
    )
    duplicate = _record(
        "A duplicate ingestion of one paper",
        "https://doi.org/10.1000/same.paper?utm_source=feed",
        tags=["publisher-host:publisher.example", "evidence-tier:research"],
    )
    groups = build_story_evidence_groups([first, duplicate])
    assert not any(item["candidate_key"] == "stable-id:doi:10.1000/same.paper" for item in groups)



def test_aggregator_domain_is_visible_but_not_counted_as_independent_evidence():
    aggregator = _record(
        "CAR-T trial update",
        "https://aggregator.example/story",
        tags=["publisher-host:aggregator.example", "evidence-tier:aggregator"],
    )
    primary = _record(
        "Official CAR-T trial update",
        "https://agency.example/story",
        tags=["publisher-host:agency.example", "evidence-tier:primary"],
    )
    result = summarize_group([aggregator, primary])
    assert result["distinct_sources"] == 1
    assert result["primary_count"] == 1
    assert result["verification_status"] == "single-source"
    assert {item["evidence_tier"] for item in result["evidence"]} == {"aggregator", "primary"}


def test_aggregator_only_group_remains_unverified():
    aggregator = _record(
        "CAR-T trial update",
        "https://aggregator.example/story",
        tags=["publisher-host:aggregator.example", "evidence-tier:aggregator"],
    )
    result = summarize_group([aggregator])
    assert result["distinct_sources"] == 0
    assert result["verification_status"] == "unverified"
    assert result["evidence"][0]["evidence_tier"] == "aggregator"


def test_aggregator_copy_does_not_create_conflict_or_syndication_flags():
    summary = "The company announced a detailed clinical update with substantial factual description. " * 3
    aggregator = _record(
        "The trial met its primary endpoint",
        "https://aggregator.example/story",
        summary_en=summary,
        tags=["publisher-host:aggregator.example", "evidence-tier:aggregator"],
    )
    publisher = _record(
        "The trial failed to meet its primary endpoint",
        "https://publisher.example/story",
        summary_en=summary,
        tags=["publisher-host:publisher.example", "evidence-tier:secondary"],
    )
    assert detect_potential_conflicts([aggregator, publisher]) == []
    assert detect_possible_syndication([aggregator, publisher]) == []


def test_unknown_tier_remains_visible_but_is_not_independent_evidence():
    unknown = _record(
        "CAR-T development update",
        "https://unclassified.example/story",
        tags=["publisher-host:unclassified.example", "evidence-tier:unknown"],
    )
    primary = _record(
        "Official CAR-T development update",
        "https://agency.example/story",
        tags=["publisher-host:agency.example", "evidence-tier:primary"],
    )
    result = summarize_group([unknown, primary])
    assert result["distinct_sources"] == 1
    assert result["primary_count"] == 1
    assert result["verification_status"] == "single-source"
    assert {item["evidence_tier"] for item in result["evidence"]} == {"unknown", "primary"}


def test_unknown_only_group_remains_unverified():
    unknown = _record(
        "CAR-T development update",
        "https://unclassified.example/story",
        tags=["publisher-host:unclassified.example", "evidence-tier:unknown"],
    )
    result = summarize_group([unknown])
    assert result["distinct_sources"] == 0
    assert result["verification_status"] == "unverified"
    assert result["evidence"][0]["evidence_tier"] == "unknown"


def test_unknown_tier_does_not_create_conflict_or_syndication_flags():
    summary = "The company announced a detailed clinical update with substantial factual description. " * 3
    unknown = _record(
        "The trial met its primary endpoint",
        "https://unclassified.example/story",
        summary_en=summary,
        tags=["publisher-host:unclassified.example", "evidence-tier:unknown"],
    )
    publisher = _record(
        "The trial failed to meet its primary endpoint",
        "https://publisher.example/story",
        summary_en=summary,
        tags=["publisher-host:publisher.example", "evidence-tier:secondary"],
    )
    assert detect_potential_conflicts([unknown, publisher]) == []
    assert detect_possible_syndication([unknown, publisher]) == []
