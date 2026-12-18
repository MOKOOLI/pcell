from collectors.entities import extract_record_entities


def _entities(row):
    return {(kind, name, field, evidence, confidence)
            for kind, name, field, evidence, confidence in extract_record_entities(row)}


def test_doi_is_linked_from_doi_url_and_explicit_identifier():
    left = _entities({
        "source_type": "journal",
        "original_url": "https://doi.org/10.1000/Cell.Therapy-2026.01.",
        "title_en": "A cell therapy study",
    })
    right = _entities({
        "source_type": "research",
        "external_id": "doi:10.1000/cell.therapy-2026.01",
        "original_url": "https://publisher.example/article",
    })
    assert ("publication_doi", "10.1000/cell.therapy-2026.01", "doi_identifier",
            "10.1000/cell.therapy-2026.01", "explicit-doi") in left
    assert any(item[0] == "publication_doi" and item[1] == "10.1000/cell.therapy-2026.01"
               for item in right)


def test_pmid_and_pmcid_require_explicit_stable_identifiers():
    found = _entities({
        "source_type": "journal",
        "external_id": "PMID:38765432",
        "original_url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC1234567/",
        "summary_en": "This abstract cites PMID: 12345678 and DOI 10.9999/unrelated-reference.",
    })
    assert any(item[0] == "publication_pmid" and item[1] == "38765432" for item in found)
    assert any(item[0] == "publication_pmcid" and item[1] == "PMC1234567" for item in found)
    assert not any(item[0] == "publication_pmid" and item[1] == "12345678" for item in found)
    assert not any(item[0] == "publication_doi" and item[1] == "10.9999/unrelated-reference" for item in found)


def test_patent_publication_application_and_family_ids_are_separate_link_keys():
    left = _entities({
        "source_type": "patent",
        "external_id": "EPO:record-1",
        "patent_publication_number": "WO2026123456A1",
        "patent_application_number": "PCT/EP2025/012345",
        "patent_family_id": "EPF-123456",
    })
    right = _entities({
        "source_type": "patent",
        "external_id": "USPTO:record-9",
        "patent_publication_number": "WO2026123456A1",
        "patent_family_id": "EPF-123456",
    })
    assert any(item[0] == "patent_publication" and item[1] == "WO2026123456A1" for item in left)
    assert any(item[0] == "patent_application" and item[1] == "PCT/EP2025/012345" for item in left)
    assert any(item[0] == "patent_family" and item[1] == "EPF-123456" for item in left)
    assert any(item[0] == "patent_publication" and item[1] == "WO2026123456A1" for item in right)
    assert any(item[0] == "patent_family" and item[1] == "EPF-123456" for item in right)


def test_no_gene_symbols_are_inferred_without_an_explicit_target_relationship():
    found = _entities({
        "source_type": "journal",
        "title_en": "CAR T cells are being evaluated in leukemia",
        "summary_en": "The study includes 10 patients and reports improved response.",
    })
    assert not any(kind in {"gene", "protein", "molecular_target"} for kind, *_ in found)


def test_explicit_cgt_target_relationship_links_known_molecular_target():
    found = _entities({
        "source_type": "journal",
        "title_en": "CAR T cells target CD19 in leukemia",
        "summary_en": "The study includes 10 patients and reports improved response.",
    })
    assert any(kind == "molecular_target" and name == "CD19" for kind, name, *_ in found)
