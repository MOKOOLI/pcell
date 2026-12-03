export type IranIndustryActor = {
  id: string;
  name: string;
  nameFa?: string;
  category: "manufacturer" | "research" | "service" | "trial-sponsor";
  scope: "cell-therapy" | "broader-tissue-engineering";
  city?: string;
  capabilities: string[];
  evidence: string;
  evidenceLevel: "primary-registry" | "peer-reviewed-inventory" | "peer-reviewed-product";
  sourceUrl: string;
  officialUrl?: string;
  confidence: "documented" | "historical";
  caveat: string;
};

export const iranIndustryActors: IranIndustryActor[] = [
  {
    id: "cell-tech-pharmed",
    name: "Cell Tech Pharmed",
    category: "manufacturer",
    scope: "cell-therapy",
    capabilities: ["RenuDermCell", "MesestroCell", "ReColorCell", "WhartoCell", "Cell-based products"],
    evidence: "A peer-reviewed 2023 paper reports four cell products associated with this manufacturer and describes historical IFDA/GMP status.",
    evidenceLevel: "peer-reviewed-product",
    sourceUrl: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10105295/",
    officialUrl: "https://celltech.ir",
    confidence: "historical",
    caveat: "Historical product evidence only. Current authorization, GMP scope, manufacturing activity and commercial availability require direct confirmation."
  },
  {
    id: "royan-stem-cell-technology",
    name: "Royan Stem Cell Technology",
    category: "manufacturer",
    scope: "broader-tissue-engineering",
    capabilities: ["Cell-related products", "Biomaterials"],
    evidence: "Listed as a commercial tissue-engineering entity with cell and biomaterial products in a peer-reviewed Iranian sector inventory through 2024.",
    evidenceLevel: "peer-reviewed-inventory",
    sourceUrl: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    officialUrl: "https://www.rsct.ir",
    confidence: "historical",
    caveat: "The inventory is broader than cell therapy and does not establish current product authorization, manufacturing capacity or active sales."
  },
  {
    id: "royan-atmp-tdc",
    name: "Royan ATMP-TDC",
    category: "manufacturer",
    scope: "cell-therapy",
    city: "Tehran",
    capabilities: ["Cell-based products", "Advanced therapy medicinal products"],
    evidence: "Listed as a commercial cell-focused entity in the peer-reviewed Iranian tissue-engineering inventory; the paper reports historical standards information.",
    evidenceLevel: "peer-reviewed-inventory",
    sourceUrl: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    officialUrl: "https://www.royanatmp.com/",
    confidence: "historical",
    caveat: "Historical directory evidence; listed standards are not a live certification check. Verify current scope and operating status with the organization."
  },
  {
    id: "pishgam-paya-zist",
    name: "Pishgam Paya Zist",
    category: "manufacturer",
    scope: "broader-tissue-engineering",
    city: "Tehran",
    capabilities: ["Cell-related products", "Equipment"],
    evidence: "Listed as a commercial entity with cell/equipment activity in the peer-reviewed Iranian tissue-engineering inventory.",
    evidenceLevel: "peer-reviewed-inventory",
    sourceUrl: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    officialUrl: "https://pishgampayazist.com/",
    confidence: "historical",
    caveat: "The source classifies a broader tissue-engineering portfolio; it does not prove a currently marketed cell-therapy product."
  },
  {
    id: "tissuehub",
    name: "Tissuehub",
    category: "manufacturer",
    scope: "broader-tissue-engineering",
    city: "Tehran",
    capabilities: ["Cell-related products", "Equipment"],
    evidence: "Listed as a commercial tissue-engineering entity with cell/equipment categories in the peer-reviewed Iranian inventory.",
    evidenceLevel: "peer-reviewed-inventory",
    sourceUrl: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    officialUrl: "https://tissuehubco.com",
    confidence: "historical",
    caveat: "Inventory evidence is not confirmation of current cell-therapy manufacturing, product approval or capacity."
  },
  {
    id: "kian-immune-cell",
    name: "Kian Immune Cell",
    category: "research",
    scope: "cell-therapy",
    city: "Tehran",
    capabilities: ["Immune cell research", "Cell-related services"],
    evidence: "Included in the peer-reviewed inventory's research category for cell-related activity; the same review also describes a service-sector role.",
    evidenceLevel: "peer-reviewed-inventory",
    sourceUrl: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    officialUrl: "https://kiacell-immune.com/",
    confidence: "historical",
    caveat: "Research/service classification does not establish a licensed manufacturer or a commercially available therapy."
  },
  {
    id: "scram",
    name: "Stem Cell and Regenerative Medicine Institute (SCRAM)",
    category: "research",
    scope: "cell-therapy",
    city: "Tabriz",
    capabilities: ["Cell research", "Regenerative medicine"],
    evidence: "Listed as a research entity with cell-related focus in the peer-reviewed Iranian tissue-engineering inventory.",
    evidenceLevel: "peer-reviewed-inventory",
    sourceUrl: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    officialUrl: "http://scarm.ir",
    confidence: "historical",
    caveat: "Research activity is not evidence of commercial manufacturing, regulatory approval or current clinical delivery."
  },
  {
    id: "sivan-cells",
    name: "Toseeye Paydar Mobtakeran Sivan (Sivan Cells)",
    category: "research",
    scope: "broader-tissue-engineering",
    city: "Shiraz",
    capabilities: ["Cell-related research", "Biomaterials"],
    evidence: "Listed in the peer-reviewed inventory's research-company table with cells/biomaterials as its focus.",
    evidenceLevel: "peer-reviewed-inventory",
    sourceUrl: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    officialUrl: "http://www.sivancells.ir",
    confidence: "historical",
    caveat: "This is a research-entity listing in a broad tissue-engineering review, not proof of an approved cell-therapy product."
  },
  {
    id: "kara-yakhteh-tajhiz-azma",
    name: "Kara Yakhteh Tajhiz Azma Company",
    category: "trial-sponsor",
    scope: "cell-therapy",
    capabilities: ["Anti-CD19 CAR-T clinical study sponsorship"],
    evidence: "Named as the lead sponsor of ClinicalTrials.gov study NCT06635330, a registered anti-CD19 CAR-T study in Iran.",
    evidenceLevel: "primary-registry",
    sourceUrl: "https://clinicaltrials.gov/study/NCT06635330",
    confidence: "documented",
    caveat: "Registry sponsor attribution does not establish ownership of the investigational product, manufacturing site, marketing authorization or commercial availability."
  }
];

export const iranActorEvidenceNotes = {
  inventory: "The 2025 peer-reviewed review compiles Iranian tissue-engineering entities using data gathered through 2024. Its scope includes cells, biomaterials, equipment, services and research; it is not a dedicated cell-therapy company census.",
  freshness: "Organization profiles are a curated baseline, not a live verification of legal status, operations, licenses, capacity, contacts or sales. Re-verify directly before commercial, procurement or regulatory decisions."
};
