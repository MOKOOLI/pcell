"""Conservative entity extraction for source-linked cell-therapy intelligence.

Only structured source fields, registry identifiers and existing taxonomy tags
are linked. This module does not infer product ownership or unnamed companies.
"""
import hashlib
import re
import unicodedata
from collections import defaultdict

try:
    from .common import conn
except ImportError:
    from common import conn

TRIAL_PATTERNS = (
    re.compile(r"\bNCT\d{8}\b", re.I),
    re.compile(r"\bIRCT\d{6,}\b", re.I),
)
MODALITIES = {
    "car-t": "CAR-T", "tcr-t": "TCR-T", "til": "TIL", "nk": "NK",
    "nkt": "NKT", "msc": "MSC", "ipsc": "iPSC", "hsc": "HSC",
    "hspc": "HSPC", "treg": "Treg", "gamma-delta-t": "Gamma-delta T",
    "dendritic-cell": "Dendritic cell", "stem-cell": "Stem cell",
    "gene-modified-cell": "Gene-modified cell", "exosome-ev": "Exosome / EV",
    "organoid": "Organoid", "cell-manufacturing": "Cell manufacturing",
    "exosome---ev": "Exosome / EV",
}

def _normalized_name(value):
    """Return the complete normalized name before storage-key length guarding."""
    value = unicodedata.normalize("NFKC", str(value or "")).casefold()
    return re.sub(r"[^\w]+", "-", value, flags=re.UNICODE).strip("-")


def normalize_key(value):
    value = _normalized_name(value)
    if len(value) <= 180:
        return value
    # Preserve a stable discriminator when long names share the first 180 chars.
    suffix = hashlib.sha256(value.encode("utf-8")).hexdigest()[:16]
    return value[:163] + "-" + suffix


LEGAL_SUFFIXES = {
    "inc", "incorporated", "corp", "corporation", "co", "company",
    "ltd", "limited", "llc", "plc", "gmbh", "ag", "sa", "bv", "nv",
    "pte", "pty", "kk", "sarl", "srl", "spa",
}


def organization_match_key(name):
    """Remove only terminal legal-form tokens; never treat this as identity proof."""
    # Match against the full name, not the hash-suffixed storage key.\n    tokens = _normalized_name(name).split("-")
    while tokens and tokens[-1] in LEGAL_SUFFIXES:
        tokens.pop()
    core = "-".join(tokens)
    return core if len(core.replace("-", "")) >= 5 else ""


def suggest_organization_alias_candidates(organizations):
    """Suggest exact-core legal-suffix variants for human review; never merge."""
    groups = defaultdict(dict)
    for entity_key, canonical_name in organizations:
        core = organization_match_key(canonical_name)
        if core:
            groups[core][entity_key] = canonical_name.strip()
    candidates = []
    for core, members in groups.items():
        keys = sorted(members)
        for index, left_key in enumerate(keys):
            for right_key in keys[index + 1:]:
                left_name, right_name = members[left_key], members[right_key]
                if normalize_key(left_name) == normalize_key(right_name):
                    continue
                candidates.append({
                    "left_entity_key": left_key,
                    "right_entity_key": right_key,
                    "left_name": left_name,
                    "right_name": right_name,
                    "match_key": core,
                    "matching_rule": "exact-name-core-after-terminal-legal-suffix",
                })
    return candidates


