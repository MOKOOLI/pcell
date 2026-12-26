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
