"""Precision-oriented cell and gene therapy topic classification for PCELL.

Classification is a discovery aid, not a clinical or regulatory assessment.
A record may carry multiple technology tags; ambiguous generic immunotherapy
mentions are deliberately not enough to qualify a record on their own.
"""
import re

TAXONOMY = {
    # Cell therapy modalities
    "CAR-T": (r"\bcar[ -]?t\b", r"chimeric antigen receptor t"),
    "TCR-T": (r"\btcr[ -]?t\b", r"t cell receptor[- ]engineered", r"tcr[- ]engineered t"),
    "TIL": (r"\btils?\b", r"tumou?r infiltrating lymphocyte"),
    "NK": (r"\bnk cells?\b", r"natural killer cells?", r"car[- ]nk"),
    "NKT": (r"\bnkt cells?\b", r"natural killer t cells?"),
    "MSC": (r"\bmscs?\b", r"mesenchymal (stem|stromal) cells?"),
    "iPSC": (r"\bipscs?\b", r"induced pluripotent stem cells?"),
    "HSC": (r"\bhscs?\b", r"hematopoietic stem cells?", r"haematopoietic stem cells?"),
    "HSPC": (r"\bhspcs?\b", r"hematopoietic stem and progenitor"),
    "Treg": (r"\btregs?\b", r"regulatory t cells?"),
    "Gamma-delta T": (r"gamma[- ]delta t cells?", r"\bγδ t cells?"),
    "Dendritic cell": (r"dendritic cell vaccines?", r"\bdc vaccines?\b"),
    "Stem cell": (r"stem cell therap", r"stem cell transplant"),
    "Gene-modified cell": (r"gene[- ]modified (?:[a-z0-9-]+ ){0,2}cells?", r"engineered immune cells?"),
    "Organoid": (r"organoids?",),
    "Cell manufacturing": (r"cell therap(y|ies) manufacturing", r"\bgmp\b.{0,35}cell", r"closed[- ]system cell processing"),
    # Gene therapy modalities and delivery technologies
    "Gene therapy": (r"gene[- ]therap(y|ies)", r"genetic medicine", r"therapeutic transgene", r"gene supplementation"),
    "AAV vector": (r"\baav\b", r"adeno[- ]associated virus"),
    "Lentiviral vector": (r"lentiviral vector", r"lentivirus"),
    "Retroviral vector": (r"retroviral vector", r"retrovirus vector"),
    "Adenoviral vector": (r"adenoviral vector", r"adenovirus vector"),
    "Non-viral delivery": (r"non[- ]viral (gene )?(delivery|transfection)", r"nonviral (gene )?(delivery|transfection)", r"lnp[- ]based dna delivery", r"lipid nanoparticle[- ]based dna delivery"),
    "CRISPR": (r"\bcrispr(?:[- ]cas\d+)?\b",),
    "Base editing": (r"base editing", r"base editor"),
    "Prime editing": (r"prime editing", r"prime editor"),
    "Genome editing": (r"genome editing", r"gene editing", r"zinc finger nucleases?", r"\btalens?\b"),
    "Gene replacement": (r"gene replacement", r"gene augmentation", r"gene addition"),
    "Gene silencing": (r"gene silencing", r"rna interference", r"\brnai\b"),
}
CELL_MODALITIES = {
    "CAR-T", "TCR-T", "TIL", "NK", "NKT", "MSC", "iPSC", "HSC", "HSPC",
    "Treg", "Gamma-delta T", "Dendritic cell", "Stem cell",
    "Gene-modified cell", "Organoid", "Cell manufacturing",
}
GENE_THERAPY_MODALITIES = {
    "Gene therapy", "AAV vector", "Lentiviral vector", "Retroviral vector",
    "Adenoviral vector", "Non-viral delivery", "Gene replacement", "Gene silencing",
}
GENE_EDITING_MODALITIES = {"CRISPR", "Base editing", "Prime editing", "Genome editing"}
GENE_MODALITIES = GENE_THERAPY_MODALITIES | GENE_EDITING_MODALITIES


def therapy_class_tags(technologies):
    """Return distinct cell-therapy, gene-therapy and gene-editing discovery tags."""
    matched = set(technologies or [])
    tags = []
    if matched & CELL_MODALITIES:
        tags.append("cell-therapy")
    if matched & GENE_THERAPY_MODALITIES:
        tags.append("gene-therapy")
    if matched & GENE_EDITING_MODALITIES:
        tags.append("gene-editing")
    return tags

