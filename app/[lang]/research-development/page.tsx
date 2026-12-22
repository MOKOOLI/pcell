import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import SiteNav from "@/components/SiteNav";
import ResearchQualityChecklist from "@/components/ResearchQualityChecklist";
import ResearchProtocolWorkbench from "@/components/ResearchProtocolWorkbench";
import AssayValidationPlanner from "@/components/AssayValidationPlanner";
import PreclinicalClinicalReadinessAssessment from "@/components/PreclinicalClinicalReadinessAssessment";
import ResearchDossierExport from "@/components/ResearchDossierExport";

export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  return {
    title: fa ? "توسعه و اعتبارسنجی پژوهش | PCELL" : "Research Development & Validation | PCELL",
    description: fa
      ? "راهنمای ساختاریافته برای تبدیل پرسش علمی به پروتکل پژوهشی شفاف، تکرارپذیر، اخلاق‌مدار و قابل ارزیابی در حوزه سلول‌درمانی و ژن‌درمانی."
      : "A practical framework for turning cell and gene therapy research questions into transparent, reproducible, ethical and assessable study plans.",
    alternates: { canonical: `/${lang}/research-development`, languages: { fa: "/fa/research-development", en: "/en/research-development" } },
    openGraph: { type: "website", siteName: "PCELL", title: fa ? "هاب توسعه و اعتبارسنجی پژوهش" : "Research Development & Validation Hub", description: fa ? "از ایده تا پروتکل، اعتبارسنجی و انتقال‌پذیری پژوهش." : "From research question to protocol, validation and translation." },
    twitter: { card: "summary_large_image", title: fa ? "هاب توسعه و اعتبارسنجی پژوهش | PCELL" : "Research Development & Validation Hub | PCELL", description: fa ? "از ایده تا پروتکل، اعتبارسنجی و انتقال‌پذیری پژوهش." : "From research question to protocol, validation and translation." },
  };
}

