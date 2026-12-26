import Link from "next/link";
import RegulatoryPathwayMatrix from "@/components/RegulatoryPathwayMatrix";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { localizedPageMetadata } from "@/lib/seo";

export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  return localizedPageMetadata({
    lang,
    path: "/regulatory",
    titleFa: "دانشنامه جهانی GMP و مقررات سلول‌درمانی و ژن‌درمانی | PCELL",
    titleEn: "Global GMP & Regulatory Intelligence for Cell and Gene Therapy | PCELL",
    descriptionFa: "راهنمای منبع‌محور GMP، مجوزها، کنترل کیفیت، CMC و مسیرهای نظارتی محصولات سلولی و ژنی با ارجاع به منابع رسمی.",
    descriptionEn: "A source-linked guide to GMP, authorisations, quality, CMC and regulatory pathways for cell and gene therapies, grounded in official sources.",
  });
}

const frameworks = [
  {
    id: "eu-atmp", regionFa: "اتحادیه اروپا", regionEn: "European Union", authority: "European Commission / EMA",
    titleFa: "چارچوب ATMP و GMP اختصاصی", titleEn: "ATMP framework & dedicated GMP",
    summaryFa: "محصولات درمان ژنی، درمان سلولی سوماتیک و مهندسی بافت در چارچوب ATMP ارزیابی می‌شوند. راهنمای اختصاصی GMP برای ATMP در EudraLex Volume 4, Part IV قرار دارد؛ Annex 2 جایگزین Part IV برای ATMP نیست.",
    summaryEn: "Gene therapy, somatic-cell therapy and tissue-engineered products are regulated within the ATMP framework. The dedicated ATMP GMP guideline is EudraLex Volume 4, Part IV; Annex 2 is not a substitute for Part IV for ATMPs.",
    refs: [
      ["EU ATMP overview", "https://health.ec.europa.eu/medicinal-products/product-types/advanced-therapies_en"],
      ["EudraLex Volume 4", "https://health.ec.europa.eu/medicinal-products/eudralex/eudralex-volume-4_en"],
      ["EMA support for ATMP developers", "https://www.ema.europa.eu/en/human-regulatory-overview/advanced-therapy-medicinal-products-overview/support-advanced-therapy-developers"]
    ],
    statusFa: "چارچوب رسمی اتحادیه اروپا", statusEn: "Official EU framework"
  },
  {
    id: "us-fda", regionFa: "ایالات متحده", regionEn: "United States", authority: "U.S. Food and Drug Administration (FDA)",
    titleFa: "HCT/P، IND، BLA و الزامات CGMP", titleEn: "HCT/P, IND, BLA & CGMP requirements",
    summaryFa: "طبقه‌بندی محصول تحت 21 CFR Part 1271 و تعیین مسیر نظارتی، از جمله تفاوت مسیرهای 361 و 351، باید بر اساس ویژگی محصول و معیارهای قانونی انجام شود. برای محصولات بیولوژیک، الزامات IND و BLA و مقررات CGMP مرتبط نیز اهمیت دارند.",
    summaryEn: "Product classification under 21 CFR Part 1271 and selection of the regulatory pathway—including the distinction between section 361 and 351 pathways—depend on product characteristics and legal criteria. IND/BLA requirements and applicable biologics CGMP rules also matter.",
    refs: [
      ["FDA: Cellular & Gene Therapy guidances", "https://www.fda.gov/vaccines-blood-biologics/cellular-gene-therapy-products/cellular-gene-therapy-guidances"],
      ["21 CFR Part 1271 — HCT/P", "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-L/part-1271"],
      ["FDA: Potency Assurance for CGT Products (Nov 2026)", "https://www.fda.gov/regulatory-information/search-fda-guidance-documents/potency-assurance-cellular-and-gene-therapy-products-guidance-industry"]
    ],
    statusFa: "راهنماها و مقررات رسمی آمریکا", statusEn: "Official U.S. regulations & guidance"
  },
  {
    id: "uk-mhra", regionFa: "بریتانیا", regionEn: "United Kingdom", authority: "Medicines and Healthcare products Regulatory Agency (MHRA)",
    titleFa: "مسیرهای مجوز و نظارت ATMP", titleEn: "ATMP authorisation & oversight",
    summaryFa: "مسیرهای بریتانیا باید مستقل از اتحادیه اروپا بررسی شوند؛ الزامات مجوز تولید، کارآزمایی، عرضه و استثناهای قانونی را نباید با یکدیگر یکی دانست.",
    summaryEn: "UK pathways should be assessed separately from the EU framework. Manufacturing authorisation, clinical-trial authorisation, marketing authorisation and statutory exemptions are distinct concepts.",
    refs: [
      ["MHRA — Advanced therapy medicinal products", "https://www.gov.uk/guidance/advanced-therapy-medicinal-products-regulation-and-licensing-in-uk"]
    ],
    statusFa: "نیازمند بررسی نسخه جاری راهنمای MHRA", statusEn: "Verify against current MHRA guidance"
  },
  {
    id: "ich-quality", regionFa: "راهنماهای هماهنگ بین‌المللی", regionEn: "International harmonised guidelines", authority: "International Council for Harmonisation (ICH)",
    titleFa: "کیفیت، ریسک و چرخه عمر محصول", titleEn: "Quality, risk & product lifecycle",
    summaryFa: "ICH Q5A(R2)، Q5D، Q5E و Q6B برای موضوعات زیستی و کیفیت؛ Q9(R1) برای مدیریت ریسک کیفیت؛ و Q10 برای سیستم کیفیت دارویی، منابع کلیدی‌اند. میزان و نحوه کاربرد هر سند باید با نوع محصول و مقررات منطقه‌ای تطبیق داده شود.",
    summaryEn: "ICH Q5A(R2), Q5D, Q5E and Q6B address biologics and quality topics; Q9(R1) covers quality risk management; Q10 addresses the pharmaceutical quality system. Applicability must be mapped to product type and regional law.",
    refs: [
      ["ICH Q9(R1) — Quality Risk Management", "https://ich.org/guidelines/q9/"],
      ["ICH Q10 — Pharmaceutical Quality System", "https://ich.org/guidelines/q10/"],
      ["FDA pharmaceutical quality documents", "https://www.fda.gov/drugs/pharmaceutical-quality-resources/search-pharmaceutical-quality-documents"]
    ],
    statusFa: "راهنماهای هماهنگ‌سازی؛ نه جایگزین قانون محلی", statusEn: "Harmonised guidance; not a replacement for local law"
  }
];

