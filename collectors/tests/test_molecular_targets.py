from collectors.entities import extract_record_entities


def _targets(row):
    return {
        (kind, name, field, evidence, confidence)
        for kind, name, field, evidence, confidence in extract_record_entities(row)
        if kind == "molecular_target"
    }


def test_cgt_target_link_requires_modality_and_explicit_target_relationship():
    targets = _targets({
        "source_type": "journal",
        "title_en": "Autologous CAR-T cells targeting CD19 in relapsed leukemia",
    })
    assert ("molecular_target", "CD19", "target_context", "CD19",
            "curated-target-with-CGT-context") in targets


def test_target_aliases_resolve_to_one_curated_canonical_entity():
    targets = _targets({
        "source_type": "clinical_trial",
        "title_en": "BCMA-specific CAR-T cells for relapsed myeloma",
    })
    assert ("molecular_target", "TNFRSF17", "target_context", "BCMA",
            "curated-target-with-CGT-context") in targets


def test_antigen_aliases_are_supported_with_anti_prefix_and_engineered_cell_context():
    targets = _targets({
        "source_type": "research",
        "summary_en": "Anti-CD276 engineered T cells were evaluated in a preclinical model.",
    })
    assert any(item[1] == "CD276" and item[3] == "CD276" for item in targets)


def test_target_symbols_without_cgt_targeting_context_are_not_linked():
    for row in (
        {"source_type": "journal", "title_en": "CD19-positive leukemia treatment outcomes"},
        {"source_type": "journal", "title_en": "CAR-T trial in patients with CD19-positive disease"},
        {"source_type": "journal", "title_en": "Anti-CD19 monoclonal antibody in lymphoma"},
        {"source_type": "journal", "title_en": "HER2-directed small molecule therapy"},
    ):
        assert not _targets(row), row


def test_target_context_can_come_from_structured_trial_intervention():
    targets = _targets({
        "source_type": "clinical_trial",
        "title_en": "Phase 1 study of engineered T-cell therapy",
        "interventions": ["Autologous T cells engineered to target GPRC5D"],
    })
    assert any(item[1] == "GPRC5D" for item in targets)