const stages = [
  { n: "01", en: "Define the question", fa: "تعریف پرسش پژوهش", enDesc: "Specify the population or model, intervention or exposure, comparator, outcomes and time horizon. Separate exploratory questions from confirmatory hypotheses.", faDesc: "جمعیت یا مدل، مداخله یا مواجهه، مقایسه‌گر، پیامدها و افق زمانی را روشن کنید. پرسش اکتشافی را از فرضیه تأییدی جدا نگه دارید.", links: [{ href: "literature", en: "Literature search", fa: "جست‌وجوی مقالات" }, { href: "diseases", en: "Disease context", fa: "زمینه بیماری" }] },
  { n: "02", en: "Map the evidence", fa: "نقشه‌برداری شواهد", enDesc: "Search primary studies, reviews, registries and patents. Record search dates, inclusion criteria, study design, model relevance, limitations and conflicts of interest.", faDesc: "مطالعات اصیل، مرورها، رجیستری‌ها و پتنت‌ها را جست‌وجو کنید. تاریخ جست‌وجو، معیارهای ورود، طراحی، ارتباط مدل، محدودیت‌ها و تعارض منافع را ثبت کنید.", links: [{ href: "evidence", en: "Evidence map", fa: "نقشه شواهد" }, { href: "patents", en: "Patent landscape", fa: "چشم‌انداز پتنت" }] },
  { n: "03", en: "Design the method", fa: "طراحی روش", enDesc: "Predefine experimental units, controls, randomization, blinding, sample-size rationale, endpoints, exclusion rules, missing-data handling and statistical analysis.", faDesc: "واحد آزمایش، کنترل‌ها، تصادفی‌سازی، کورسازی، منطق حجم نمونه، پیامدها، قواعد حذف، مدیریت داده گمشده و تحلیل آماری را از پیش تعیین کنید.", links: [{ href: "academy", en: "Learning pathways", fa: "مسیرهای آموزشی" }, { href: "api", en: "Data access guide", fa: "راهنمای دسترسی به داده" }] },
  { n: "04", en: "Validate the system", fa: "اعتبارسنجی سامانه و روش", enDesc: "Define identity, purity, potency, viability, accuracy, precision, specificity, sensitivity, robustness and acceptance criteria appropriate to the assay and intended use.", faDesc: "معیارهای هویت، خلوص، قدرت زیستی، زنده‌مانی، صحت، دقت، ویژگی، حساسیت، استحکام و حدود پذیرش را متناسب با آزمون و کاربرد موردنظر تعیین کنید.", links: [{ href: "manufacturing", en: "GMP & CMC context", fa: "زمینه GMP و CMC" }, { href: "safety", en: "Safety & regulation", fa: "ایمنی و رگولاتوری" }] },
  { n: "05", en: "Plan translation", fa: "برنامه‌ریزی انتقال ترجمانی", enDesc: "Connect preclinical evidence to a plausible clinical development path. Address dose rationale, comparability, manufacturing controls, long-term follow-up and regulatory questions.", faDesc: "شواهد پیش‌بالینی را به مسیر واقع‌بینانه توسعه بالینی پیوند دهید و منطق دوز، مقایسه‌پذیری، کنترل تولید، پیگیری بلندمدت و پرسش‌های رگولاتوری را پوشش دهید.", links: [{ href: "pipeline", en: "Clinical pipeline", fa: "خط توسعه بالینی" }, { href: "trial-intelligence", en: "Trial outcomes", fa: "پیامدهای کارآزمایی" }] },
  { n: "06", en: "Report and reproduce", fa: "گزارش‌دهی و تکرارپذیری", enDesc: "Keep versioned protocols, raw-data provenance, analysis code, deviations, negative results and reporting checklists. Distinguish independent replication from technical repeats.", faDesc: "پروتکل نسخه‌بندی‌شده، منشأ داده خام، کد تحلیل، انحراف‌ها، نتایج منفی و چک‌لیست گزارش‌دهی را نگه دارید. تکرار مستقل را از تکرار فنی تفکیک کنید.", links: [{ href: "sources", en: "Source provenance", fa: "منشأ منابع" }, { href: "collaborate", en: "Research collaboration", fa: "همکاری پژوهشی" }] },
];