// Country-level pathways are deliberately summarized, not treated as legal advice.
// Sources were checked against regulator publications on 26 December 2026.
frameworks.push(
  {
    id: "japan",
    regionFa: "ژاپن", regionEn: "Japan", authority: "MHLW / Pharmaceuticals and Medical Devices Agency (PMDA)",
    titleFa: "دو مسیر متمایز: Safety Act و PMD Act", titleEn: "Two distinct routes: Safety Act & PMD Act",
    summaryFa: "ژاپن میان ارائه درمان‌های بازساختی در مراکز پزشکی تحت قانون ایمنی پزشکی بازساختی (ASRM) و عرضه محصولات تجاری بازساختی تحت قانون PMD تفکیک می‌کند. اصلاح مهم ASRM از ۳۱ مهٔ ۲۰۲۵ اجرا شد و ژن‌درمانی in vivo که از فرآورده سلولیِ پردازش‌شده استفاده نمی‌کند را نیز وارد دامنه این قانون کرد؛ مداخلات مبتنی بر اسید نوکلئیک ممکن است علاوه بر آن مشمول تشریفات قانون کارتاهنا باشند. مسیر مجوز عرضه محصول و مسیر ارائه درمان در مراکز پزشکی جدا هستند و نباید با هم خلط شوند. PMDA همچنین اصلاح اسناد درخواست مجوز در ۳۱ مارس ۲۰۲۶ را فهرست کرده است.",
    summaryEn: "Japan distinguishes medical technologies provided by medical institutions under the Act on the Safety of Regenerative Medicine (ASRM) from commercial regenerative medical products under the PMD Act. An important amendment to ASRM took effect on 31 May 2025 and brought in-vivo gene therapy that does not use cell-processed products into the ASRM framework; nucleic-acid-based interventions may also trigger Cartagena Act procedures. Product marketing authorization and institution-led provision are separate routes and must not be conflated. PMDA also lists revisions to marketing-application notices dated 31 March 2026.",
    refs: [
      ["PMDA — Regenerative Medical Products & regulatory framework", "https://www.pmda.go.jp/english/review-services/reviews/0003.html"],
      ["PMDA — Two Acts regulating regenerative medicine (overview)", "https://www.pmda.go.jp/files/000280868.pdf"],
      ["PMDA — Marketing approval notices (2026 revisions)", "https://www.pmda.go.jp/review-services/drug-reviews/about-reviews/ctp/0007.html"],
      ["MHLW — Regenerative medicine, cell therapy and gene therapy (2025 ASRM amendment)", "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iryou/saisei_iryou/index.html"]
    ],
    statusFa: "چارچوب رسمی؛ طبقه‌بندی محصول و مسیر باید موردی تعیین شود", statusEn: "Official framework; classify the product and pathway case by case"
  },
  {
    id: "canada",
    regionFa: "کانادا", regionEn: "Canada", authority: "Health Canada — Biologics and Genetic Therapies Directorate",
    titleFa: "قانون غذا و دارو، CTA و مجوز عرضه", titleEn: "Food and Drugs Act, CTA & market authorization",
    summaryFa: "Health Canada محصولات سلول‌درمانی را در چارچوب داروها و مقررات مربوط به کارآزمایی و داروهای جدید بررسی می‌کند؛ برای محصولات تحقیقاتی، درخواست CTA و برای عرضه تجاری، مسیر مجوز داروی جدید و الزامات کیفیت/GMP مطرح است. سیاست محصولات اتولوگ استثناها و مرزهای مهمی دارد؛ نباید همه فرآورده‌های اتولوگ را یکسان فرض کرد.",
    summaryEn: "Health Canada regulates cell therapy products within the drug framework, including clinical-trial and new-drug requirements. Investigational products generally follow the CTA route; commercial supply requires the applicable market-authorization and quality/GMP pathway. The autologous-cell policy contains important qualifications, so not all autologous products should be treated identically.",
    refs: [
      ["Health Canada — Cell therapy CTA guidance", "https://www.canada.ca/en/health-canada/services/drugs-health-products/drug-products/applications-submissions/guidance-documents/clinical-trials/guidance-document-preparation-clinical-trial-applications-use-cell-therapy-products-humans.html"],
      ["Health Canada — Policy position on autologous cell therapy", "https://www.canada.ca/en/health-canada/services/drugs-health-products/biologics-radiopharmaceuticals-genetic-therapies/applications-submissions/guidance-documents/cell-therapy-policy.html"],
      ["Health Canada — Biologics, radiopharmaceuticals & genetic therapies", "https://www.canada.ca/en/health-canada/services/drugs-health-products/biologics-radiopharmaceuticals-genetic-therapies.html"]
    ],
    statusFa: "راهنماها و سیاست‌های رسمی؛ دامنه کاربرد هر سند باید بررسی شود", statusEn: "Official guidance and policy; check each document's scope"
  },
  {
    id: "australia",
    regionFa: "استرالیا", regionEn: "Australia", authority: "Therapeutic Goods Administration (TGA) / Office of the Gene Technology Regulator (OGTR)",
    titleFa: "چارچوب Biologicals و داروهای نسخه‌ای", titleEn: "Biologicals and prescription-medicine frameworks",
    summaryFa: "استرالیا یک چارچوب واحد و مستقل ATMP مشابه اتحادیه اروپا ندارد. برخی درمان‌های سلولیِ برون‌تنی در چارچوب Biologicals و برخی ژن‌درمانی‌ها در چارچوب داروهای نسخه‌ای تنظیم می‌شوند؛ محصولات دستکاری‌شده ژنتیکی ممکن است علاوه بر TGA مشمول الزامات OGTR نیز باشند. بیشتر Biologicals برای عرضه باید در ARTG ثبت شوند، مگر آنکه استثنا یا مسیر قانونی دیگری اعمال شود.",
    summaryEn: "Australia does not use one standalone ATMP framework equivalent to the EU model. Some ex-vivo cell therapies are regulated as biologicals, while gene therapies may fall under prescription-medicine rules; genetically modified products may also engage OGTR requirements. Most biologicals require inclusion in the ARTG before supply, subject to applicable exemptions or alternative pathways.",
    refs: [
      ["TGA — Biologicals", "https://www.tga.gov.au/products/biologicals"],
      ["TGA — Human cell and tissue products", "https://www.tga.gov.au/products/biologicals/human-cell-and-tissue-products"],
      ["TGA — Pathways for supply of biological CGT products (2026 presentation)", "https://www.tga.gov.au/sites/default/files/2026-09/presentation-pathways-supply-biological-cgt-products.pdf"],
      ["Office of the Gene Technology Regulator", "https://www.ogtr.gov.au/"]
    ],
    statusFa: "چارچوب رسمی؛ مسیر دقیق تابع ماهیت محصول و طبقه‌بندی TGA است", statusEn: "Official framework; exact pathway depends on product classification"
  },
  {
    id: "singapore",
    regionFa: "سنگاپور", regionEn: "Singapore", authority: "Health Sciences Authority (HSA)",
    titleFa: "مقررات اختصاصی CTGTP و طبقه‌بندی کلاس ۱ و ۲", titleEn: "Dedicated CTGTP rules with Class 1 and Class 2",
    summaryFa: "سنگاپور مقررات اختصاصی Cell, Tissue and Gene Therapy Products دارد. الزامات بر اساس طبقه‌بندی محصول متفاوت است: برای Class 1 اعلان محصول و برای Class 2 ثبت محصول مطرح می‌شود؛ مجوز یا اعلان فعالیت‌های تولید، واردات و عمده‌فروشی و نیز الزامات کارآزمایی و پایش پس از عرضه باید جداگانه بررسی شوند. برخی فرآورده‌ها مانند سلول‌های حداقل‌دستکاری‌شده برای کاربرد همولوگ از دامنه CTGTP خارج و ممکن است تحت قانون دیگری قرار گیرند.",
    summaryEn: "Singapore has dedicated Cell, Tissue and Gene Therapy Products (CTGTP) regulations. Requirements differ by classification: Class 1 generally follows product notification, while Class 2 requires registration. Dealer licensing or notification, clinical-trial requirements and post-market obligations must be assessed separately. Certain minimally manipulated products for homologous use are excluded from the CTGTP definition and may fall under another regime.",
    refs: [
      ["HSA — Regulatory overview of CTGTP", "https://www.hsa.gov.sg/ctgtp/overview/regulatory-overview/"],
      ["HSA — CTGTP guidance documents (updated Dec 2026)", "https://www.hsa.gov.sg/ctgtp/guidance-documents/"],
      ["HSA — CTGTP regulatory hub", "https://www.hsa.gov.sg/ctgtp/"]
    ],
    statusFa: "مقررات و راهنماهای اختصاصی HSA؛ تاریخ به‌روزرسانی اسناد را کنترل کنید", statusEn: "HSA-specific regulations and guidance; verify each document's update date"
  },
  {
    id: "china",
    regionFa: "چین", regionEn: "China", authority: "National Medical Products Administration (NMPA) / Center for Drug Evaluation (CDE)",
    titleFa: "مسیر دارویی NMPA و راهنماهای فنی CDE", titleEn: "NMPA drug pathway and CDE technical guidance",
    summaryFa: "برای محصولات سلولی و ژن‌درمانی توسعه‌یافته به‌عنوان دارو، چارچوب ثبت دارو و ارزیابی NMPA/CDE اهمیت دارد. راهنمای CDE درباره CMC محصولات سلول بنیادی (نسخه آزمایشی، آوریل ۲۰۲۳) و پذیرش ICH S12 برای مطالعات توزیع زیستی غیر‌بالینی ژن‌درمانی از منابع رسمی‌اند. مسیرهای پژوهش پزشکی یا کاربردهای بالینی غیرمحصولی را نباید خودکار با مسیر ثبت دارو یکی دانست.",
    summaryEn: "For cell and gene therapy products developed as drugs, the NMPA/CDE drug-registration and review framework is central. Official technical sources include the CDE trial guidance on CMC for human stem-cell products (April 2023) and NMPA adoption of ICH S12 for nonclinical gene-therapy biodistribution studies. Medical-research or non-product clinical-practice routes should not automatically be conflated with drug registration.",
    refs: [
      ["CDE/NMPA — CMC guidance for human stem-cell products (Trial)", "https://www.ccfdie.org/en/fgflf/webinfo/2024/12/1732613145388570.htm"],
      ["NMPA — Adoption of ICH S12 for gene therapy products", "https://english.nmpa.gov.cn/2023-09/05/c_964027.htm"],
      ["NMPA — Provisions for Drug Registration", "https://english.nmpa.gov.cn/2022-06/30/c_785628_5.htm"]
    ],
    statusFa: "منابع رسمی فنی؛ متن چینی و نسخه جاری مقررات بر ترجمه مقدم است", statusEn: "Official technical sources; current Chinese texts prevail over translations"
  },
  {
    id: "iran",
    regionFa: "ایران", regionEn: "Iran", authority: "سازمان غذا و دارو (IFDA) — وزارت بهداشت",
    titleFa: "ضابطه ثبت فرآورده‌های بافت، سلول و ژن‌درمانی", titleEn: "Registration rules for tissue, cell and gene therapy products",
    summaryFa: "رسانه رسمی سازمان غذا و دارو در آوریل ۲۰۲۴ از ابلاغ ضابطه ثبت فرآورده‌های بافت، سلول و ژن‌درمانی با استناد به آیین‌نامه ثبت مصوب مرداد ۱۳۹۳ خبر داده است. چون متن کامل و نسخه جاری ضابطه در منبع عمومیِ قابل راستی‌آزمایی این مدخل در دسترس نبود، جزئیات مسیر مجوز، طبقه‌بندی و وضعیت اجرایی در این نسخه «نیازمند تأیید مستقیم از IFDA» علامت‌گذاری می‌شود؛ این خبر به‌تنهایی جایگزین متن ابلاغیه نیست.",
    summaryEn: "The Iranian Food and Drug Administration's official media reported in April 2024 that registration rules for tissue, cell and gene therapy products had been issued, citing the registration bylaw adopted in August 2014. Because the full circular and its current consolidated version were not available in a verifiable public source for this entry, detailed pathway, classification and implementation status are marked for direct confirmation with IFDA. The announcement is not a substitute for the underlying circular.",
    refs: [
      ["IFDA official media — announcement on tissue, cell and gene therapy registration rules (Apr 2024)", "https://t.me/IFDAnews/9068"],
      ["IFDA — official portal", "https://www.fda.gov.ir/"]
    ],
    statusFa: "نیازمند دریافت و راستی‌آزمایی متن ابلاغیه و آخرین اصلاحات از IFDA", statusEn: "Underlying circular and latest amendments require verification with IFDA"
  }
);