def extract_record_entities(row):
    """Return entity tuples grounded in explicit fields or existing taxonomy tags."""
    found = []
    source_type = row.get("source_type")
    if source_type == "patent":
        applicant = (row.get("patent_applicant") or "").strip()
        if applicant:
            found.append(("organization", applicant, "patent_applicant", applicant, "patent-applicant-field"))
        publication_number = (row.get("patent_publication_number") or row.get("patent_number") or "").strip()
        application_number = (row.get("patent_application_number") or "").strip()
        patent_id = (row.get("external_id") or "").strip() or publication_number or application_number
        if patent_id:
            evidence_field = "patent_publication_number" if publication_number else "patent_application_number"
            evidence_value = publication_number or application_number
            found.append(("patent", patent_id, evidence_field, evidence_value, "explicit-patent-identifier"))
    else:
        org = (row.get("company") or "").strip()
        if org:
            field = "lead_sponsor" if source_type == "clinical_trial" else "company"
            found.append(("organization", org, field, org, "explicit-source-field"))

    haystack = " ".join(str(row.get(k) or "") for k in ("external_id", "original_url", "title_en", "summary_en"))
    seen_trials = set()
    for pattern in TRIAL_PATTERNS:
        for match in pattern.findall(haystack):
            identifier = match.upper()
            if identifier not in seen_trials:
                seen_trials.add(identifier)
                found.append(("trial", identifier, "registry_identifier", identifier, "explicit-identifier"))

    for tag in row.get("tags") or []:
        if isinstance(tag, str) and tag.startswith("company-mention:"):
            name = tag.split(":", 1)[1].strip()
            if name:
                found.append(("organization", name, "headline_mention", name, "curated-name-match"))
        if isinstance(tag, str) and tag.startswith("tech:"):
            slug = tag.split(":", 1)[1].strip().lower()
            canonical = MODALITIES.get(slug)
            if canonical:
                found.append(("modality", canonical, "taxonomy_tag", tag, "taxonomy-tag"))

    for field in ("conditions", "interventions"):
        for raw in row.get(field) or []:
            value = str(raw).strip()
            if value:
                kind = "indication" if field == "conditions" else "intervention"
                found.append((kind, value, field, value, "explicit-source-field"))

    unique = {}
    for item in found:
        key = (item[0], normalize_key(item[1]), item[2], item[3])
        unique[key] = item
    return list(unique.values())


def run():
    with conn() as db, db.cursor() as cur:
        cur.execute("""
            SELECT id, source_type, title_en, summary_en, original_url, company,
                   external_id, tags, conditions, interventions,
                   patent_application_number, patent_publication_number,
                   patent_number, patent_applicant
            FROM news_items
            WHERE status='published'
            ORDER BY published_at DESC NULLS LAST, id DESC
            LIMIT 10000
        """)
        rows = [dict(zip([d[0] for d in cur.description], row)) for row in cur.fetchall()]
        entity_rows, link_rows = {}, []
        for row in rows:
            for kind, name, field, evidence, confidence in extract_record_entities(row):
                normalized = normalize_key(name)
                if not normalized:
                    continue
                key = kind + ":" + normalized
                entity_rows[key] = (key, kind, name)
                link_rows.append((row["id"], key, field, evidence, confidence))
        for values in entity_rows.values():
            cur.execute("""
                INSERT INTO intelligence_entities (entity_key, entity_type, canonical_name)
                VALUES (%s,%s,%s)
                ON CONFLICT (entity_key) DO UPDATE SET
                  canonical_name=EXCLUDED.canonical_name, updated_at=now()
            """, values)
        if link_rows:
            cur.executemany("""
                INSERT INTO story_entity_links
                  (news_item_id, entity_key, evidence_field, evidence_value, confidence)
                VALUES (%s,%s,%s,%s,%s)
                ON CONFLICT (news_item_id, entity_key, evidence_field, evidence_value)
                DO UPDATE SET confidence=EXCLUDED.confidence
            """, link_rows)

        organization_rows = [
            (key, name) for key, kind, name in entity_rows.values()
            if kind == "organization"
        ]
        candidates = suggest_organization_alias_candidates(organization_rows)
        if candidates:
            cur.executemany("""
                INSERT INTO entity_alias_candidates
                  (left_entity_key, right_entity_key, left_name, right_name,
                   match_key, matching_rule, review_status)
                VALUES (%s,%s,%s,%s,%s,%s,'pending_review')
                ON CONFLICT (left_entity_key, right_entity_key)
                DO UPDATE SET
                  left_name=EXCLUDED.left_name,
                  right_name=EXCLUDED.right_name,
                  match_key=EXCLUDED.match_key,
                  matching_rule=EXCLUDED.matching_rule
                WHERE entity_alias_candidates.review_status='pending_review'
            """, [
                (c["left_entity_key"], c["right_entity_key"], c["left_name"],
                 c["right_name"], c["match_key"], c["matching_rule"])
                for c in candidates
            ])
    print("entity linking: %s entities, %s source-linked relationships, %s alias candidates from %s records" %
          (len(entity_rows), len(link_rows), len(candidates), len(rows)))


if __name__ == "__main__":
    run()