CORE = re.compile(
    r"cell therap|cell[- ]based therap|adoptive cell|stem cell|cellular therap|"
    r"\bcar[ -]?t\b|\btcr[ -]?t\b|mesenchymal|natural killer cell|"
    r"tumou?r infiltrating lymphocyte|\bipsc\b|\btregs?\b|regulatory t cells?|"
    r"gamma[- ]delta t cells?|\bγδ t cells?\b|dendritic cell vaccines?|"
    r"\bdc vaccines?\b|gene[- ]modified (?:[a-z0-9-]+ ){0,2}cells?|engineered immune cells?|"
    r"gene[- ]therap(y|ies)|genetic medicine|therapeutic transgene|gene supplementation|"
    r"lnp[- ]based dna delivery|lipid nanoparticle[- ]based dna delivery|genome editing|gene editing|"
    r"gene transfer|gene replacement|gene augmentation|gene silencing|"
    r"\bcrispr(?:[- ]cas\d+)?\b|\baav\b|adeno[- ]associated virus|"
    r"lentiviral vector|lentivirus|retroviral vector|retrovirus vector|"
    r"adenoviral vector|adenovirus vector|non[- ]?viral (gene )?(delivery|transfection)|"
    r"base editing|prime editing|zinc finger nucleases?|\btalens?\b",
    re.I,
)
NEGATIVE = re.compile(r"cell phone|cellular network|fuel cell|solar cell|cell biology textbook|cell line authentication", re.I)

DIRECT_CGT_EVIDENCE = re.compile(
    r"cell[- ]based therap|cell therap|cellular therap|adoptive cell|"
    r"\\bcar[ -]?t\\b|\\btcr[ -]?t\\b|car[- ]nk|\\btils?\\b|tumou?r[- ]infiltrating lymphocyte|"
    r"natural killer cell therap|\\bnkt cells?\\b|natural killer t cells?|gene[- ]modified cells?|engineered immune cells?|"
    r"mesenchymal (stem|stromal) cell|hematopoietic stem cell transplant|"
    r"haematopoietic stem cell transplant|\\bhsc transplant\\b|\\bhsct\\b|"
    r"induced pluripotent stem cell[- ]derived therap|regulatory t cell therap|"
    r"dendritic cell vaccin|"
    r"gene[- ]therap(y|ies)|genetic medicine|therapeutic transgene|gene supplementation|"
    r"lnp[- ]based dna delivery|lipid nanoparticle[- ]based dna delivery|gene transfer|gene replacement|"
    r"gene augmentation|gene silencing|genome editing|gene editing|crispr|"
    r"\\baav\\b.{0,30}vector|adeno[- ]associated virus|lentiviral vector|"
    r"retroviral vector|adenoviral vector|non[- ]viral (gene )?(delivery|transfection)|"
    r"base editing|prime editing|zinc finger nucleases?|\\btalens?\\b|"
    r"سلول[\s‌-]*درمانی|ژن[\s‌-]*درمانی|ویرایش ژن(?:وم)?|درمان ژنی",
    re.I,
)


def is_cgt_direct_evidence(text):
    """Require explicit cell- or gene-therapy evidence; generic biotech is insufficient."""
    value = re.sub(r"\s+", " ", text or "").strip()
    return bool(value and not NEGATIVE.search(value) and DIRECT_CGT_EVIDENCE.search(value))


DIRECT_THERAPEUTIC_CGT_EVIDENCE = re.compile(
    r"cell[- ]based therap|cell therap|cellular therap|thérapie cellulaire|terapia celular|terapia cellulare|zelltherapie|adoptive (?:t[- ]?)?cell therap|"
    r"\bcar[ -]?t\b|\bt[ -]?car\b|\btcr[ -]?t\b|car[- ]nk|tumou?r[- ]infiltrating lymphocyte|"
    r"natural killer cell therap|mesenchymal (?:stem|stromal) cell therap|"
    r"hematopoietic stem cell transplant|haematopoietic stem cell transplant|"
    r"\bhsc transplant\b|\bhsct\b|stem cell transplantation for (?:the )?treatment|"
    r"regulatory t cell therap|dendritic cell vaccin|exosome therap|"
    r"extracellular vesicle therap|gene[- ]modified (?:immune )?cells? for|"
    r"gene[- ]therap(?:y|ies)|thérapie génique|terapia génica|terapia genica|gentherapie|genetic medicine|"
    r"therapeutic transgene|gene supplementation|lnp[- ]based dna delivery|lipid nanoparticle[- ]based dna delivery|gene transfer therap|"
    r"gene replacement therap|gene augmentation therap|gene silencing therap|"
    r"aav[- ](?:vector[- ])?gene therap|lentiviral vector gene therap|"
    r"retroviral vector gene therap|adeno[- ]associated virus[- ]mediated gene therap|"
    r"t[- ]cell immunotherap|t cell receptor[- ]engineered therap|"
    r"i?psc[- ]derived cell therap",
    re.I,
)
THERAPEUTIC_GENE_EDITING = re.compile(
    r"\bcrispr(?:[- ]cas\d+)?\b|gene editing|genome editing|base editing|"
    r"prime editing|zinc finger nucleases?|\btalens?\b",
    re.I,
)
THERAPEUTIC_APPLICATION_CONTEXT = re.compile(
    r"therapeutic|thérapeutique|treatment|traitement|clinical trial|gene correction|"
    r"pathogenic variant|therapeutic correction|in vivo correction|"
    r"transplantation for (?:the )?treatment|"
    r"treat(?:ment|ing) (?:of )?(?:patients|cancer|disease|disorder)",
    re.I,
)