const domains = [
  { fa: "طبقه‌بندی محصول و مسیر قانونی", en: "Product classification & legal pathway", detailFa: "نوع محصول، منشأ سلول یا ماده ژنتیکی، میزان دستکاری، کاربرد موردنظر و نحوه مصرف می‌توانند مسیر نظارتی را تغییر دهند.", detailEn: "Product type, cell or genetic-material origin, degree of manipulation, intended use and administration can change the regulatory pathway." },
  { fa: "مجوزها و مسئولیت‌ها", en: "Authorisations & responsibilities", detailFa: "مجوز مرکز یا تولیدکننده، مجوز ساخت، مجوز واردات، اجازه کارآزمایی و مجوز عرضه محصول مفاهیم جداگانه‌اند.", detailEn: "Facility or manufacturer licensing, manufacturing authorisation, import authorisation, clinical-trial authorisation and marketing authorisation are separate concepts." },
  { fa: "سیستم کیفیت و مستندسازی", en: "Quality system & documentation", detailFa: "SOP، آموزش، کنترل تغییر، انحراف، CAPA، مدیریت تأمین‌کننده، یکپارچگی داده و بازبینی مدیریت باید در چارچوب کیفیت دیده شوند.", detailEn: "SOPs, training, change control, deviations, CAPA, supplier oversight, data integrity and management review belong within the quality system." },
  { fa: "مواد اولیه و زنجیره هویت", en: "Starting materials & chain of identity", detailFa: "صلاحیت مواد اولیه، ردیابی اهداکننده/بیمار، زنجیره نگهداری و حمل، کنترل دما و جلوگیری از جابه‌جایی نمونه از موضوعات حیاتی‌اند.", detailEn: "Starting-material qualification, donor/patient traceability, chain of custody and identity, shipping, temperature control and mix-up prevention are critical." },
  { fa: "تولید آسپتیک و کنترل آلودگی", en: "Aseptic processing & contamination control", detailFa: "طراحی محیط، پایش محیطی، صلاحیت تجهیزات، کنترل آلودگی و راهبرد آسپتیک باید با ریسک فرایند و نوع محصول تناسب داشته باشند.", detailEn: "Facility design, environmental monitoring, equipment qualification, contamination control and aseptic strategy must be proportionate to process and product risks." },
  { fa: "آزمون‌ها و رهایش محصول", en: "Testing & product release", detailFa: "هویت، خلوص، قدرت زیستی، ایمنی، استریلیتی، اندوتوکسین، پایداری و معیارهای پذیرش باید برای هر محصول توجیه علمی داشته باشند.", detailEn: "Identity, purity, potency, safety, sterility, endotoxin, stability and acceptance criteria require product-specific scientific justification." },
  { fa: "اعتبارسنجی و مقایسه‌پذیری", en: "Validation & comparability", detailFa: "اعتبارسنجی فرایند، روش تحلیلی، حمل و انجماد و ارزیابی تغییرات تولید باید در طول چرخه عمر محصول برنامه‌ریزی شوند.", detailEn: "Process, analytical-method, shipping and cryopreservation validation, as well as manufacturing-change comparability, should be planned across the product lifecycle." },
  { fa: "ایمنی و پیگیری بلندمدت", en: "Safety & long-term follow-up", detailFa: "پایش عوارض، فارماکوویژیلانس، ردیابی محصول و در برخی درمان‌های ژنی پیگیری بلندمدت بر اساس ریسک و الزامات مرجع نظارتی ضروری است.", detailEn: "Adverse-event monitoring, pharmacovigilance, product traceability and, for some gene therapies, long-term follow-up are determined by risk and regulatory requirements." }
];

