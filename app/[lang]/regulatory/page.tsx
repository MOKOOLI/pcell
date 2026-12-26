import Link from "next/link";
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
      ["MHRA — Advanced therapy medicinal products", "https://www.gov.uk/guidance/advanced-therapy-medicinal-products-regulation-and-licensing"]
    ],
    statusFa: "نیازمند بررسی نسخه جاری راهنمای MHRA", statusEn: "Verify against current MHRA guidance"
  },
  {
    id: "ich-quality", regionFa: "راهنماهای هماهنگ بین‌المللی", regionEn: "International harmonised guidelines", authority: "International Council for Harmonisation (ICH)",
    titleFa: "کیفیت، ریسک و چرخه عمر محصول", titleEn: "Quality, risk & product lifecycle",
    summaryFa: "ICH Q5A(R2)، Q5D، Q5E و Q6B برای موضوعات زیستی و کیفیت؛ Q9(R1) برای مدیریت ریسک کیفیت؛ و Q10 برای سیستم کیفیت دارویی، منابع کلیدی‌اند. میزان و نحوه کاربرد هر سند باید با نوع محصول و مقررات منطقه‌ای تطبیق داده شود.",
    summaryEn: "ICH Q5A(R2), Q5D, Q5E and Q6B address biologics and quality topics; Q9(R1) covers quality risk management; Q10 addresses the pharmaceutical quality system. Applicability must be mapped to product type and regional law.",
    refs: [
      ["ICH Q9(R1) — Quality Risk Management", "https://ich.org/page/quality-guidelines"],
      ["ICH Q10 — Pharmaceutical Quality System", "https://ich.org/page/quality-guidelines"],
      ["FDA pharmaceutical quality documents", "https://www.fda.gov/drugs/pharmaceutical-quality-resources/search-pharmaceutical-quality-documents"]
    ],
    statusFa: "راهنماهای هماهنگ‌سازی؛ نه جایگزین قانون محلی", statusEn: "Harmonised guidance; not a replacement for local law"
  }
];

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
    <div className="intel-section-head"><div><p className="eyebrow">JURISDICTION MAP</p><h2>{fa ? "نقشه مراجع و چارچوب‌های اصلی" : "Key authorities & frameworks"}</h2></div><span>04</span></div>
    <div className="trial-intel-grid">
      {frameworks.map((item) => <article className="intel-record" key={item.id}>
        <div className="intel-record-meta"><span>{fa ? item.regionFa : item.regionEn}</span><span>{fa ? item.statusFa : item.statusEn}</span></div>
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
      <p className="eyebrow">LATEST REGULATORY SIGNAL</p>
      <h2>{fa ? "به‌روزرسانی مهم: راهنمای Potency Assurance سازمان FDA" : "Recent update: FDA Potency Assurance guidance"}</h2>
      <p>{fa ? "FDA در نوامبر ۲۰۲۶ راهنمای نهایی Potency Assurance برای محصولات سلولی و ژنی را منتشر کرد. این راهنما رویکردی چندلایه و مبتنی بر علم و ریسک را برای اطمینان از قدرت زیستی، از طراحی فرایند و کنترل مواد تا آزمون‌های حین فرایند و آزمون رهایش بچ توضیح می‌دهد." : "In November 2026, FDA issued final Potency Assurance guidance for cellular and gene therapy products. It describes a multifaceted, science- and risk-based approach spanning process design, process controls, material controls, in-process testing and potency lot-release assays."}</p>
      <a href="https://www.fda.gov/regulatory-information/search-fda-guidance-documents/potency-assurance-cellular-and-gene-therapy-products-guidance-industry" target="_blank" rel="noopener noreferrer">{fa ? "مشاهده سند رسمی FDA" : "Read official FDA guidance"} ↗</a>
    </section>
    <section className="partner-process" style={{ marginTop: 28 }}>
      <h2>{fa ? "محدودیت و مسئولیت استفاده" : "Scope & limitations"}</h2>
      <p>{fa ? "این دانشنامه ابزار پژوهش و دسترسی به منابع است، نه مشاوره حقوقی، تضمین انطباق GMP، تأیید صلاحیت مرکز یا جایگزین مشاور رگولاتوری. الزام قابل اعمال به کشور، طبقه‌بندی محصول، مرحله توسعه و کاربرد آن بستگی دارد. پیش از تصمیم عملیاتی، نسخه جاری سند را در وب‌سایت مرجع صادرکننده بررسی کنید." : "This knowledge base supports research and source discovery; it is not legal advice, a GMP compliance guarantee, facility certification or a substitute for regulatory counsel. Applicable requirements depend on jurisdiction, product classification, development stage and intended use. Verify the current document with the issuing authority before operational decisions."}</p>
      <p>{fa ? "PCELL هیچ تأییدیه یا وابستگی رسمی به FDA، EMA، MHRA یا ICH را ادعا نمی‌کند." : "PCELL does not claim endorsement by or official affiliation with FDA, EMA, MHRA or ICH."}</p>
    </section>
    <p className="intel-disclaimer">{fa ? "برای رویدادهای آموزشی و نشست‌های تخصصی به تقویم رویدادها و مرکز کنفرانس مراجعه کنید." : "Explore the events calendar and conference center for expert education and scientific sessions."} <Link href={`/${lang}/events`}>{fa ? "تقویم رویدادها" : "Events calendar"} ↗ · <Link href={`/${lang}/live`}>{fa ? "مرکز جلسات زنده" : "Live conference center"} ↗</Link></p>
  </main>;
}
