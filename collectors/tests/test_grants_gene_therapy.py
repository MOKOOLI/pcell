import grants_gov


def test_grants_gov_relevance_includes_aav_and_genome_editing():
    assert grants_gov._relevant("AAV vector gene replacement program")
    assert grants_gov._relevant("CRISPR genome editing platform")


def test_grants_gov_keeps_unrelated_research_out():
    assert not grants_gov._relevant("Quantum computing research")
