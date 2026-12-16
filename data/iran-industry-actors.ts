export type IranIndustryActor = {
  id: string;
  name: string;
  nameFa?: string;
  category: "manufacturer" | "research" | "service" | "trial-sponsor" | "manufacturer-and-service" | "research-and-service" | "equipment-provider" | "biomaterials-provider" | "cell-product-developer";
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
    category: "manufacturer-and-service",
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
    category: "manufacturer-and-service",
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
    category: "manufacturer-and-service",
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
    category: "research-and-service",
    scope: "broader-tissue-engineering",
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
    category: "research-and-service",
    scope: "broader-tissue-engineering",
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
  },
  {
    "id": "acecr-cell-service",
    "name": "Academic Center for Education, Culture and Research (ACECR)",
    "category": "service",
    "scope": "cell-therapy",
    "city": "Tehran",
    "capabilities": [
      "Cell-related services (review classification)",
      "Cell / equipment category"
    ],
    "evidence": "Listed among the 17 tissue-engineering service providers in the 2025 peer-reviewed Iranian sector inventory.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "https://www.acecr.ac.ir/",
    "confidence": "historical",
    "caveat": "The inventory does not specify the exact service unit, current service catalogue, accreditation scope or cell-processing capability. Verify with the relevant ACECR center."
  },
  {
    "id": "avicennaresearch-service",
    "name": "Avicenna Research Institute",
    "category": "service",
    "scope": "cell-therapy",
    "city": "Tehran",
    "capabilities": [
      "Cell-related services (review classification)",
      "Cell / equipment category"
    ],
    "evidence": "Listed in the service-provider table of the 2025 peer-reviewed Iranian tissue-engineering inventory.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "https://www.avicenna.ac.ir/",
    "confidence": "historical",
    "caveat": "This directory entry does not define the exact service, current availability, accreditation or clinical scope."
  },
  {
    "id": "bonbiotech",
    "name": "Bonbiotech",
    "category": "service",
    "scope": "cell-therapy",
    "city": "Tehran",
    "capabilities": [
      "Cell-related services (review classification)",
      "Cell / equipment category"
    ],
    "evidence": "Included in the peer-reviewed inventory's service-provider table; the source lists cells/equipment and historical ISO entries.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "https://bonbiotech.ir/",
    "confidence": "historical",
    "caveat": "The review does not confirm current certificates, exact service menu, capacity or whether a specific service is available to external clients."
  },
  {
    "id": "ferdowsi-nano-biotechnology",
    "name": "Ferdowsi Nano-Biotechnology",
    "category": "service",
    "scope": "cell-therapy",
    "city": "Mashhad",
    "capabilities": [
      "Cell-related services (review classification)",
      "Cell category"
    ],
    "evidence": "Listed in the service-provider table of the 2025 peer-reviewed inventory with a cell-related category.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "https://ferdowsi-nanobio.ir/",
    "confidence": "historical",
    "caveat": "The source is a historical sector inventory; it does not establish current service availability, regulatory authorization or GMP status."
  },
  {
    "id": "histogenotech",
    "name": "Histogenotech",
    "category": "service",
    "scope": "cell-therapy",
    "city": "Tehran",
    "capabilities": [
      "Cell-related services (review classification)",
      "Cell / equipment category"
    ],
    "evidence": "Listed in the peer-reviewed inventory's service-provider table with cells/equipment classification.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "https://histogene.ir/",
    "confidence": "historical",
    "caveat": "The source does not identify the precise services or establish current operating, accreditation or manufacturing status."
  },
  {
    "id": "iranian-biological-resource-center",
    "name": "Iranian Biological Resource Center (IBRC)",
    "category": "service",
    "scope": "cell-therapy",
    "city": "Karaj",
    "capabilities": [
      "Biological resource services",
      "Cell-related services (review classification)"
    ],
    "evidence": "Included in the 2025 peer-reviewed inventory's service-provider table, classified under cells; the review lists a historical ISO 9001 entry.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "https://www.ibrc.ir/",
    "confidence": "historical",
    "caveat": "The inventory does not enumerate the currently available cell types, repository catalogue, quality scope or specific service terms."
  },
  {
    "id": "pasteur-institute-iran",
    "name": "Pasteur Institute of Iran",
    "category": "service",
    "scope": "cell-therapy",
    "city": "Tehran",
    "capabilities": [
      "Cell-related services (review classification)",
      "Cell category"
    ],
    "evidence": "Listed in the service-provider table of the peer-reviewed Iranian tissue-engineering inventory; the article reports a historical cGMP entry.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "https://en.pasteur.ac.ir/",
    "confidence": "historical",
    "caveat": "The paper's historical cGMP listing is not a current certificate verification and does not specify the relevant unit, product or service scope."
  },
  {
    "id": "royan-biotechnology-research-institute-isfahan",
    "name": "Royan Biotechnology Research Institute",
    "category": "service",
    "scope": "cell-therapy",
    "city": "Isfahan",
    "capabilities": [
      "Cell-related services (review classification)",
      "Cell category"
    ],
    "evidence": "Included in the service-provider table of the 2025 peer-reviewed Iranian inventory.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "http://isfahan.royan.org/StemCellfrm",
    "confidence": "historical",
    "caveat": "The source does not specify the exact service unit, present-day service availability or regulatory status."
  },
  {
    "id": "zist-fanavari-shayan-pars",
    "name": "Zist Fanavari Shayan Pars",
    "category": "service",
    "scope": "cell-therapy",
    "city": "Shiraz",
    "capabilities": [
      "Cell-related services (review classification)",
      "Cell category"
    ],
    "evidence": "Listed in the peer-reviewed inventory's service-provider table with a cell-related classification.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "https://sadrabiolab.ir/",
    "confidence": "historical",
    "caveat": "The directory does not establish the exact service, current operating status, clinical scope or product authorization."
  },
  {
    "id": "alborz-tissue-science",
    "name": "Alborz Tissue Science",
    "category": "biomaterials-provider",
    "scope": "broader-tissue-engineering",
    "capabilities": [
      "Tissue-engineering biomaterials",
      "Clinical-use sector classification"
    ],
    "evidence": "Listed in the 2025 peer-reviewed Iranian sector inventory as a commercial biomaterials company; historical standards are reported in the article.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "https://ats-bio.com",
    "confidence": "historical",
    "caveat": "Historical inventory only. Current AATB/GMP/GTP status, product range, approvals, manufacturing capacity and commercial availability require direct verification."
  },
  {
    "id": "anacell",
    "name": "Anacell",
    "category": "equipment-provider",
    "scope": "broader-tissue-engineering",
    "capabilities": [
      "Laboratory materials",
      "Research-sector supplies"
    ],
    "evidence": "Listed in the 2025 peer-reviewed inventory among commercial tissue-engineering entities with a laboratory-materials category.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "https://www.anacelltec.com/",
    "confidence": "historical",
    "caveat": "The inventory does not establish a current catalogue, cleanroom suitability, validation package or regulatory grade of any item."
  },
  {
    "id": "asian-nanostructures-technology",
    "name": "Asian Nanostructures Technology",
    "category": "equipment-provider",
    "scope": "broader-tissue-engineering",
    "capabilities": [
      "Tissue-engineering equipment",
      "Research / industrial sector"
    ],
    "evidence": "Listed in the commercial-company table of the peer-reviewed inventory with an equipment category.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "http://anstco.co/",
    "confidence": "historical",
    "caveat": "No current equipment catalogue, installation base, qualification documents or service-level terms are confirmed by the review."
  },
  {
    "id": "azma-cell-aria",
    "name": "Azma Cell Aria",
    "category": "equipment-provider",
    "scope": "broader-tissue-engineering",
    "capabilities": [
      "Research / clinical equipment"
    ],
    "evidence": "Listed in the 2025 peer-reviewed commercial inventory with an equipment category.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "https://azmacell.com/",
    "confidence": "historical",
    "caveat": "Historical category evidence only; current equipment models, service coverage, validation and suitability for GMP environments are unverified."
  },
  {
    "id": "fanavaran-nano-meghyas",
    "name": "Fanavaran Nano Meghyas (FNM)",
    "category": "equipment-provider",
    "scope": "broader-tissue-engineering",
    "capabilities": [
      "Nanofiber production lines",
      "Electrospinning equipment",
      "Filters and biomaterials"
    ],
    "evidence": "The peer-reviewed inventory lists FNM in equipment/biomaterials; the article's narrative describes nanofiber production lines and electrospinning equipment.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "http://fnm.ir",
    "confidence": "historical",
    "caveat": "The review's standards and capabilities are historical source-reported information, not current certification or a verified product qualification record."
  },
  {
    "id": "iranian-tissue-product",
    "name": "Iranian Tissue Product (ITP)",
    "category": "biomaterials-provider",
    "scope": "broader-tissue-engineering",
    "capabilities": [
      "Human tissue-derived biomaterials",
      "Tissue products for clinical sector"
    ],
    "evidence": "Listed in the 2025 peer-reviewed inventory as a commercial biomaterials entity; the review reports historical ISO 13485/AATB entries.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "https://www.regen.ir",
    "confidence": "historical",
    "caveat": "Do not infer a current certificate, tissue bank authorization, product-specific release status or procurement availability from the historical review."
  },
  {
    "id": "sina-cell",
    "name": "Sina Cell",
    "category": "cell-product-developer",
    "scope": "broader-tissue-engineering",
    "capabilities": [
      "Cells and biomaterials",
      "Research / clinical sector classification"
    ],
    "evidence": "Listed in the 2025 peer-reviewed commercial inventory in the cells/biomaterials category; the article reports a historical GMP entry.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "https://www.sinacellco.com",
    "confidence": "historical",
    "caveat": "The review does not establish current product authorizations, live GMP scope, specific cell-therapy products or commercial availability."
  },
  {
    "id": "abtinteb-fannavar",
    "name": "Abtinteb Fannavar",
    "category": "manufacturer-and-service",
    "scope": "broader-tissue-engineering",
    "city": "Tehran",
    "capabilities": [
      "Tissue-engineering equipment",
      "Equipment-related services"
    ],
    "evidence": "Listed in both the commercial and service-provider tables of the 2025 peer-reviewed Iranian tissue-engineering inventory.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "http://abtinteb.ir",
    "confidence": "historical",
    "caveat": "The inventory does not identify a current equipment catalogue, validation status, service capacity or availability for GMP facilities."
  },
  {
    "id": "histogentex-mana",
    "name": "Histogentex Mana",
    "category": "manufacturer-and-service",
    "scope": "broader-tissue-engineering",
    "city": "Yazd",
    "capabilities": [
      "Cell-related services (review classification)",
      "Cell / equipment category"
    ],
    "evidence": "Listed in both the commercial and service-provider tables of the peer-reviewed inventory, with cells/equipment classifications.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "https://histogentex.com",
    "confidence": "historical",
    "caveat": "The review does not identify the exact current service scope, cell-processing capability, product authorization or operational status."
  },
  {
    "id": "nanofanavaran-khavar",
    "name": "Nanofanavaran Khavar",
    "category": "manufacturer-and-service",
    "scope": "broader-tissue-engineering",
    "city": "Tehran",
    "capabilities": [
      "Equipment-related services",
      "Biomaterials / equipment category"
    ],
    "evidence": "Listed in both the commercial and service-provider tables of the 2025 peer-reviewed inventory.",
    "evidenceLevel": "peer-reviewed-inventory",
    "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
    "officialUrl": "http://nanokhavar.com/",
    "confidence": "historical",
    "caveat": "Historical classification only; current equipment models, service scope, certifications and delivery capacity are not verified."
  }
];

export const iranActorEvidenceNotes = {
  inventory: "The 2025 peer-reviewed review compiles Iranian tissue-engineering entities using data gathered through 2024, including 17 service providers. It classifies service providers broadly as cell-related or equipment-related; the added service-provider records are therefore tagged as broader tissue engineering rather than confirmed cell-therapy operators. The review does not provide a verified, current service catalogue for each organization. This is not a dedicated cell-therapy company census.",
  freshness: "Organization profiles are a curated historical baseline, not a live verification of legal status, operations, licenses, capacity, contacts or sales. Re-verify directly before commercial, procurement or regulatory decisions."
};