def is_direct_therapeutic_cgt_evidence(text):
    """Strict admission gate for records that must describe a therapeutic CGT modality."""
    value = re.sub(r"\s+", " ", str(text or "")).strip()
    if not value or NEGATIVE.search(value):
        return False
    if DIRECT_THERAPEUTIC_CGT_EVIDENCE.search(value):
        return True
    return bool(
        THERAPEUTIC_GENE_EDITING.search(value)
        and THERAPEUTIC_APPLICATION_CONTEXT.search(value)
    )


def classify(text):
    value = re.sub(r"\s+", " ", text or "").strip()
    if not value or NEGATIVE.search(value) or not CORE.search(value):
        return {"relevant": False, "technologies": [], "importance": "low", "score": 0}
    lower = value.lower()
    technologies = [name for name, patterns in TAXONOMY.items()
                    if any(re.search(pattern, lower, re.I) for pattern in patterns)]
    score = 1 + min(3, len(technologies))
    if re.search(r"phase\s*(2|ii|3|iii)|first[- ]in[- ]human|topline results|primary endpoint|fda|ema|approval|suspension|clinical hold", lower):
        score += 3
    if re.search(r"randomi[sz]ed|peer[- ]reviewed|published in|clinical trial|phase\s*[123]", lower):
        score += 1
    importance = "high" if score >= 6 else "medium" if score >= 3 else "low"
    return {"relevant": True, "technologies": technologies, "importance": importance, "score": score}


EVENT_RULES = {
    "regulatory-decision": re.compile(r"\b(approved?|approval|authori[sz]ed|clearance|rejected?|complete response letter|crl|label expansion)\b", re.I),
    "clinical-hold": re.compile(r"clinical hold|trial suspension|study suspended|enrollment suspended|paused enrollment", re.I),
    "safety-signal": re.compile(r"serious adverse event|safety alert|safety signal|patient death|fatal adverse|treatment-related death|neurotoxicity|icans|cytokine release syndrome|crs", re.I),
    "clinical-readout": re.compile(r"topline results|primary endpoint|met (the )?primary endpoint|failed (the )?primary endpoint|phase [123i]+ results|interim analysis|overall survival|complete remission", re.I),
    "financing-or-ma": re.compile(r"\b(funding|financing|raises? \$|series [abc]|acqui(sition|res)|merger|takeover|strategic partnership|licensing deal)\b", re.I),
    "financing": re.compile(r"\b(funding round|financing round|financing|raises? \$|series [abc]|seed round|venture round|capital raise|closes? (?:a )?round)\b", re.I),
    "merger_acquisition": re.compile(r"\b(acqui(re|red|res|sition)|merger|takeover|buyout)\b", re.I),
    "partnership": re.compile(r"\b(strategic partnership|strategic collaboration|collaboration agreement|partnership with|joint venture|co-development|research collaboration)\b", re.I),
    "licensing": re.compile(r"\b(licens(e|ing) agreement|licensing deal|exclusive license|option agreement)\b", re.I),
    "manufacturing": re.compile(r"manufacturing (facility|site|capacity)|gmp facility|commercial manufacturing|scale[- ]up|technology transfer", re.I),
}


def classify_events(text):
    """Conservative event tagging; tags indicate text matches, not verified facts."""
    value = re.sub(r"\s+", " ", text or "")
    matches = [name for name, pattern in EVENT_RULES.items() if pattern.search(value)]
    urgent = any(name in matches for name in ("clinical-hold", "safety-signal", "regulatory-decision"))
    return {"event_types": matches, "breaking_candidate": urgent or "clinical-readout" in matches}