export default async function ResearchDevelopmentHub({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const l = lang as Lang;
  return <main className="home-shell" dir={fa ? "rtl" : "ltr"} lang={l}>
    <header className="home-topbar">
      <Link className="brand-lockup" href={`/${l}`}><span className="brand-mark cell-brand-mark"><img src="/pcell-mark.svg" alt="" width="30" height="30" /></span><span><b>PCELL</b><small>GLOBAL CELL THERAPY INTELLIGENCE</small></span></Link>
      <SiteNav lang={l} />
      <Link className="language-pill" href={`/${fa ? "en" : "fa"}/research-development`}>{fa ? "EN" : "فارسی"}</Link>
    </header>
    <section className="module-section">
      <div className="section-heading"><div><span className="section-overline">PCELL / RESEARCH DEVELOPMENT & VALIDATION</span><h1>{fa ? "هاب توسعه و اعتبارسنجی پژوهش" : "Research Development & Validation Hub"}</h1><p>{fa ? "فضایی کاربردی برای تبدیل ایده به پرسش روشن، پروتکل قابل دفاع، روش معتبر و خروجی تکرارپذیر در پژوهش‌های سلول‌درمانی و ژن‌درمانی." : "A practical workspace for turning an idea into a focused question, defensible protocol, validated method and reproducible output in cell and gene therapy research."}</p></div></div>
      <article className="module-card" role="note"><strong>{fa ? "روش استفاده" : "How to use this hub"}</strong><p>{fa ? "این هاب یک راهنمای علمی و ابزار برنامه‌ریزی ایستا است و به پایگاه داده متصل نیست. محتوای آن جایگزین نظر کمیته اخلاق، آمارزیست‌شناس، مسئول تضمین کیفیت یا مشاور رگولاتوری نیست. هر معیار باید متناسب با محصول، آزمون، مدل و کاربرد موردنظر توجیه شود." : "This is a static scientific guide and planning resource; it does not depend on the database. It does not replace review by an ethics committee, biostatistician, quality professional or regulatory specialist. Every criterion must be justified for the specific product, assay, model and intended use."}</p></article>
      <div className="module-grid">{stages.map((stage) => <article className="module-card" key={stage.n}><div className="module-card-top"><span className="module-icon">{stage.n}</span><span className="module-number">{fa ? "مرحله" : "STAGE"}</span></div><h2>{fa ? stage.fa : stage.en}</h2><p>{fa ? stage.faDesc : stage.enDesc}</p><div>{stage.links.map((item) => <p key={item.href}><Link className="view-all" href={`/${l}/${item.href}`}>{fa ? item.fa : item.en} ↗</Link></p>)}</div></article>)}</div>
    </section>
    <section className="module-section">
      <div className="section-heading"><div><span className="section-overline">RESEARCH QUALITY GATE</span><h2>{fa ? "چک‌لیست پیش از شروع یا انتشار" : "Pre-study and pre-publication quality gate"}</h2><p>{fa ? "موارد زیر را برای هر پروژه بررسی و در پروتکل یا پرونده پژوهش مستند کنید." : "Review and document these items in the protocol or study file for every project."}</p></div></div>
      <ResearchQualityChecklist fa={fa} />
    </section>
    <section className="module-section">
      <div className="section-heading"><div><span className="section-overline">PROTOCOL WORKBENCH</span><h2>{fa ? "از ایده تا پیش‌نویس پروتکل" : "From idea to protocol draft"}</h2><p>{fa ? "چارچوب اولیه را تکمیل کنید؛ اطلاعات در همین مرورگر باقی می‌ماند و به پایگاه داده ارسال نمی‌شود." : "Build a structured first draft. Your entries stay in this browser and are not sent to the database."}</p></div></div>
      <ResearchProtocolWorkbench fa={fa} />
    </section>
    <section className="module-section">
      <div className="section-heading"><div><span className="section-overline">CGT-SPECIFIC VALIDATION</span><h2>{fa ? "نقاط حساس در پژوهش‌های سلولی و ژنی" : "Cell and gene therapy validation considerations"}</h2></div></div>
      <div className="module-grid">
        <article className="module-card"><h3>{fa ? "هویت و خلوص" : "Identity & purity"}</h3><p>{fa ? "تعریف هویت سلولی یا ژنتیکی، نشانگرهای مثبت و منفی، ناخالصی‌های فرایندی و معیارهای پذیرش؛ با توجه به منشأ، مرحله تولید و کاربرد." : "Define cellular or genetic identity, positive and negative markers, process-related impurities and acceptance criteria in light of source, manufacturing stage and intended use."}</p></article>
        <article className="module-card"><h3>{fa ? "قدرت زیستی و عملکرد" : "Potency & function"}</h3><p>{fa ? "آزمون قدرت باید با مکانیسم اثر مرتبط باشد و در صورت نیاز از مجموعه‌ای از آزمون‌های مکمل برای پوشش عملکرد چندوجهی استفاده شود." : "Potency assays should be linked to mechanism of action; complementary assays may be needed to capture a multidimensional function."}</p></article>
        <article className="module-card"><h3>{fa ? "پایداری و زنجیره هویت" : "Stability & chain of identity"}</h3><p>{fa ? "شرایط نگهداری، حمل، انجماد و ذوب، زمان‌بندی آزمون، قابلیت ردیابی نمونه و کنترل جابه‌جایی یا اختلاط باید از ابتدا طراحی شوند." : "Storage, transport, freeze-thaw, assay timing, sample traceability and prevention of mix-ups should be designed from the outset."}</p></article>
        <article className="module-card"><h3>{fa ? "ایمنی و تغییرات ژنتیکی" : "Safety & genetic changes"}</h3><p>{fa ? "ریسک‌های مرتبط با ویرایش ژنوم، انتقال ژن، تکثیر ناخواسته، آلودگی، تومورزایی و پیگیری بلندمدت باید متناسب با فناوری ارزیابی شوند." : "Risks involving genome editing, gene transfer, unintended proliferation, contamination, tumorigenicity and long-term follow-up should be assessed for the modality."}</p></article>
      </div>
    </section>
    <section className="module-section">
      <div className="section-heading"><div><span className="section-overline">ASSAY VALIDATION MATRIX</span><h2>{fa ? "ماتریس طراحی و اعتبارسنجی آزمون‌ها" : "Assay design and validation matrix"}</h2><p>{fa ? "برای هر ویژگی کیفی و آزمون مرتبط، روش، کنترل، حدود پذیرش و شواهد را مستند کنید." : "Document methods, controls, acceptance criteria and evidence for each relevant quality attribute and assay."}</p></div></div>
      <AssayValidationPlanner fa={fa} />
    </section>
    <section className="module-section">
      <div className="section-heading"><div><span className="section-overline">PRECLINICAL TO CLINICAL READINESS</span><h2>{fa ? "ارزیابی شواهد و شکاف‌های انتقال به توسعه بالینی" : "Preclinical-to-clinical evidence and gap assessment"}</h2><p>{fa ? "شواهد، محدودیت‌ها، مسئول پیگیری و اقدام بعدی را در هشت حوزه کلیدی سازمان‌دهی کنید." : "Organize evidence, limitations, owners and next actions across eight critical domains."}</p></div></div>
      <PreclinicalClinicalReadinessAssessment fa={fa} />
    </section>
    <section className="module-section">
      <div className="section-heading"><div><span className="section-overline">RESEARCH DOSSIER EXPORT</span><h2>{fa ? "تجمیع و خروجی پرونده پژوهش" : "Compile and export your research dossier"}</h2><p>{fa ? "چهار ابزار این هاب را در یک خروجی محلی و قابل نگهداری جمع‌آوری کنید." : "Bring the four planning tools together in one local, portable export."}</p></div></div>
      <ResearchDossierExport fa={fa} />
    </section>
    <section className="module-section">
      <div className="section-heading"><div><span className="section-overline">WORKFLOW CONNECTIONS</span><h2>{fa ? "اتصال به ابزارهای PCELL" : "Continue with PCELL workspaces"}</h2><p>{fa ? "برای هر مرحله از مسیر پژوهش به ابزار مرتبط بروید؛ وضعیت داده هر بخش را در همان صفحه بررسی کنید." : "Move to the relevant workspace at each stage and check that section's data-availability status."}</p></div></div>
      <div className="module-grid">
        <Link className="module-card" href={`/${l}/literature`}><h3>{fa ? "مقالات و شواهد" : "Literature & evidence"}</h3><p>{fa ? "یافتن مطالعات پایه و شواهد مرتبط" : "Find foundational studies and supporting evidence."}</p></Link>
        <Link className="module-card" href={`/${l}/trial-intelligence`}><h3>{fa ? "توسعه بالینی" : "Clinical development"}</h3><p>{fa ? "بررسی طراحی، پیامدها و وضعیت مطالعات" : "Review trial design, outcomes and study status."}</p></Link>
        <Link className="module-card" href={`/${l}/manufacturing`}><h3>{fa ? "تولید و CMC" : "Manufacturing & CMC"}</h3><p>{fa ? "بررسی فرایند، کنترل کیفیت و انتقال فناوری" : "Explore process, quality control and technology transfer."}</p></Link>
        <Link className="module-card" href={`/${l}/collaborate`}><h3>{fa ? "همکاری پژوهشی" : "Research collaboration"}</h3><p>{fa ? "یافتن ظرفیت‌های مکمل برای اجرای پژوهش" : "Find complementary expertise for research execution."}</p></Link>
      </div>
    </section>
    <footer className="site-footer"><Link href={`/${l}`}>{fa ? "بازگشت به صفحه اصلی" : "Back to dashboard"}</Link><span>PCELL · {fa ? "هاب توسعه و اعتبارسنجی پژوهش" : "Research development & validation"}</span></footer>
  </main>;
}