export default async function RegulatoryIntelligence({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / REGULATORY & GMP INTELLIGENCE</p>
        <h1>{fa ? "دانشنامه جهانی GMP و مقررات" : "Global GMP & Regulatory Intelligence"}</h1>
        <p className="intel-sub">{fa ? "راهنمای منبع‌محور الزامات کیفیت، تولید، مجوزها و مسیرهای نظارتی برای درمان‌های سلولی و ژنی؛ با تفکیک قانون، راهنما و استاندارد." : "A source-linked guide to quality, manufacturing, authorisations and regulatory pathways for cell and gene therapies—distinguishing law, guidance and standards."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/regulatory`}>{fa ? "English" : "فارسی"}</Link>
    </header>
    <section className="intel-record" style={{ marginBottom: 22 }}>
      <p className="eyebrow">{fa ? "EDITORIAL STANDARD" : "EDITORIAL STANDARD"}</p>
      <h2>{fa ? "چطور مقررات را تفسیر می‌کنیم؟" : "How to interpret regulatory information"}</h2>
      <p>{fa ? "هر مدخل باید مرجع صادرکننده، حوزه قضایی، نوع سند، تاریخ انتشار و اجرا، وضعیت جاری و تاریخ آخرین راستی‌آزمایی را داشته باشد. متن قانون، راهنمای رسمی و استاندارد اجماعی هم‌ارز نیستند." : "Each entry should identify the issuing authority, jurisdiction, document type, publication and effective dates, current status and last verification date. Legislation, official guidance and consensus standards are not interchangeable."}</p>
      <div className="pipeline-meta">
        <span>{fa ? "قانون / Regulation" : "Legislation"}</span>
        <span>{fa ? "راهنمای رسمی / Guidance" : "Official guidance"}</span>
        <span>{fa ? "استاندارد / Standard" : "Standard"}</span>
        <span>{fa ? "تفسیر تحریریه / Editorial interpretation" : "Editorial interpretation"}</span>
      </div>
    </section>
    <section className="intel-record" style={{ marginBottom: 22 }}>
      <p className="eyebrow">REGULATORY GATES · DO NOT CONFLATE</p>
      <h2>{fa ? "چهار وضعیت متفاوت؛ چهار نوع مدرک متفاوت" : "Four distinct regulatory states — four different kinds of evidence"}</h2>
      <p>{fa ? "یکی از خطاهای رایج در ارزیابی درمان‌های پیشرفته، یکی دانستن ثبت کارآزمایی، اجازه اجرای مطالعه، صلاحیت محل تولید و مجوز عرضه محصول است. این وضعیت‌ها مستقل‌اند و هیچ‌کدام را نباید از روی دیگری نتیجه گرفت." : "A common error in advanced-therapy assessment is to treat trial registration, permission to conduct a study, manufacturing-site compliance and product marketing authorisation as interchangeable. They are separate states; none should be inferred from another."}</p>
      <div className="trial-intel-grid" style={{ marginTop: 16 }}>
        <article className="intel-record">
          <div className="intel-record-meta"><span>01</span><span>TRIAL REGISTRATION</span></div>
          <h3>{fa ? "ثبت در پایگاه کارآزمایی" : "Clinical-trial registry entry"}</h3>
          <p>{fa ? "ثبت یک مطالعه در ClinicalTrials.gov یا CTIS به‌خودی‌خود مجوز اخلاقی یا رگولاتوری اجرای مطالعه، تأیید محصول یا اثبات اثربخشی نیست. وضعیت ثبت، تأییدها و تاریخچه مطالعه باید جداگانه بررسی شوند." : "A listing in ClinicalTrials.gov or CTIS is not, by itself, regulatory or ethics permission to conduct a study, product approval, or proof of efficacy. Registry status, authorisations and study history must be checked separately."}</p>
        </article>
        <article className="intel-record">
          <div className="intel-record-meta"><span>02</span><span>CTA / IND</span></div>
          <h3>{fa ? "اجازه کارآزمایی بالینی" : "Clinical-trial authorisation"}</h3>
          <p>{fa ? "IND در آمریکا یا CTA در کانادا و مسیرهای متناظر در سایر کشورها، ناظر به انجام مطالعه تحقیقاتی تحت شرایط و پروتکل مشخص‌اند؛ این مجوز به معنی اجازه عرضه تجاری یا اثبات اثربخشی نهایی نیست." : "An IND in the United States, a CTA in Canada and corresponding national routes authorise an investigational study under specified conditions and protocol; they do not authorise commercial marketing or establish definitive efficacy."}</p>
        </article>
        <article className="intel-record">
          <div className="intel-record-meta"><span>03</span><span>GMP / SITE</span></div>
          <h3>{fa ? "مجوز محل تولید و وضعیت GMP" : "Manufacturing-site authorisation & GMP status"}</h3>
          <p>{fa ? "مجوز تأسیسات، دامنه فعالیت مجاز و گواهی GMP به محل، فعالیت، محصول یا دامنه بازرسی مربوط‌اند. گواهی GMP به‌تنهایی مجوز عرضه یک محصول مشخص نیست و باید دامنه و اعتبار آن کنترل شود." : "A facility licence, authorised activities and a GMP certificate relate to a site, activity, product scope or inspection scope. A GMP certificate alone is not marketing authorisation for a specific product; its scope and validity must be checked."}</p>
        </article>
        <article className="intel-record">
          <div className="intel-record-meta"><span>04</span><span>MARKETING AUTHORISATION</span></div>
          <h3>{fa ? "مجوز عرضه یا بازاریابی محصول" : "Product marketing authorisation"}</h3>
          <p>{fa ? "مجوز عرضه، تصمیمی محصول‌محور و وابسته به حوزه قضایی است و معمولاً به مشخصات محصول، اندیکاسیون، جمعیت هدف، روش مصرف، شرایط تولید و تعهدات پس از عرضه محدود می‌شود. مجوز یک کشور را نباید خودکار به کشور دیگر تعمیم داد." : "Marketing authorisation is a product-specific, jurisdiction-dependent decision, typically tied to product specifications, indication, target population, administration, manufacturing conditions and post-market obligations. Authorisation in one country must not be assumed to apply in another."}</p>
        </article>
      </div>
      <p className="intel-disclaimer" style={{ marginTop: 14 }}>{fa ? "قاعده تحریریه PCELL: برای هر ادعا، نوع مجوز، مرجع صادرکننده، شماره/شناسه سند، محصول یا محل مشمول، دامنه، تاریخ اعتبار و وضعیت جاری را جداگانه ثبت می‌کنیم." : "PCELL editorial rule: record the authorisation type, issuing authority, document identifier, covered product or site, scope, validity dates and current status separately for every claim."}</p>
      <ul>
        <li><a href="https://www.fda.gov/vaccines-blood-biologics/development-approval-process-cber/investigational-new-drug-applications-inds-cber-regulated-products" target="_blank" rel="noopener noreferrer">FDA — IND applications for CBER-regulated products ↗</a></li>
        <li><a href="https://www.fda.gov/vaccines-blood-biologics/biologics-establishment-registration/tissue-establishment-registration" target="_blank" rel="noopener noreferrer">FDA — Tissue establishment registration and scope ↗</a></li>
        <li><a href="https://www.ema.europa.eu/en/human-regulatory-overview/advanced-therapy-medicinal-products-overview" target="_blank" rel="noopener noreferrer">EMA — ATMP marketing authorisation framework ↗</a></li>
        <li><a href="https://www.ema.europa.eu/en/human-regulatory-overview/research-development/compliance-research-development/good-manufacturing-practice/guidance-good-manufacturing-practice-good-distribution-practice-questions-answers" target="_blank" rel="noopener noreferrer">EMA — What a GMP certificate confirms ↗</a></li>
      </ul>
    </section>
    <RegulatoryPathwayMatrix lang={lang} />
    <div className="intel-section-head"><div><p className="eyebrow">JURISDICTION MAP</p><h2>{fa ? "نقشه مراجع و چارچوب‌های اصلی" : "Key authorities & frameworks"}</h2></div><span>10</span></div>
    <div className="trial-intel-grid">
      {frameworks.map((item) => <article className="intel-record" key={item.id}>
        <div className="intel-record-meta"><span>{fa ? item.regionFa : item.regionEn}</span><span>{fa ? item.statusFa : item.statusEn}</span>{["japan", "canada", "australia", "singapore", "china", "iran"].includes(item.id) ? <span>{fa ? "بررسی منابع: ۲۶ دسامبر ۲۰۲۶" : "Sources checked: 26 Dec 2026"}</span> : null}</div>
        <h3>{fa ? item.titleFa : item.titleEn}</h3>
        <p className="feed-source">{item.authority}</p>
        <p>{fa ? item.summaryFa : item.summaryEn}</p>
        <div className="pipeline-meta">{item.refs.map(([label]) => <span key={label}>{label}</span>)}</div>
        <ul>{item.refs.map(([label, url]) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a></li>)}</ul>
      </article>)}
    </div>
    <div className="intel-section-head" style={{ marginTop: 32 }}><div><p className="eyebrow">GMP & CMC KNOWLEDGE MAP</p><h2>{fa ? "محورهای کلیدی کیفیت و تولید" : "Core quality & manufacturing domains"}</h2></div><span>{domains.length}</span></div>
    <div className="trial-intel-grid">
      {domains.map((item, index) => <article className="intel-record" key={item.en}>
        <div className="intel-record-meta"><span>0{index + 1}</span><span>GMP / CMC</span></div>
        <h3>{fa ? item.fa : item.en}</h3>
        <p>{fa ? item.detailFa : item.detailEn}</p>
      </article>)}
    </div>
    <section className="intel-record" style={{ marginTop: 28 }}>
      <p className="eyebrow">FDA FINAL GUIDANCE · NOVEMBER 2026</p>
      <h2>{fa ? "راهنمای نهایی FDA: تضمین قدرت زیستی در چرخه عمر محصولات سلولی و ژنی" : "FDA final guidance: potency assurance across the CGT product lifecycle"}</h2>
      <p>{fa ? "FDA در ۲ نوامبر ۲۰۲۶ راهنمای نهایی Potency Assurance for Cellular and Gene Therapy Products را منتشر کرد. سند، توصیه‌های غیرالزام‌آور FDA را برای طراحی یک راهبرد یکپارچه و مبتنی بر علم و ریسک توضیح می‌دهد؛ این توصیه‌ها جایگزین الزامات قانونی قابل اعمال نیستند و میزان انعطاف باید با مرحله توسعه و ویژگی محصول تناسب داشته باشد." : "On 2 November 2026, FDA issued its final Potency Assurance for Cellular and Gene Therapy Products guidance. It describes FDA's nonbinding recommendations for an integrated, science- and risk-based strategy. The recommendations do not replace applicable statutory requirements, and the level of control should be appropriate to product characteristics and development stage."}</p>
      <p>{fa ? "پیام محوری: قدرت زیستی را نباید فقط یک آزمون انتهایی در زمان رهایش بچ دانست. اطمینان از potency از طراحی محصول و فرایند آغاز می‌شود و با کنترل مواد، پایش حین تولید، آزمون‌های مناسب و داده‌های چرخه عمر پشتیبانی می‌شود." : "Core message: potency should not be treated as a single end-point release test. Assurance begins with product and process design and is supported by material controls, in-process monitoring, suitable assays and lifecycle data."}</p>
      <div className="trial-intel-grid" style={{ marginTop: 18 }}>
        <article className="intel-record">
          <div className="intel-record-meta"><span>01</span><span>PROCESS DESIGN</span></div>
          <h3>{fa ? "طراحی محصول و فرایند" : "Product and process design"}</h3>
          <p>{fa ? "مکانیسم اثر، ویژگی‌های کیفی مرتبط با عملکرد، مواد و پارامترهای فرایند را به هم پیوند دهید. از ابتدا مشخص کنید چه ویژگی‌هایی می‌توانند بر فعالیت زیستی اثر بگذارند و چگونه در توسعه کنترل خواهند شد." : "Connect mechanism of action, functionally relevant quality attributes, materials and process parameters. Identify early which attributes may affect biological activity and how they will be controlled during development."}</p>
        </article>
        <article className="intel-record">
          <div className="intel-record-meta"><span>02</span><span>PROCESS CONTROLS</span></div>
          <h3>{fa ? "کنترل‌های فرایندی" : "Process controls"}</h3>
          <p>{fa ? "پارامترهای بحرانی و نقاط کنترل را بر اساس دانش فرایند و ریسک محصول تعریف کنید؛ تغییرپذیری فرایند را پایش کنید و ارتباط آن را با خروجی‌های مرتبط با potency مستند سازید." : "Define critical parameters and control points from process knowledge and product risk; monitor process variability and document its relationship to potency-related outputs."}</p>
        </article>
        <article className="intel-record">
          <div className="intel-record-meta"><span>03</span><span>MATERIAL CONTROLS</span></div>
          <h3>{fa ? "کنترل مواد و مواد اولیه" : "Material controls"}</h3>
          <p>{fa ? "صلاحیت مواد اولیه، مواد کمکی، مواد زیستی و تغییرات تأمین‌کننده را متناسب با اثر احتمالی بر فعالیت محصول بررسی کنید. ردیابی و معیارهای پذیرش باید قابل توجیه و مستند باشند." : "Assess starting and ancillary materials, biological materials and supplier changes in proportion to their potential impact on product activity. Traceability and acceptance criteria should be justified and documented."}</p>
        </article>
        <article className="intel-record">
          <div className="intel-record-meta"><span>04</span><span>IN-PROCESS TESTING</span></div>
          <h3>{fa ? "آزمون‌های حین فرایند" : "In-process testing"}</h3>
          <p>{fa ? "در نقاط مناسب، آزمون‌هایی انتخاب کنید که اطلاعات به‌موقع درباره روند ساخت و خطر افت فعالیت فراهم کنند. ضرورت و فراوانی آزمون باید بر اساس ریسک، قابلیت نمونه‌برداری و دانش فرایند توجیه شود." : "Select tests at suitable stages to provide timely information on manufacturing performance and the risk of loss of activity. The need and frequency of testing should be justified by risk, sampling feasibility and process knowledge."}</p>
        </article>
        <article className="intel-record">
          <div className="intel-record-meta"><span>05</span><span>POTENCY LOT RELEASE</span></div>
          <h3>{fa ? "آزمون‌های قدرت زیستی برای رهایش بچ" : "Potency assays for lot release"}</h3>
          <p>{fa ? "روش‌های potency باید با ویژگی محصول و مکانیسم اثر ارتباط علمی داشته باشند. FDA برای بیشتر محصولات CGT استفاده از دست‌کم یک آزمون زیستی (bioassay) را توصیه می‌کند؛ انتخاب روش، کنترل‌ها، معیار پذیرش و محدودیت‌های آزمون باید محصول‌محور توجیه شوند." : "Potency methods should be scientifically relevant to product attributes and mechanism of action. FDA recommends at least one bioassay for most CGT products; method selection, controls, acceptance criteria and assay limitations should be justified for the product."}</p>
        </article>
      </div>
      <div className="intel-record" style={{ marginTop: 18 }}>
        <h3>{fa ? "چگونه این راهنما را در برنامه توسعه پیاده کنیم؟" : "Translating the guidance into a development plan"}</h3>
        <ol>
          <li>{fa ? "مکانیسم اثر و ویژگی‌های کیفی مرتبط با potency را تعریف کنید؛ ارتباط هر سنجه با فعالیت زیستی مورد انتظار را ثبت کنید." : "Define the mechanism of action and potency-relevant quality attributes; document how each measure relates to expected biological activity."}</li>
          <li>{fa ? "یک ماتریس ریسک بسازید که مواد اولیه، پارامترهای فرایند، آزمون‌های حین تولید و آزمون رهایش را به خطرهای potency متصل کند." : "Build a risk matrix linking starting materials, process parameters, in-process tests and release assays to potency risks."}</li>
          <li>{fa ? "آزمون زیستی و آزمون‌های مکمل را متناسب با محصول انتخاب و از نظر ویژگی عملکردی، دقت، صحت، دامنه و تغییرپذیری ارزیابی کنید." : "Select a product-appropriate bioassay and complementary methods; evaluate relevant performance characteristics, accuracy, precision, range and variability."}</li>
          <li>{fa ? "معیارهای پذیرش را با داده‌های توسعه و مرحله بالینی توجیه کنید؛ در صورت وجود ریسک ایمنی ناشی از potency بیش از حد، ضرورت حد بالای پذیرش را نیز ارزیابی کنید." : "Justify acceptance criteria with development and clinical-stage data; assess whether an upper acceptance limit is warranted when excessive potency could create a safety risk."}</li>
          <li>{fa ? "پس از تغییر مواد، مقیاس، محل تولید یا روش آزمون، اثر تغییر بر potency و نیاز به مقایسه‌پذیری را ارزیابی کنید." : "After changes to materials, scale, manufacturing site or assay method, assess the impact on potency and the need for comparability work."}</li>
        </ol>
      </div>
      <p className="intel-disclaimer" style={{ marginTop: 14 }}>{fa ? "نکته تفسیری: این سند راهنمای نهایی FDA است، نه قانون مستقل یا تضمین پذیرش یک آزمون خاص. راهبرد potency باید متناسب با محصول، مرحله توسعه، ریسک و مسیر نظارتی طراحی شود؛ معیارهای پذیرش را نمی‌توان بدون داده و توجیه علمی از محصولی به محصول دیگر منتقل کرد." : "Interpretation: this is final FDA guidance, not a standalone regulation or a guarantee that a particular assay will be accepted. Potency strategy should be tailored to the product, development stage, risk and regulatory pathway; acceptance criteria should not be transferred between products without supporting data and scientific justification."}</p>
      <ul>
        <li><a href="https://www.fda.gov/regulatory-information/search-fda-guidance-documents/potency-assurance-cellular-and-gene-therapy-products-guidance-industry" target="_blank" rel="noopener noreferrer">{fa ? "سند نهایی FDA: Potency Assurance for Cellular and Gene Therapy Products" : "FDA final guidance: Potency Assurance for Cellular and Gene Therapy Products"} ↗</a></li>
        <li><a href="https://www.fda.gov/vaccines-blood-biologics/cellular-gene-therapy-products/cellular-gene-therapy-guidances" target="_blank" rel="noopener noreferrer">{fa ? "فهرست راهنماهای رسمی FDA برای CGT" : "FDA cellular and gene therapy guidance index"} ↗</a></li>
        <li><a href="https://www.fda.gov/vaccines-blood-biologics/cellular-gene-therapy-products/potency-assurance-cellular-and-gene-therapy-products-guidance-industry" target="_blank" rel="noopener noreferrer">{fa ? "منابع و اطلاع‌رسانی‌های تکمیلی FDA" : "FDA supporting information and announcements"} ↗</a></li>
      </ul>
    </section>
    <section className="intel-record" style={{ marginTop: 28 }}>
      <p className="eyebrow">PRACTICAL GMP / CMC PLAYBOOK</p>
      <h2>{fa ? "چک‌لیست اجرایی توسعه کیفیت و قدرت زیستی" : "Practical quality & potency development checklist"}</h2>
      <p>{fa ? "این چک‌لیست یک ابزار برنامه‌ریزی پژوهش و توسعه است، نه فهرست الزامات قانونیِ یکسان برای همه محصولات. هر آیتم باید با طبقه‌بندی محصول، مرحله توسعه، ریسک و نظر مرجع ذی‌صلاح تطبیق داده شود." : "This is a development-planning aid, not a universal legal checklist. Tailor each item to product classification, development stage, risk and the applicable regulator's expectations."}</p>
      <div className="trial-intel-grid" style={{ marginTop: 18 }}>
        <article className="intel-record">
          <div className="intel-record-meta"><span>01</span><span>PRODUCT / CQA</span></div>
          <h3>{fa ? "تعریف محصول و ویژگی‌های کیفی بحرانی" : "Define product & critical quality attributes"}</h3>
          <p>{fa ? "هویت، خلوص، ایمنی، قدرت زیستی، دوز، پایداری و ویژگی‌های مرتبط با مکانیسم اثر را مشخص کنید؛ ارتباط هر ویژگی با کیفیت و عملکرد مورد انتظار را مستند سازید." : "Define identity, purity, safety, potency, dose, stability and mechanism-relevant attributes; document how each attribute relates to product quality and intended function."}</p>
        </article>
        <article className="intel-record">
          <div className="intel-record-meta"><span>02</span><span>MATERIALS</span></div>
          <h3>{fa ? "کنترل مواد اولیه و زنجیره تأمین" : "Control starting materials & supply chain"}</h3>
          <p>{fa ? "مشخصات و صلاحیت اهداکننده یا بیمار، مواد اولیه، مواد کمکی، محیط کشت، مواد با منشأ انسانی/حیوانی، ردیابی و تغییرپذیری تأمین‌کننده را متناسب با ریسک بررسی کنید." : "Assess donor or patient eligibility, starting materials, ancillary materials, culture media, human/animal-derived inputs, traceability and supplier variability in proportion to risk."}</p>
        </article>
        <article className="intel-record">
          <div className="intel-record-meta"><span>03</span><span>PROCESS</span></div>
          <h3>{fa ? "طراحی فرایند و کنترل حین تولید" : "Process design & in-process controls"}</h3>
          <p>{fa ? "پارامترهای بحرانی فرایند، نقاط نمونه‌برداری، حدود هشدار/اقدام، کنترل آلودگی، انحراف‌ها و ارتباط پارامترها با ویژگی‌های کیفی را تعریف کنید." : "Define critical process parameters, sampling points, alert/action limits, contamination controls, deviations and links between process parameters and quality attributes."}</p>
        </article>
        <article className="intel-record">
          <div className="intel-record-meta"><span>04</span><span>ANALYTICS</span></div>
          <h3>{fa ? "راهبرد آزمون قدرت زیستی" : "Potency assay strategy"}</h3>
          <p>{fa ? "از آزمون‌های مکمل و مرتبط با مکانیسم اثر استفاده کنید؛ مناسب‌بودن روش، کنترل‌ها، معیار پذیرش، تغییرپذیری و قابلیت انتقال/اعتبارسنجی را مرحله‌به‌مرحله مستند کنید." : "Use complementary, mechanism-relevant assays; progressively document method suitability, controls, acceptance criteria, variability and assay qualification/validation or transfer."}</p>
        </article>
        <article className="intel-record">
          <div className="intel-record-meta"><span>05</span><span>RELEASE / STABILITY</span></div>
          <h3>{fa ? "رهایش بچ، پایداری و زنجیره سرد" : "Lot release, stability & cold chain"}</h3>
          <p>{fa ? "مشخصات رهایش، آزمون‌های فوری و پس از رهایش در محصولات با عمر کوتاه، پایداری، حمل، نگهداری و مدیریت excursion را با توجیه علمی طراحی کنید." : "Scientifically justify release specifications, rapid and post-release testing for short-shelf-life products, stability, shipping, storage and excursion management."}</p>
        </article>
        <article className="intel-record">
          <div className="intel-record-meta"><span>06</span><span>LIFECYCLE</span></div>
          <h3>{fa ? "مقایسه‌پذیری، تغییرات و پایش چرخه عمر" : "Comparability, change control & lifecycle monitoring"}</h3>
          <p>{fa ? "برای تغییرات مواد، مقیاس، محل تولید یا روش آزمون، ارزیابی ریسک و برنامه مقایسه‌پذیری داشته باشید؛ CAPA، بازبینی روند و پایش پس از عرضه را به سیستم کیفیت پیوند دهید." : "Plan risk assessments and comparability for material, scale, site or assay changes; connect CAPA, trend review and post-market monitoring to the quality system."}</p>
        </article>
      </div>
      <p style={{ marginTop: 18 }}>{fa ? "منبع تکمیلی: راهنمای نهایی FDA درباره انعطاف‌پذیری CMC برای توسعه محصولات انسانی سلولی و ژنی جهت BLA (مه ۲۰۲۶). انعطاف‌پذیری به معنی حذف الزامات قانونی یا پذیرش خودکار داده‌ها نیست." : "Additional source: FDA's May 2026 final guidance on CMC flexibilities for human CGT products developed for a BLA. Flexibility does not waive statutory requirements or guarantee acceptance of specific data."}</p>
      <a href="https://www.fda.gov/regulatory-information/search-fda-guidance-documents/chemistry-manufacturing-and-controls-flexibilities-developing-human-cellular-and-gene-therapy" target="_blank" rel="noopener noreferrer">{fa ? "مشاهده راهنمای رسمی CMC سازمان FDA" : "Read FDA's official CMC guidance"} ↗</a>
    </section>
    <section className="partner-process" style={{ marginTop: 28 }}>
      <h2>{fa ? "محدودیت و مسئولیت استفاده" : "Scope & limitations"}</h2>
      <p>{fa ? "این دانشنامه ابزار پژوهش و دسترسی به منابع است، نه مشاوره حقوقی، تضمین انطباق GMP، تأیید صلاحیت مرکز یا جایگزین مشاور رگولاتوری. الزام قابل اعمال به کشور، طبقه‌بندی محصول، مرحله توسعه و کاربرد آن بستگی دارد. پیش از تصمیم عملیاتی، نسخه جاری سند را در وب‌سایت مرجع صادرکننده بررسی کنید." : "This knowledge base supports research and source discovery; it is not legal advice, a GMP compliance guarantee, facility certification or a substitute for regulatory counsel. Applicable requirements depend on jurisdiction, product classification, development stage and intended use. Verify the current document with the issuing authority before operational decisions."}</p>
      <p>{fa ? "PCELL هیچ تأییدیه یا وابستگی رسمی به FDA، EMA، MHRA یا ICH را ادعا نمی‌کند." : "PCELL does not claim endorsement by or official affiliation with FDA, EMA, MHRA or ICH."}</p>
    </section>
    <p className="intel-disclaimer">{fa ? "برای رویدادهای آموزشی و نشست‌های تخصصی به تقویم رویدادها و مرکز کنفرانس مراجعه کنید." : "Explore the events calendar and conference center for expert education and scientific sessions."} <Link href={`/${lang}/events`}>{fa ? "تقویم رویدادها" : "Events calendar"} ↗</Link> · <Link href={`/${lang}/live`}>{fa ? "مرکز جلسات زنده" : "Live conference center"} ↗</Link></p>
  </main>;
}
