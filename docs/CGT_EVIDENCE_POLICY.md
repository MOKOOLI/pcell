# PCELL CGT evidence inclusion policy

PCELL is a cell-therapy and gene-therapy intelligence index, not a general biotechnology index. A record should enter a CGT-facing feed only when its own text, structured clinical fields, or an explicit modality tag supplies direct evidence of a cell-therapy or gene-therapy modality.

## Evidence accepted

- Explicit therapy terms and named modalities such as CAR-T, TCR-T, TIL therapy, CAR-NK, MSC therapy, HSC transplantation, dendritic-cell vaccines, gene-modified immune cells, and viral-vector gene therapy.
- Gene editing, gene transfer, gene replacement, and non-viral gene delivery when the record also supplies therapeutic, clinical, patient, disease-treatment, transplantation, or in-vivo/ex-vivo treatment context.
- Explicit, curated `tech:*` modality tags. These tags are treated as editorially assigned modality evidence and should be maintained carefully.
- For clinical records, relevant evidence may appear in structured conditions and interventions even when the public title is generic.

## Evidence not sufficient on its own

- Generic iPSC biology or differentiation studies.
- Generic MSC biology or immunology without therapeutic or clinical context.
- Standalone CRISPR screens, gene-editing assays, transfection experiments, or enhancer studies.
- A generic biotechnology, cancer-biology, or molecular-biology mention without a direct CGT modality signal.

## Quality controls

The regression suite in `tests/cgt-relevance-scope.test.mjs` protects both sides of the boundary: representative CGT records must remain included, while common platform-biology false positives must remain excluded. Changes to the classifier should add a positive and negative example whenever a new modality phrase is introduced.

Classification is a discovery filter, not a scientific quality assessment, regulatory approval, clinical validation, or independent verification of an intervention.
