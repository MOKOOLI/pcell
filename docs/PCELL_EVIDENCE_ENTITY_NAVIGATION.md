# PCELL Evidence Entity Navigation

This change connects existing PCELL gene, target and literature pages without inventing biological associations.

## Navigation added

- A gene profile links to a PCELL literature search using its approved NCBI Gene symbol.
- An Open Targets target profile links to the NCBI Gene profile using the Open Targets approved symbol.
- Existing Open Targets disease-association scores remain labeled as aggregated source evidence, not disease probabilities or treatment effects.

## Scientific integrity

- Search results are discovery matches, not proof that a paper establishes a causal or therapeutic relationship.
- The target-to-gene link is a navigation aid based on the approved symbol; it does not claim that Ensembl and NCBI identifiers are interchangeable.
- No new database tables, migrations, paid APIs or secrets are required.

## Validation

The change is covered by the repository's existing CI workflows. No merge or production deployment is performed by this branch.
