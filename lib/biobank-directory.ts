export type BiobankResourceKind =
  | "cord-blood-bank"
  | "cell-therapy-processing"
  | "research-biobank"
  | "stem-cell-repository";

export type BiobankSource = {
  label: string;
  url: string;
  role: "official" | "accreditor" | "directory";
};

export type BiobankResource = {
  id: string;
  name: string;
  nameFa: string;
  country: string;
  countryFa: string;
  city: string;
  cityFa: string;
  kind: BiobankResourceKind;
  kindLabel: string;
  kindLabelFa: string;
  summary: string;
  summaryFa: string;
  materials: string[];
  materialsFa: string[];
  services: string[];
  servicesFa: string[];
  verification: "accreditor-listed" | "independent-directory" | "directory-listed";
  verificationLabel: string;
  verificationLabelFa: string;
  accreditation?: string;
  accreditationFa?: string;
  sources: BiobankSource[];
  reviewedOn: string;
  caveat?: string;
  caveatFa?: string;
};

export const biobankResources: BiobankResource[] = [
  {
    id: "royan-stem-cell-technology",
    name: "Royan Stem Cell Technology",
    nameFa: "فناوری سلول‌های بنیادی رویان",
    country: "Iran",
    countryFa: "ایران",
    city: "Tehran",
    cityFa: "تهران",
    kind: "cord-blood-bank",
    kindLabel: "Public & family cord blood bank",
    kindLabelFa: "بانک عمومی و خانوادگی خون بندناف",
    summary:
      "A cord-blood banking organization in Iran. An independent specialist directory describes public and family banking; the organization’s own website is provided for direct confirmation of current services.",
    summaryFa:
      "مرکز فعال در حوزه بانک خون بندناف در ایران. یک فهرست تخصصی مستقل، فعالیت بانک عمومی و خانوادگی را برای آن ذکر می‌کند؛ برای تأیید خدمات جاری باید اطلاعات مستقیماً از خود مرکز دریافت شود.",
    materials: ["Umbilical cord blood", "Hematopoietic stem-cell source"],
    materialsFa: ["خون بندناف", "منبع سلول‌های بنیادی خون‌ساز"],
    services: ["Collection coordination", "Processing and cryostorage (confirm current scope)"],
    servicesFa: ["هماهنگی جمع‌آوری", "پردازش و نگهداری انجمادی (نیازمند تأیید دامنه جاری خدمات)"],
    verification: "independent-directory",
    verificationLabel: "Independent directory profile · verify with provider",
    verificationLabelFa: "پروفایل در فهرست مستقل · نیازمند تأیید مستقیم از مرکز",
    sources: [
      { label: "Official organization website", url: "https://www.rsct.ir/", role: "official" },
      { label: "Parents Guide to Cord Blood profile", url: "https://parentsguidecordblood.org/en/bank/royan", role: "directory" },
    ],
    reviewedOn: "2026-12-26",
    caveat:
      "No current FACT or NetCord-FACT accreditation claim is made here. Confirm current accreditation, service scope, eligibility and access terms directly with the organization.",
    caveatFa:
      "در این پروفایل ادعایی درباره اعتباربخشی جاری FACT یا NetCord-FACT مطرح نمی‌شود. وضعیت اعتباربخشی، دامنه خدمات، شرایط پذیرش و دسترسی باید مستقیماً از مرکز استعلام شود.",
  },
  {
    id: "cleveland-cord-blood-center",
    name: "Cleveland Cord Blood Center",
    nameFa: "مرکز خون بندناف کلیولند",
    country: "United States",
    countryFa: "ایالات متحده",
    city: "Cleveland, Ohio",
    cityFa: "کلیولند، اوهایو",
    kind: "cord-blood-bank",
    kindLabel: "Unrelated-donor cord blood bank",
    kindLabelFa: "بانک خون بندناف با اهدای غیرخویشاوندی",
    summary:
      "Listed by FACT as a cord-blood organization with unrelated cord-blood banking under the NetCord-FACT Cord Blood Banking Standards.",
    summaryFa:
      "در فهرست رسمی FACT به‌عنوان مرکز خون بندناف با واحدهای اهدایی غیرخویشاوندی و استاندارد NetCord-FACT ثبت شده است.",
    materials: ["Unrelated-donor umbilical cord blood"],
    materialsFa: ["خون بندناف اهدایی غیرخویشاوندی"],
    services: ["Cord blood banking", "Donor-unit listing and release pathways (confirm with provider)"],
    servicesFa: ["بانکداری خون بندناف", "مسیرهای فهرست‌سازی و عرضه واحد اهدایی (نیازمند تأیید از مرکز)"],
    verification: "accreditor-listed",
    verificationLabel: "Listed in the official FACT directory",
    verificationLabelFa: "در فهرست رسمی اعتباربخشی FACT ثبت شده",
    accreditation: "NetCord-FACT Cord Blood Banking",
    accreditationFa: "استاندارد بانکداری خون بندناف NetCord-FACT",
    sources: [
      { label: "FACT accredited organizations — cord blood filter", url: "https://accredited.factglobal.org/?_sft_category=cord-blood", role: "accreditor" },
      { label: "FACT standards", url: "https://www.factglobal.org/standards/", role: "accreditor" },
    ],
    reviewedOn: "2026-12-26",
    caveat: "Directory inclusion is not a guarantee of cross-border unit availability or eligibility for a particular patient.",
    caveatFa: "ثبت در فهرست به معنی تضمین دسترسی فرامرزی به واحدها یا مناسب‌بودن آن‌ها برای یک بیمار مشخص نیست.",
  },
  {
    id: "andalusia-cord-blood-bank",
    name: "Banco de Sangre de Cordón Umbilical de Andalucía",
    nameFa: "بانک خون بندناف اندلس",
    country: "Spain",
    countryFa: "اسپانیا",
    city: "Málaga, Andalusia",
    cityFa: "مالاگا، اندلس",
    kind: "cord-blood-bank",
    kindLabel: "Related and unrelated cord blood bank",
    kindLabelFa: "بانک خون بندناف خویشاوندی و غیرخویشاوندی",
    summary:
      "Listed by FACT for related and unrelated cord-blood banking under the NetCord-FACT Cord Blood Banking Standards.",
    summaryFa:
      "در فهرست رسمی FACT برای بانکداری خون بندناف خویشاوندی و غیرخویشاوندی با استاندارد NetCord-FACT ثبت شده است.",
    materials: ["Related-donor cord blood", "Unrelated-donor cord blood"],
    materialsFa: ["خون بندناف اهدایی خویشاوندی", "خون بندناف اهدایی غیرخویشاوندی"],
    services: ["Cord blood collection and banking (scope per official centre information)"],
    servicesFa: ["جمع‌آوری و بانکداری خون بندناف (دامنه دقیق مطابق اطلاعات رسمی مرکز)"],
    verification: "accreditor-listed",
    verificationLabel: "Listed in the official FACT directory",
    verificationLabelFa: "در فهرست رسمی اعتباربخشی FACT ثبت شده",
    accreditation: "NetCord-FACT Cord Blood Banking",
    accreditationFa: "استاندارد بانکداری خون بندناف NetCord-FACT",
    sources: [
      { label: "FACT accredited organizations — cord blood filter", url: "https://accredited.factglobal.org/?_sft_category=cord-blood", role: "accreditor" },
      { label: "FACT cord blood standards", url: "https://www.factglobal.org/cbstandards/", role: "accreditor" },
    ],
    reviewedOn: "2026-12-26",
    caveat: "Confirm current operational status, access criteria and release arrangements with the bank.",
    caveatFa: "وضعیت عملیاتی جاری، معیارهای دسترسی و شرایط عرضه واحدها باید از خود بانک تأیید شود.",
  },
  {
    id: "abu-dhabi-stem-cells-center",
    name: "Abu Dhabi Stem Cells Center",
    nameFa: "مرکز سلول‌های بنیادی ابوظبی",
    country: "United Arab Emirates",
    countryFa: "امارات متحده عربی",
    city: "Abu Dhabi",
    cityFa: "ابوظبی",
    kind: "cell-therapy-processing",
    kindLabel: "Cellular therapy processing centre",
    kindLabelFa: "مرکز پردازش درمان‌های سلولی",
    summary:
      "FACT lists the centre for cellular-therapy processing and identifies FACT-JACIE Hematopoietic Cellular Therapy standards. It is presented as a processing centre, not labelled as a general-purpose biobank.",
    summaryFa:
      "FACT این مرکز را برای پردازش درمان‌های سلولی فهرست کرده و استاندارد FACT-JACIE درمان سلولی خون‌ساز را ذکر می‌کند. این مرکز به‌عنوان مرکز پردازش معرفی شده، نه یک زیست‌بانک عمومی.",
    materials: ["Hematopoietic cellular therapy materials (service scope to confirm)"],
    materialsFa: ["مواد و فرآورده‌های مرتبط با درمان سلولی خون‌ساز (دامنه خدمات نیازمند تأیید)"],
    services: ["Cellular therapy processing"],
    servicesFa: ["پردازش درمان‌های سلولی"],
    verification: "accreditor-listed",
    verificationLabel: "Listed in the official FACT directory",
    verificationLabelFa: "در فهرست رسمی FACT ثبت شده",
    accreditation: "FACT-JACIE Hematopoietic Cellular Therapy",
    accreditationFa: "استاندارد FACT-JACIE درمان سلولی خون‌ساز",
    sources: [
      { label: "FACT accredited organizations", url: "https://accredited.factglobal.org/", role: "accreditor" },
      { label: "FACT standards", url: "https://www.factglobal.org/standards/", role: "accreditor" },
    ],
    reviewedOn: "2026-12-26",
    caveat: "This listing supports a processing-centre classification; it does not establish that the centre operates a public biobank or distributes samples.",
    caveatFa: "این ثبت، طبقه‌بندی مرکز به‌عنوان مرکز پردازش را پشتیبانی می‌کند؛ اما اثبات نمی‌کند که مرکز زیست‌بانک عمومی دارد یا نمونه توزیع می‌کند.",
  },
  {
    id: "qatar-biobank",
    name: "Qatar Biobank",
    nameFa: "زیست‌بانک قطر",
    country: "Qatar",
    countryFa: "قطر",
    city: "Doha",
    cityFa: "دوحه",
    kind: "research-biobank",
    kindLabel: "Population and health-research biobank",
    kindLabelFa: "زیست‌بانک جمعیتی و پژوهش سلامت",
    summary:
      "Appears in the international Biobank Resource Centre locator. Included as a research-resource discovery point, not as evidence of clinical-grade cell-therapy product supply.",
    summaryFa:
      "در جست‌وجوگر بین‌المللی Biobank Resource Centre فهرست شده است. این رکورد برای کشف منابع پژوهشی است و به معنی تأمین فرآورده بالینی سلول‌درمانی نیست.",
    materials: ["Human biospecimens and associated research data (collection-level details to confirm)"],
    materialsFa: ["نمونه‌های زیستی انسانی و داده‌های پژوهشی مرتبط (جزئیات هر مجموعه نیازمند بررسی)"],
    services: ["Research biobank resource discovery"],
    servicesFa: ["شناسایی منابع زیست‌بانکی پژوهشی"],
    verification: "directory-listed",
    verificationLabel: "Listed in an international biobank locator",
    verificationLabelFa: "ثبت‌شده در جست‌وجوگر بین‌المللی زیست‌بانک‌ها",
    sources: [
      { label: "Biobank Resource Centre locator", url: "https://biobanking.org/locator", role: "directory" },
    ],
    reviewedOn: "2026-12-26",
    caveat: "Collection availability, access governance, consent scope and relevance to a specific CGT study must be confirmed with the biobank.",
    caveatFa: "موجودی مجموعه‌ها، حاکمیت دسترسی، دامنه رضایت آگاهانه و ارتباط با یک مطالعه مشخص سلول‌درمانی یا ژن‌درمانی باید از زیست‌بانک تأیید شود.",
  },
  {
    "id": "anthony-nolan-cord-blood-bank",
    "name": "The Anthony Nolan Cord Blood Bank",
    "nameFa": "بانک خون بندناف آنتونی نولان",
    "country": "United Kingdom",
    "countryFa": "بریتانیا",
    "city": "Nottingham",
    "cityFa": "ناتینگهام",
    "kind": "cord-blood-bank",
    "kindLabel": "Related / unrelated cord blood bank",
    "kindLabelFa": "بانک خون بندناف خویشاوندی / غیرخویشاوندی",
    "summary": "FACT lists this bank for related and unrelated cord-blood banking under NetCord-FACT standards.",
    "summaryFa": "FACT این بانک را برای خون بندناف خویشاوندی و غیرخویشاوندی با استاندارد NetCord-FACT فهرست کرده است.",
    "materials": [
      "Related-donor cord blood",
      "Unrelated-donor cord blood"
    ],
    "materialsFa": [
      "خون بندناف خویشاوندی",
      "خون بندناف غیرخویشاوندی"
    ],
    "services": [
      "Cord blood banking; confirm current collection and release scope"
    ],
    "servicesFa": [
      "بانکداری خون بندناف؛ دامنه جاری جمع‌آوری و عرضه نیازمند تأیید"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT — United Kingdom",
        "url": "https://accredited.factglobal.org/country/united-kingdom/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "FACT directory inclusion does not establish real-time inventory, patient matching or cross-border access.",
    "caveatFa": "ثبت در دایرکتوری FACT به معنی موجودی لحظه‌ای، تطبیق بیمار یا دسترسی فرامرزی نیست."
  },
  {
    "id": "nhs-cord-blood-bank",
    "name": "NHS Cord Blood Bank",
    "nameFa": "بانک خون بندناف NHS",
    "country": "United Kingdom",
    "countryFa": "بریتانیا",
    "city": "Bristol",
    "cityFa": "بریستول",
    "kind": "cord-blood-bank",
    "kindLabel": "Related / unrelated cord blood bank",
    "kindLabelFa": "بانک خون بندناف خویشاوندی / غیرخویشاوندی",
    "summary": "FACT lists the NHS Cord Blood Bank for unrelated cord-blood banking under NetCord-FACT standards.",
    "summaryFa": "FACT بانک خون بندناف NHS را برای واحدهای اهدایی غیرخویشاوندی با استاندارد NetCord-FACT ثبت کرده است.",
    "materials": [
      "Unrelated-donor cord blood"
    ],
    "materialsFa": [
      "خون بندناف اهدایی غیرخویشاوندی"
    ],
    "services": [
      "Cord blood banking; confirm current collection and release scope"
    ],
    "servicesFa": [
      "بانکداری خون بندناف؛ دامنه جاری جمع‌آوری و عرضه نیازمند تأیید"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT — United Kingdom",
        "url": "https://accredited.factglobal.org/country/united-kingdom/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "FACT directory inclusion does not establish real-time inventory, patient matching or cross-border access.",
    "caveatFa": "ثبت در دایرکتوری FACT به معنی موجودی لحظه‌ای، تطبیق بیمار یا دسترسی فرامرزی نیست."
  },
  {
    "id": "jose-carreras-cord-blood-bank",
    "name": "José Carreras Cord Blood Bank Düsseldorf",
    "nameFa": "بانک خون بندناف خوزه کارراس دوسلدورف",
    "country": "Germany",
    "countryFa": "آلمان",
    "city": "Düsseldorf",
    "cityFa": "دوسلدورف",
    "kind": "cord-blood-bank",
    "kindLabel": "Related / unrelated cord blood bank",
    "kindLabelFa": "بانک خون بندناف خویشاوندی / غیرخویشاوندی",
    "summary": "FACT lists this bank for related and unrelated cord-blood banking under NetCord-FACT standards.",
    "summaryFa": "FACT این بانک را برای خون بندناف خویشاوندی و غیرخویشاوندی با استاندارد NetCord-FACT ثبت کرده است.",
    "materials": [
      "Related-donor cord blood",
      "Unrelated-donor cord blood"
    ],
    "materialsFa": [
      "خون بندناف خویشاوندی",
      "خون بندناف غیرخویشاوندی"
    ],
    "services": [
      "Cord blood banking; confirm current collection and release scope"
    ],
    "servicesFa": [
      "بانکداری خون بندناف؛ دامنه جاری جمع‌آوری و عرضه نیازمند تأیید"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT — Germany",
        "url": "https://accredited.factglobal.org/country/germany/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "FACT directory inclusion does not establish real-time inventory, patient matching or cross-border access.",
    "caveatFa": "ثبت در دایرکتوری FACT به معنی موجودی لحظه‌ای، تطبیق بیمار یا دسترسی فرامرزی نیست."
  },
  {
    "id": "dkms-stem-cell-bank",
    "name": "DKMS Stem Cell Bank",
    "nameFa": "بانک سلول‌های بنیادی DKMS",
    "country": "Germany",
    "countryFa": "آلمان",
    "city": "Dresden",
    "cityFa": "درسدن",
    "kind": "cord-blood-bank",
    "kindLabel": "Related / unrelated cord blood bank",
    "kindLabelFa": "بانک خون بندناف خویشاوندی / غیرخویشاوندی",
    "summary": "FACT lists DKMS Stem Cell Bank for related and unrelated cord-blood banking under NetCord-FACT standards.",
    "summaryFa": "FACT بانک سلول‌های بنیادی DKMS را برای خون بندناف خویشاوندی و غیرخویشاوندی با استاندارد NetCord-FACT ثبت کرده است.",
    "materials": [
      "Related-donor cord blood",
      "Unrelated-donor cord blood"
    ],
    "materialsFa": [
      "خون بندناف خویشاوندی",
      "خون بندناف غیرخویشاوندی"
    ],
    "services": [
      "Cord blood banking; confirm current collection and release scope"
    ],
    "servicesFa": [
      "بانکداری خون بندناف؛ دامنه جاری جمع‌آوری و عرضه نیازمند تأیید"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT — Germany",
        "url": "https://accredited.factglobal.org/country/germany/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "FACT directory inclusion does not establish real-time inventory, patient matching or cross-border access.",
    "caveatFa": "ثبت در دایرکتوری FACT به معنی موجودی لحظه‌ای، تطبیق بیمار یا دسترسی فرامرزی نیست."
  },
  {
    "id": "canadian-blood-services-cord-blood-bank",
    "name": "Canadian Blood Services’ Cord Blood Bank",
    "nameFa": "بانک خون بندناف خدمات خون کانادا",
    "country": "Canada",
    "countryFa": "کانادا",
    "city": "Ottawa, Ontario",
    "cityFa": "اتاوا، انتاریو",
    "kind": "cord-blood-bank",
    "kindLabel": "Related / unrelated cord blood bank",
    "kindLabelFa": "بانک خون بندناف خویشاوندی / غیرخویشاوندی",
    "summary": "FACT lists this bank for unrelated cord-blood banking under NetCord-FACT standards.",
    "summaryFa": "FACT این بانک را برای بانکداری خون بندناف غیرخویشاوندی با استاندارد NetCord-FACT فهرست کرده است.",
    "materials": [
      "Unrelated-donor cord blood"
    ],
    "materialsFa": [
      "خون بندناف اهدایی غیرخویشاوندی"
    ],
    "services": [
      "Cord blood banking; confirm current collection and release scope"
    ],
    "servicesFa": [
      "بانکداری خون بندناف؛ دامنه جاری جمع‌آوری و عرضه نیازمند تأیید"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT institution profile",
        "url": "https://accredited.factglobal.org/institutions/876-2/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "FACT directory inclusion does not establish real-time inventory, patient matching or cross-border access.",
    "caveatFa": "ثبت در دایرکتوری FACT به معنی موجودی لحظه‌ای، تطبیق بیمار یا دسترسی فرامرزی نیست."
  },
  {
    "id": "bmdi-cord-blood-bank",
    "name": "BMDI Cord Blood Bank",
    "nameFa": "بانک خون بندناف BMDI",
    "country": "Australia",
    "countryFa": "استرالیا",
    "city": "Parkville, Victoria",
    "cityFa": "پارک‌ویل، ویکتوریا",
    "kind": "cord-blood-bank",
    "kindLabel": "Related / unrelated cord blood bank",
    "kindLabelFa": "بانک خون بندناف خویشاوندی / غیرخویشاوندی",
    "summary": "FACT lists BMDI Cord Blood Bank for unrelated cord-blood banking under NetCord-FACT standards.",
    "summaryFa": "FACT بانک خون بندناف BMDI را برای بانکداری خون بندناف غیرخویشاوندی با استاندارد NetCord-FACT ثبت کرده است.",
    "materials": [
      "Unrelated-donor cord blood"
    ],
    "materialsFa": [
      "خون بندناف اهدایی غیرخویشاوندی"
    ],
    "services": [
      "Cord blood banking; confirm current collection and release scope"
    ],
    "servicesFa": [
      "بانکداری خون بندناف؛ دامنه جاری جمع‌آوری و عرضه نیازمند تأیید"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT — Australia",
        "url": "https://accredited.factglobal.org/country/australia/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "FACT directory inclusion does not establish real-time inventory, patient matching or cross-border access.",
    "caveatFa": "ثبت در دایرکتوری FACT به معنی موجودی لحظه‌ای، تطبیق بیمار یا دسترسی فرامرزی نیست."
  },
  {
    "id": "ebisc-ipsc-bank",
    "name": "European Bank for induced pluripotent Stem Cells (EBiSC)",
    "nameFa": "بانک اروپایی سلول‌های بنیادی پرتوان القایی (EBiSC)",
    "country": "United Kingdom / Germany",
    "countryFa": "بریتانیا / آلمان",
    "city": "European multi-site repository",
    "cityFa": "مخزن چندمکانه اروپایی",
    "kind": "stem-cell-repository",
    "kindLabel": "Research-grade iPSC repository",
    "kindLabelFa": "مخزن پژوهشی سلول‌های iPSC",
    "summary": "EBiSC banks human iPSC lines, reviews ethical provenance, performs quality control and distributes research-grade lines and associated data to academic and industry researchers.",
    "summaryFa": "EBiSC رده‌های انسانی iPSC را نگهداری می‌کند، منشأ اخلاقی آن‌ها را بررسی می‌کند، کنترل کیفیت انجام می‌دهد و رده‌های پژوهشی و داده‌های همراه را در اختیار پژوهشگران دانشگاهی و صنعتی قرار می‌دهد.",
    "materials": [
      "Human induced pluripotent stem-cell lines (iPSC)",
      "Associated cell-line data"
    ],
    "materialsFa": [
      "رده‌های سلول بنیادی پرتوان القایی انسانی (iPSC)",
      "داده‌های همراه رده سلولی"
    ],
    "services": [
      "iPSC banking",
      "Quality control",
      "Research-grade distribution",
      "Cell-line catalogue"
    ],
    "servicesFa": [
      "بانکداری iPSC",
      "کنترل کیفیت",
      "توزیع رده‌های پژوهشی",
      "کاتالوگ رده‌های سلولی"
    ],
    "verification": "independent-directory",
    "verificationLabel": "Provider catalogue and independent programme profile",
    "verificationLabelFa": "کاتالوگ ارائه‌دهنده و پروفایل برنامه مستقل",
    "sources": [
      {
        "label": "EBiSC official catalogue",
        "url": "https://ebisc.org/ebisc_catalogue.html",
        "role": "official"
      },
      {
        "label": "EBiSC profile — EJP RD",
        "url": "https://www.ejprarediseases.org/ebisc-bank-for-induced-pluripotent-stem-cell-ipsc-lines/",
        "role": "directory"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "These are research-grade resources; their availability does not imply authorisation or suitability for clinical administration.",
    "caveatFa": "این منابع در سطح پژوهشی هستند؛ وجود آن‌ها به معنی مجوز یا مناسب‌بودن برای تجویز بالینی نیست."
  },
  {
    "id": "hellenic-cord-blood-bank",
    "name": "Hellenic Cord Blood Bank",
    "nameFa": "بانک خون بندناف یونان",
    "country": "Greece",
    "countryFa": "یونان",
    "city": "Athens",
    "cityFa": "آتن",
    "kind": "cord-blood-bank",
    "kindLabel": "Related and unrelated cord blood bank",
    "kindLabelFa": "بانک خون بندناف خویشاوندی و غیرخویشاوندی",
    "summary": "The Academy of Athens describes a licensed cord-blood bank performing collection, processing, quality control and cryopreservation; FACT lists it under NetCord-FACT cord-blood banking.",
    "summaryFa": "بنیاد پژوهشی آکادمی آتن این مرکز را بانک دارای مجوز برای جمع‌آوری، پردازش، کنترل کیفیت و نگهداری انجمادی خون بندناف معرفی می‌کند؛ FACT نیز آن را در استاندارد NetCord-FACT فهرست کرده است.",
    "materials": [
      "Related and unrelated cord blood",
      "Cord tissue (provider scope)"
    ],
    "materialsFa": [
      "خون بندناف خویشاوندی و غیرخویشاوندی",
      "بافت بندناف (دامنه خدمات نیازمند تأیید)"
    ],
    "services": [
      "Collection",
      "Processing and quality control",
      "Cryopreservation"
    ],
    "servicesFa": [
      "جمع‌آوری",
      "پردازش و کنترل کیفیت",
      "نگهداری انجمادی"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "FACT-listed; Greek Ministry of Health licence described by provider",
    "verificationLabelFa": "ثبت‌شده در FACT؛ مجوز وزارت بهداشت یونان طبق اعلام ارائه‌دهنده",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT institution profile",
        "url": "https://accredited.factglobal.org/institutions/hellenic-cord-blood-bank/",
        "role": "accreditor"
      },
      {
        "label": "Academy of Athens — Hellenic Cord Blood Bank",
        "url": "https://www.bioacademy.gr/health-services/H8KK/hellenic-cord-blood-bank?lang=en",
        "role": "official"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "Confirm current unit inventory, eligibility and international release criteria with the bank.",
    "caveatFa": "موجودی جاری واحدها، شرایط پذیرش و معیارهای عرضه بین‌المللی را مستقیماً از بانک استعلام کنید."
  },
  {
    "id": "cord-blood-bank-ankara",
    "name": "Cord Blood Bank of Ankara (Ankara University)",
    "nameFa": "بانک خون بندناف آنکارا (دانشگاه آنکارا)",
    "country": "Türkiye",
    "countryFa": "ترکیه",
    "city": "Ankara",
    "cityFa": "آنکارا",
    "kind": "cord-blood-bank",
    "kindLabel": "Related and unrelated cord blood bank",
    "kindLabelFa": "بانک خون بندناف خویشاوندی و غیرخویشاوندی",
    "summary": "FACT lists the Ankara bank under NetCord-FACT standards. The specialist bank profile describes collection, cryopreservation, storage, selection and release for transplantation.",
    "summaryFa": "FACT بانک خون بندناف آنکارا را ذیل استاندارد NetCord-FACT ثبت کرده است. پروفایل تخصصی مرکز، جمع‌آوری، نگهداری انجمادی، ذخیره‌سازی، انتخاب و عرضه برای پیوند را شرح می‌دهد.",
    "materials": [
      "Related and unrelated cord blood"
    ],
    "materialsFa": [
      "خون بندناف خویشاوندی و غیرخویشاوندی"
    ],
    "services": [
      "Collection and cryopreservation",
      "Storage and unit release"
    ],
    "servicesFa": [
      "جمع‌آوری و نگهداری انجمادی",
      "ذخیره‌سازی و عرضه واحدها"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT institution profile",
        "url": "https://accredited.factglobal.org/institutions/cord-blood-bank-of-ankara/",
        "role": "accreditor"
      },
      {
        "label": "Ankara bank profile",
        "url": "https://parentsguidecordblood.org/en/banks/ankara-kordon-kani-bankasi",
        "role": "directory"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "Confirm current service scope, national registry arrangements and access requirements with the provider.",
    "caveatFa": "دامنه جاری خدمات، ارتباط با رجیستری ملی و شرایط دسترسی را از ارائه‌دهنده تأیید کنید."
  },
  {
    "id": "unicatt-cord-blood-bank",
    "name": "UNICATT Cord Blood Bank — Policlinico Gemelli",
    "nameFa": "بانک خون بندناف UNICATT — پلی‌کلینیک جملی",
    "country": "Italy",
    "countryFa": "ایتالیا",
    "city": "Rome",
    "cityFa": "رم",
    "kind": "cord-blood-bank",
    "kindLabel": "Related and unrelated cord blood bank",
    "kindLabelFa": "بانک خون بندناف خویشاوندی و غیرخویشاوندی",
    "summary": "FACT lists UNICATT under NetCord-FACT standards. The provider profile describes a public, non-profit bank within the Gemelli hospital blood-transfusion service.",
    "summaryFa": "FACT بانک UNICATT را ذیل استاندارد NetCord-FACT فهرست کرده است. پروفایل ارائه‌دهنده آن را بانک عمومی و غیرانتفاعی در مجموعه خدمات انتقال خون بیمارستان جملی معرفی می‌کند.",
    "materials": [
      "Related and unrelated cord blood"
    ],
    "materialsFa": [
      "خون بندناف خویشاوندی و غیرخویشاوندی"
    ],
    "services": [
      "Donor recruitment and follow-up",
      "Processing and cryopreservation",
      "Unit distribution"
    ],
    "servicesFa": [
      "جذب و پیگیری اهداکننده",
      "پردازش و نگهداری انجمادی",
      "توزیع واحدها"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "FACT-listed; provider profile available",
    "verificationLabelFa": "ثبت‌شده در FACT؛ دارای پروفایل رسمی ارائه‌دهنده",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT institution profile",
        "url": "https://accredited.factglobal.org/institutions/unicatt-cord-blood-bank/",
        "role": "accreditor"
      },
      {
        "label": "Policlinico Gemelli — UNICATT profile",
        "url": "https://parentsguidecordblood.org/en/banks/unicatt-rome-cord-blood-bank",
        "role": "directory"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "Confirm current inventory and the relevant national/international registry pathway before a clinical request.",
    "caveatFa": "پیش از درخواست بالینی، موجودی جاری و مسیر رجیستری ملی یا بین‌المللی مربوط را تأیید کنید."
  },
  {
    "id": "basel-cord-blood-bank",
    "name": "Cord Blood Bank — University Hospital Basel",
    "nameFa": "بانک خون بندناف بیمارستان دانشگاهی بازل",
    "country": "Switzerland",
    "countryFa": "سوئیس",
    "city": "Basel",
    "cityFa": "بازل",
    "kind": "cord-blood-bank",
    "kindLabel": "Related and unrelated cord blood bank",
    "kindLabelFa": "بانک خون بندناف خویشاوندی و غیرخویشاوندی",
    "summary": "FACT lists the bank under NetCord-FACT. University Hospital Basel describes it as a public cord-blood bank whose unrelated units can be requested by transplant centres through the Swiss Stem Cell Registry.",
    "summaryFa": "FACT این بانک را ذیل استاندارد NetCord-FACT فهرست کرده است. بیمارستان دانشگاهی بازل آن را بانک عمومی معرفی می‌کند که واحدهای غیرخویشاوندی از مسیر رجیستری سلول‌های بنیادی سوئیس قابل درخواست‌اند.",
    "materials": [
      "Related and unrelated cord blood"
    ],
    "materialsFa": [
      "خون بندناف خویشاوندی و غیرخویشاوندی"
    ],
    "services": [
      "Public cord-blood banking",
      "Cryostorage and registry-based unit requests"
    ],
    "servicesFa": [
      "بانکداری عمومی خون بندناف",
      "نگهداری انجمادی و درخواست واحد از مسیر رجیستری"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "FACT-listed; official hospital profile",
    "verificationLabelFa": "ثبت‌شده در FACT؛ دارای پروفایل رسمی بیمارستان",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT profile",
        "url": "https://accredited.factglobal.org/city/basel/",
        "role": "accreditor"
      },
      {
        "label": "University Hospital Basel",
        "url": "https://wwwprod.unispital-basel.ch/en/frauenklinik/angebot/cordbloodbank",
        "role": "official"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "Unit requests follow clinical matching and registry rules; the directory is not a real-time inventory.",
    "caveatFa": "درخواست واحد تابع تطابق بالینی و مقررات رجیستری است؛ این دایرکتوری موجودی لحظه‌ای نیست."
  },
  {
    "id": "sydney-cord-blood-bank",
    "name": "Sydney Cord Blood Bank — Sydney Children’s Hospital Network",
    "nameFa": "بانک خون بندناف سیدنی — شبکه بیمارستان کودکان سیدنی",
    "country": "Australia",
    "countryFa": "استرالیا",
    "city": "Randwick, New South Wales",
    "cityFa": "رندویک، نیو ساوت ولز",
    "kind": "cord-blood-bank",
    "kindLabel": "Unrelated-donor cord blood bank",
    "kindLabelFa": "بانک خون بندناف با اهدای غیرخویشاوندی",
    "summary": "FACT lists the bank for unrelated cord blood. The hospital and bank foundation describe collection, storage and international distribution for matched transplant recipients.",
    "summaryFa": "FACT این بانک را برای خون بندناف غیرخویشاوندی ثبت کرده است. بیمارستان و بنیاد بانک، جمع‌آوری، نگهداری و توزیع بین‌المللی برای گیرندگان دارای تطابق را شرح می‌دهند.",
    "materials": [
      "Unrelated-donor cord blood"
    ],
    "materialsFa": [
      "خون بندناف اهدایی غیرخویشاوندی"
    ],
    "services": [
      "Collection and storage",
      "Distribution for matched transplantation"
    ],
    "servicesFa": [
      "جمع‌آوری و نگهداری",
      "توزیع برای پیوند پس از تطابق"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "FACT-listed; official hospital profile",
    "verificationLabelFa": "ثبت‌شده در FACT؛ دارای پروفایل رسمی بیمارستان",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT institution profile",
        "url": "https://accredited.factglobal.org/institutions/sydney-cord-blood-bank/",
        "role": "accreditor"
      },
      {
        "label": "Sydney Children’s Hospital Network",
        "url": "https://www.schn.health.nsw.gov.au/sydney-cord-blood-bank-sydney-childrens-hospital-randwick",
        "role": "official"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "Confirm current unit availability, clinical matching and international shipping requirements.",
    "caveatFa": "موجودی جاری، تطابق بالینی و الزامات ارسال بین‌المللی را تأیید کنید."
  },
  {
    "id": "queensland-cord-blood-bank",
    "name": "Queensland Cord Blood Bank at The Mater",
    "nameFa": "بانک خون بندناف کوئینزلند در مرکز Mater",
    "country": "Australia",
    "countryFa": "استرالیا",
    "city": "South Brisbane, Queensland",
    "cityFa": "ساوت بریزبن، کوئینزلند",
    "kind": "cord-blood-bank",
    "kindLabel": "Unrelated-donor cord blood bank",
    "kindLabelFa": "بانک خون بندناف با اهدای غیرخویشاوندی",
    "summary": "FACT lists Queensland Cord Blood Bank at The Mater for unrelated cord-blood banking under NetCord-FACT standards.",
    "summaryFa": "FACT بانک خون بندناف کوئینزلند در مرکز Mater را برای بانکداری خون بندناف غیرخویشاوندی با استاندارد NetCord-FACT ثبت کرده است.",
    "materials": [
      "Unrelated-donor cord blood"
    ],
    "materialsFa": [
      "خون بندناف اهدایی غیرخویشاوندی"
    ],
    "services": [
      "Cord blood banking (current operating scope to confirm)"
    ],
    "servicesFa": [
      "بانکداری خون بندناف (دامنه عملیاتی جاری نیازمند تأیید)"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT — Queensland listings",
        "url": "https://accredited.factglobal.org/state/queensland/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "Confirm current collection activity, inventory and access criteria with the provider.",
    "caveatFa": "فعالیت جاری جمع‌آوری، موجودی و معیارهای دسترسی را از ارائه‌دهنده تأیید کنید."
  },
  {
    "id": "hong-kong-red-cross-cord-blood-bank",
    "name": "Hong Kong Red Cross Blood Transfusion Service Cord Blood Bank",
    "nameFa": "بانک خون بندناف خدمات انتقال خون صلیب سرخ هنگ‌کنگ",
    "country": "Hong Kong",
    "countryFa": "هنگ‌کنگ",
    "city": "Yaumatei, Kowloon",
    "cityFa": "یوماتی، کولون",
    "kind": "cord-blood-bank",
    "kindLabel": "Accredited storage and distribution bank",
    "kindLabelFa": "بانک دارای ثبت نگهداری و توزیع",
    "summary": "FACT lists this bank for storage and distribution, and explicitly marks it as currently not accepting new cord-blood units.",
    "summaryFa": "FACT این بانک را برای نگهداری و توزیع ثبت کرده و صراحتاً اعلام می‌کند که در حال حاضر واحدهای جدید خون بندناف نمی‌پذیرد.",
    "materials": [
      "Previously banked cord-blood units (scope per provider)"
    ],
    "materialsFa": [
      "واحدهای قبلاً ذخیره‌شده خون بندناف (دامنه مطابق اعلام مرکز)"
    ],
    "services": [
      "Storage and distribution of existing units"
    ],
    "servicesFa": [
      "نگهداری و توزیع واحدهای موجود"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "FACT-listed — not accepting new units",
    "verificationLabelFa": "ثبت‌شده در FACT — پذیرش واحد جدید ندارد",
    "accreditation": "NetCord-FACT Cord Blood Banking (storage and distribution)",
    "accreditationFa": "استاندارد NetCord-FACT (نگهداری و توزیع)",
    "sources": [
      {
        "label": "FACT status listing",
        "url": "https://accredited.factglobal.org/cordblood/currently-not-accepting-new-cord-blood-units/",
        "role": "accreditor"
      },
      {
        "label": "FACT Hong Kong profile",
        "url": "https://accredited.factglobal.org/country/hong-kong/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "Do not interpret this record as accepting new donations; verify any existing-unit service directly with the bank.",
    "caveatFa": "این رکورد به معنی پذیرش اهدای جدید نیست؛ هرگونه خدمت مربوط به واحدهای موجود را مستقیماً از بانک استعلام کنید."
  },
  {
    "id": "treviso-cord-blood-bank",
    "name": "Treviso Cord Blood Bank",
    "nameFa": "بانک خون بندناف ترویزو",
    "country": "Italy",
    "countryFa": "ایتالیا",
    "city": "Treviso",
    "cityFa": "ترویزو",
    "kind": "cord-blood-bank",
    "kindLabel": "Related and unrelated cord blood bank",
    "kindLabelFa": "بانک خون بندناف خویشاوندی و غیرخویشاوندی",
    "summary": "FACT lists Treviso Cord Blood Bank under NetCord-FACT cord-blood banking standards.",
    "summaryFa": "FACT بانک خون بندناف ترویزو را ذیل استانداردهای بانکداری خون بندناف NetCord-FACT ثبت کرده است.",
    "materials": [
      "Related and unrelated cord blood"
    ],
    "materialsFa": [
      "خون بندناف خویشاوندی و غیرخویشاوندی"
    ],
    "services": [
      "Cord blood banking (current scope to confirm)"
    ],
    "servicesFa": [
      "بانکداری خون بندناف (دامنه جاری نیازمند تأیید)"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT — Italy listings",
        "url": "https://accredited.factglobal.org/country/italy/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "Confirm current operations and collection/donation eligibility with the bank.",
    "caveatFa": "فعالیت جاری و شرایط پذیرش اهدا را مستقیماً از بانک تأیید کنید."
  },
  {
    "id": "milano-cord-blood-bank",
    "name": "Milano Cord Blood Bank",
    "nameFa": "بانک خون بندناف میلان",
    "country": "Italy",
    "countryFa": "ایتالیا",
    "city": "Milan",
    "cityFa": "میلان",
    "kind": "cord-blood-bank",
    "kindLabel": "Related and unrelated cord blood bank",
    "kindLabelFa": "بانک خون بندناف خویشاوندی و غیرخویشاوندی",
    "summary": "FACT lists Milano Cord Blood Bank under NetCord-FACT cord-blood banking standards.",
    "summaryFa": "FACT بانک خون بندناف میلان را ذیل استانداردهای بانکداری خون بندناف NetCord-FACT ثبت کرده است.",
    "materials": [
      "Related and unrelated cord blood"
    ],
    "materialsFa": [
      "خون بندناف خویشاوندی و غیرخویشاوندی"
    ],
    "services": [
      "Cord blood banking (current scope to confirm)"
    ],
    "servicesFa": [
      "بانکداری خون بندناف (دامنه جاری نیازمند تأیید)"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT — Italy listings",
        "url": "https://accredited.factglobal.org/country/italy/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "Confirm current operations and collection/donation eligibility with the bank.",
    "caveatFa": "فعالیت جاری و شرایط پذیرش اهدا را مستقیماً از بانک تأیید کنید."
  },
  {
    "id": "stemcyte-cord-blood-bank",
    "name": "StemCyte, Inc.",
    "nameFa": "بانک خون بندناف StemCyte",
    "country": "United States",
    "countryFa": "ایالات متحده",
    "city": "Baldwin Park, California",
    "cityFa": "بالدوین پارک، کالیفرنیا",
    "kind": "cord-blood-bank",
    "kindLabel": "Related and unrelated cord blood bank",
    "kindLabelFa": "بانک خون بندناف خویشاوندی و غیرخویشاوندی",
    "summary": "FACT lists StemCyte under NetCord-FACT cord-blood banking standards for related and unrelated cord blood.",
    "summaryFa": "FACT شرکت StemCyte را برای بانکداری خون بندناف خویشاوندی و غیرخویشاوندی ذیل استاندارد NetCord-FACT ثبت کرده است.",
    "materials": [
      "Related and unrelated cord blood"
    ],
    "materialsFa": [
      "خون بندناف خویشاوندی و غیرخویشاوندی"
    ],
    "services": [
      "Cord blood banking (current inventory and access to confirm)"
    ],
    "servicesFa": [
      "بانکداری خون بندناف (موجودی و شرایط دسترسی نیازمند تأیید)"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT — NetCord-FACT cord-blood listings",
        "url": "https://accredited.factglobal.org/standards/cord-blood-banking/page/3/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "Confirm current banking, collection and release scope directly with the organization.",
    "caveatFa": "دامنه جاری بانکداری، جمع‌آوری و عرضه را مستقیماً از سازمان تأیید کنید."
  },
  {
    "id": "public-cord-blood-bank-thessaloniki",
    "name": "Public Cord Blood Bank Thessaloniki",
    "nameFa": "بانک عمومی خون بندناف تسالونیکی",
    "country": "Greece",
    "countryFa": "یونان",
    "city": "Thessaloniki",
    "cityFa": "تسالونیکی",
    "kind": "cord-blood-bank",
    "kindLabel": "Related and unrelated cord blood bank",
    "kindLabelFa": "بانک خون بندناف خویشاوندی و غیرخویشاوندی",
    "summary": "FACT lists the public Thessaloniki bank for related and unrelated cord-blood banking under NetCord-FACT standards.",
    "summaryFa": "FACT بانک عمومی خون بندناف تسالونیکی را برای بانکداری خون بندناف خویشاوندی و غیرخویشاوندی با استاندارد NetCord-FACT فهرست کرده است.",
    "materials": [
      "Related and unrelated cord blood"
    ],
    "materialsFa": [
      "خون بندناف خویشاوندی و غیرخویشاوندی"
    ],
    "services": [
      "Public cord blood banking (current service details to confirm)"
    ],
    "servicesFa": [
      "بانکداری عمومی خون بندناف (جزئیات جاری خدمات نیازمند تأیید)"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "NetCord-FACT Cord Blood Banking",
    "accreditationFa": "استاندارد بانکداری خون بندناف NetCord-FACT",
    "sources": [
      {
        "label": "FACT — Greece listings",
        "url": "https://accredited.factglobal.org/country/greece/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "Confirm current operations, inventory and access rules with the provider.",
    "caveatFa": "فعالیت جاری، موجودی و شرایط دسترسی را از ارائه‌دهنده تأیید کنید."
  },
  {
    "id": "ottawa-biotherapeutics-manufacturing-center",
    "name": "Ottawa Hospital Research Institute — Biotherapeutics Manufacturing Center",
    "nameFa": "مرکز تولید زیست‌درمانی مؤسسه پژوهشی بیمارستان اتاوا",
    "country": "Canada",
    "countryFa": "کانادا",
    "city": "Ottawa, Ontario",
    "cityFa": "اتاوا، انتاریو",
    "kind": "cell-therapy-processing",
    "kindLabel": "Cellular therapy manufacturing and processing facility",
    "kindLabelFa": "مرکز تولید و پردازش درمان‌های سلولی",
    "summary": "FACT lists the facility for cellular-therapy processing, including minimal and more-than-minimal manipulation, under FACT Common Standards.",
    "summaryFa": "FACT این مرکز را برای پردازش درمان‌های سلولی، شامل دستکاری حداقلی و بیش از حداقل، ذیل استانداردهای عمومی FACT فهرست کرده است.",
    "materials": [
      "Cellular therapy starting materials and intermediates (specific scope to confirm)"
    ],
    "materialsFa": [
      "مواد اولیه و میانی درمان‌های سلولی (دامنه دقیق نیازمند تأیید)"
    ],
    "services": [
      "Cellular therapy processing",
      "Manufacturing facility"
    ],
    "servicesFa": [
      "پردازش درمان‌های سلولی",
      "امکانات تولید"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "FACT Common Standards",
    "accreditationFa": "استانداردهای عمومی FACT",
    "sources": [
      {
        "label": "FACT — Canada listings",
        "url": "https://accredited.factglobal.org/country/canada/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "This is a processing/manufacturing facility, not a public donor biobank; confirm service eligibility and contract access directly.",
    "caveatFa": "این مرکز تأسیسات پردازش و تولید است، نه زیست‌بانک عمومی اهداکنندگان؛ شرایط ارائه خدمت و دسترسی قراردادی را مستقیماً تأیید کنید."
  },
  {
    "id": "hong-kong-red-cross-cellular-therapy",
    "name": "Hong Kong Red Cross Blood Transfusion Service",
    "nameFa": "خدمات انتقال خون صلیب سرخ هنگ‌کنگ",
    "country": "Hong Kong",
    "countryFa": "هنگ‌کنگ",
    "city": "Yaumatei, Kowloon",
    "cityFa": "یوماتی، کولون",
    "kind": "cell-therapy-processing",
    "kindLabel": "Cellular therapy processing service",
    "kindLabelFa": "خدمت پردازش درمان‌های سلولی",
    "summary": "FACT lists the service for minimal-manipulation processing under FACT-JACIE Hematopoietic Cellular Therapy standards. This is separate from the cord-blood bank record.",
    "summaryFa": "FACT این خدمت را برای پردازش با دستکاری حداقلی ذیل استاندارد FACT-JACIE درمان سلولی خون‌ساز ثبت کرده است. این رکورد از بانک خون بندناف این مجموعه جداست.",
    "materials": [
      "Hematopoietic cellular therapy materials (specific scope to confirm)"
    ],
    "materialsFa": [
      "مواد مرتبط با درمان سلولی خون‌ساز (دامنه دقیق نیازمند تأیید)"
    ],
    "services": [
      "Minimal-manipulation processing"
    ],
    "servicesFa": [
      "پردازش با دستکاری حداقلی"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "FACT-JACIE Hematopoietic Cellular Therapy",
    "accreditationFa": "استاندارد FACT-JACIE درمان سلولی خون‌ساز",
    "sources": [
      {
        "label": "FACT — Hong Kong listings",
        "url": "https://accredited.factglobal.org/country/hong-kong/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "Do not infer that this processing service accepts public samples or operates a general-purpose biobank.",
    "caveatFa": "از این ثبت نمی‌توان نتیجه گرفت که این خدمت نمونه عمومی می‌پذیرد یا زیست‌بانک عمومی دارد."
  },
  {
    "id": "prince-of-wales-stem-cell-transplant-lab",
    "name": "Prince of Wales Hospital — Stem Cell Transplantation Laboratory",
    "nameFa": "آزمایشگاه پیوند سلول بنیادی بیمارستان پرنس آو ولز",
    "country": "Hong Kong",
    "countryFa": "هنگ‌کنگ",
    "city": "Sha Tin, New Territories",
    "cityFa": "شا تین، قلمروهای جدید",
    "kind": "cell-therapy-processing",
    "kindLabel": "Cellular therapy processing laboratory",
    "kindLabelFa": "آزمایشگاه پردازش درمان‌های سلولی",
    "summary": "FACT lists the laboratory as a cellular-therapy processing service with minimal-manipulation processing under FACT-JACIE standards.",
    "summaryFa": "FACT این آزمایشگاه را به‌عنوان ارائه‌دهنده پردازش درمان‌های سلولی با دستکاری حداقلی ذیل استاندارد FACT-JACIE فهرست کرده است.",
    "materials": [
      "Hematopoietic cellular therapy materials (specific scope to confirm)"
    ],
    "materialsFa": [
      "مواد مرتبط با درمان سلولی خون‌ساز (دامنه دقیق نیازمند تأیید)"
    ],
    "services": [
      "Cellular therapy processing",
      "Minimal-manipulation processing"
    ],
    "servicesFa": [
      "پردازش درمان‌های سلولی",
      "پردازش با دستکاری حداقلی"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "FACT-JACIE Hematopoietic Cellular Therapy",
    "accreditationFa": "استاندارد FACT-JACIE درمان سلولی خون‌ساز",
    "sources": [
      {
        "label": "FACT — Hong Kong listings",
        "url": "https://accredited.factglobal.org/country/hong-kong/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "This is a hospital laboratory/service listing, not evidence of an independently accessible biobank.",
    "caveatFa": "این رکورد مربوط به آزمایشگاه و خدمت بیمارستانی است و به معنی وجود زیست‌بانک مستقل و قابل دسترس نیست."
  },
  {
    "id": "minderoo-childrens-cell-therapy-program",
    "name": "Minderoo Children’s Comprehensive Cancer Centre — Cellular Therapy Program",
    "nameFa": "برنامه درمان سلولی مرکز جامع سرطان کودکان مایندرو",
    "country": "Australia",
    "countryFa": "استرالیا",
    "city": "Sydney, New South Wales",
    "cityFa": "سیدنی، نیو ساوت ولز",
    "kind": "cell-therapy-processing",
    "kindLabel": "Clinical cellular therapy and processing program",
    "kindLabelFa": "برنامه بالینی درمان و پردازش سلولی",
    "summary": "FACT lists the program for hematopoietic progenitor-cell transplantation and immune-effector cellular therapy, with collection and processing services.",
    "summaryFa": "FACT این برنامه را برای پیوند سلول‌های پیش‌ساز خون‌ساز و درمان سلولی با سلول‌های اثرگذار ایمنی، همراه با خدمات جمع‌آوری و پردازش ثبت کرده است.",
    "materials": [
      "Hematopoietic progenitor cells",
      "Immune-effector cellular therapy materials"
    ],
    "materialsFa": [
      "سلول‌های پیش‌ساز خون‌ساز",
      "مواد مرتبط با درمان سلولی اثرگذار ایمنی"
    ],
    "services": [
      "Clinical cellular therapy",
      "Collection for administration and further manufacturing",
      "Minimal-manipulation processing"
    ],
    "servicesFa": [
      "درمان سلولی بالینی",
      "جمع‌آوری برای تجویز و تولید بیشتر",
      "پردازش با دستکاری حداقلی"
    ],
    "verification": "accreditor-listed",
    "verificationLabel": "Listed in the official FACT directory",
    "verificationLabelFa": "در فهرست رسمی FACT ثبت شده",
    "accreditation": "FACT-JACIE Hematopoietic Cellular Therapy",
    "accreditationFa": "استاندارد FACT-JACIE درمان سلولی خون‌ساز",
    "sources": [
      {
        "label": "FACT — New South Wales listings",
        "url": "https://accredited.factglobal.org/state/new-south-wales/",
        "role": "accreditor"
      }
    ],
    "reviewedOn": "2026-12-26",
    "caveat": "This is a clinical programme, not a public biobank; confirm referral and processing access with the hospital.",
    "caveatFa": "این رکورد مربوط به برنامه بالینی است، نه زیست‌بانک عمومی؛ مسیر ارجاع و دسترسی به پردازش را از بیمارستان تأیید کنید."
  }
];

export const biobankKindLabels = {
  fa: {
    "cord-blood-bank": "بانک خون بندناف",
    "cell-therapy-processing": "مرکز پردازش سلولی",
    "research-biobank": "زیست‌بانک پژوهشی",
    "stem-cell-repository": "مخزن سلول بنیادی پژوهشی",
  },
  en: {
    "cord-blood-bank": "Cord blood bank",
    "cell-therapy-processing": "Cell therapy processing",
    "research-biobank": "Research biobank",
    "stem-cell-repository": "Stem-cell research repository",
  },
} as const;
