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
    path: "/academy",
    titleFa: "آکادمی سل‌تراپی و ژن‌تراپی | آموزش مبتنی بر شواهد | PCELL",
    titleEn: "PCELL Academy | Evidence-led Cell & Gene Therapy Education",
    descriptionFa: "مسیرهای آموزشی ساختاریافته سلول‌درمانی و ژن‌درمانی بر پایه مقالات داوری‌شده، مرورهای معتبر و شواهد بالینی.",
    descriptionEn: "Structured cell and gene therapy learning paths built around peer-reviewed literature, authoritative reviews and clinical evidence.",
  });
}

const tracks = [
  {
    id: "foundations", level: "FOUNDATIONS", titleEn: "Cell & gene therapy foundations", titleFa: "مبانی سلول‌درمانی و ژن‌درمانی",
    descEn: "Understand therapeutic cells, genetic medicines, mechanisms of action, potency and the difference between cell, gene and cell-based gene therapies.",
    descFa: "شناخت سلول‌های درمانی، داروهای ژنتیکی، مکانیسم اثر، قدرت زیستی و تفاوت درمان سلولی، ژنی و درمان سلولیِ مهندسی‌شده.",
    topicsEn: ["Cell therapy modalities and mechanisms", "Gene addition, silencing and editing", "Autologous vs allogeneic products"],
    topicsFa: ["فناوری‌ها و مکانیسم‌های درمان سلولی", "افزودن، خاموش‌سازی و ویرایش ژن", "محصولات اتولوگ در برابر آلوژنیک"],
    reading: "review"
  },
  {
    id: "immune", level: "ADVANCED", titleEn: "Engineered immune-cell therapies", titleFa: "درمان‌های سلولی ایمنی مهندسی‌شده",
    descEn: "Move from T-cell biology to CAR design, TCR therapies, TILs, NK cells, non-viral engineering and clinical translation barriers.",
    descFa: "از زیست‌شناسی سلول T تا طراحی CAR، درمان‌های TCR، لنفوسیت‌های نفوذکننده به تومور، سلول‌های NK و مهندسی غیر ویروسی.",
    topicsEn: ["CAR architecture and T-cell manufacturing", "Viral and non-viral engineering", "Persistence, exhaustion and safety"],
    topicsFa: ["ساختار CAR و تولید سلول T", "مهندسی ویروسی و غیر ویروسی", "ماندگاری، خستگی سلولی و ایمنی"],
    reading: "carInVivo"
  },
  {
    id: "gene", level: "ADVANCED", titleEn: "Gene delivery & genome editing", titleFa: "انتقال ژن و ویرایش ژنوم",
    descEn: "Compare AAV, lentiviral and non-viral delivery, genome editing platforms, payload design, off-target risk and translational constraints.",
    descFa: "مقایسه انتقال‌دهنده‌های AAV، لنتی‌ویروسی و غیر ویروسی، پلتفرم‌های ویرایش ژنوم، طراحی محموله ژنتیکی و خطرات خارج از هدف.",
    topicsEn: ["AAV and lentiviral vector principles", "CRISPR and next-generation editing", "Biodistribution, immunogenicity and durability"],
    topicsFa: ["اصول ناقل‌های AAV و لنتی‌ویروسی", "CRISPR و نسل‌های جدید ویرایش", "توزیع زیستی، ایمنی‌زایی و دوام اثر"],
    reading: "crisprTherapy"
  },
  {
    id: "manufacturing", level: "PRACTICE", titleEn: "GMP, CMC & manufacturing science", titleFa: "علم تولید، GMP و CMC",
    descEn: "Follow the product lifecycle from starting material and process design through scale-up, aseptic processing, cryopreservation, release testing and comparability.",
    descFa: "چرخه عمر محصول از ماده اولیه و طراحی فرایند تا افزایش مقیاس، فرآوری آسپتیک، کرایوپرزرویشن، آزمون‌های رهایش و مقایسه‌پذیری.",
    topicsEn: ["Critical quality attributes and potency", "Process validation and aseptic controls", "Cryopreservation, storage and chain of identity"],
    topicsFa: ["ویژگی‌های کیفی بحرانی و آزمون قدرت", "اعتبارسنجی فرایند و کنترل آسپتیک", "انجماد، نگهداری و زنجیره هویت نمونه"],
    reading: "manufacturing"
  },
  {
    id: "clinical", level: "TRANSLATION", titleEn: "Clinical development & regulatory science", titleFa: "توسعه بالینی و علم رگولاتوری",
    descEn: "Learn how preclinical evidence becomes first-in-human studies, how endpoints and dose are selected, and how safety monitoring and long-term follow-up are designed.",
    descFa: "یادگیری مسیر تبدیل شواهد پیش‌بالینی به مطالعات نخستین در انسان، انتخاب دوز و پیامدها، پایش ایمنی و پیگیری بلندمدت.",
    topicsEn: ["Preclinical-to-clinical translation", "Trial design, endpoints and dose strategy", "Regulatory pathways and long-term safety"],
    topicsFa: ["ترجمه پیش‌بالینی به بالینی", "طراحی مطالعه، پیامدها و راهبرد دوز", "مسیرهای رگولاتوری و ایمنی بلندمدت"],
    reading: "clinical"
  },
  {
    id: "critical", level: "RESEARCH SKILLS", titleEn: "Critical appraisal & evidence literacy", titleFa: "نقد علمی و سواد شواهد",
    descEn: "Read high-impact papers without confusing journal prestige with study quality. Appraise study design, bias, reproducibility, clinical relevance and conflicts of interest.",
    descFa: "خواندن نقادانه مقالات بدون یکی دانستن اعتبار مجله با کیفیت مطالعه؛ ارزیابی طراحی، سوگیری، تکرارپذیری، ارتباط بالینی و تعارض منافع.",
    topicsEn: ["Systematic reviews vs primary studies", "Risk of bias and evidence certainty", "Translating findings into balanced conclusions"],
    topicsFa: ["تفاوت مرور نظام‌مند و مطالعه اصیل", "خطر سوگیری و قطعیت شواهد", "تبدیل یافته‌ها به نتیجه‌گیری متوازن"],
    reading: "appraisal"
  },
];

const readings = [
  { key: "review", title: "Manufacturing Cell and Gene Therapies: Challenges in Clinical Translation", journal: "Annals of Laboratory Medicine", year: "2024", doi: "10.3343/alm.2023.0382", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10961620/", focusEn: "Manufacturing workflows, process complexity and QC / validation considerations.", focusFa: "گردش‌کار تولید، پیچیدگی فرایند و ملاحظات کنترل کیفیت و اعتبارسنجی.", q1: "", q1Source: "" },
  { key: "nature", title: "Non-viral vectors for chimeric antigen receptor immunotherapy", journal: "Nature Reviews Methods Primers", year: "2024", doi: "10.1038/s43586-024-00348-w", url: "https://www.nature.com/articles/s43586-024-00348-w", focusEn: "A methods-focused primer on non-viral CAR engineering and translation.", focusFa: "مقاله روش‌محور درباره مهندسی غیر ویروسی CAR و انتقال به کاربرد بالینی.", q1: "Q1 · 2024 · Biochemistry, Genetics & Molecular Biology / Medicine", q1Source: "https://www.scimagojr.com/journalsearch.php?clean=0&q=21101089342&tip=sid" },
  { key: "gene", title: "Gene therapy: principles, challenges and use in clinical practice", journal: "Wiener klinische Wochenschrift", year: "2025", doi: "10.1007/s00508-024-02368-8", url: "https://link.springer.com/article/10.1007/s00508-024-02368-8", focusEn: "Core principles, clinical use, risks and education needs in gene therapy.", focusFa: "اصول پایه، کاربرد بالینی، خطرات و نیازهای آموزشی در ژن‌درمانی.", q1: "", q1Source: "" },
  { key: "manufacturing", title: "Stipulations of cell and gene therapy and the ties to biomanufacturing", journal: "Biotechnology Progress", year: "2025", doi: "10.1002/btpr.3521", url: "https://aiche.onlinelibrary.wiley.com/doi/10.1002/btpr.3521", focusEn: "Connections between engineering, clinical development, scale-up and regulation.", focusFa: "پیوند مهندسی، توسعه بالینی، افزایش مقیاس و رگولاتوری.", q1: "", q1Source: "" },
  { key: "clinical", title: "Intentional heterogeneity in autologous cell-based gene therapies: strategic considerations for first-in-human trials", journal: "Journal for ImmunoTherapy of Cancer", year: "2025", doi: "10.1136/jitc-2024-011301", url: "https://jitc.bmj.com/content/13/6/e011301", focusEn: "Clinical-trial design, CMC, non-clinical evidence and safety transparency.", focusFa: "طراحی کارآزمایی، CMC، شواهد غیر‌بالینی و شفافیت ایمنی.", q1: "", q1Source: "" },
  { key: "appraisal", title: "The current state of Cytotherapy and the field of cell and gene therapy", journal: "Cytotherapy", year: "2025", doi: "10.1016/j.jcyt.2025.01.017", url: "https://pubmed.ncbi.nlm.nih.gov/40047735/", focusEn: "A field-level review of scientific, regulatory and commercialization progress.", focusFa: "مروری کلان بر پیشرفت علمی، رگولاتوری و تجاری‌سازی حوزه.", q1: "", q1Source: "" },
  { key: "carInVivo", title: "In vivo chimeric antigen receptor (CAR)-T cell therapy", journal: "Nature Reviews Drug Discovery", year: "2025 / Volume 2026", doi: "10.1038/s41573-025-01291-5", url: "https://www.nature.com/articles/s41573-025-01291-5", focusEn: "In vivo CAR engineering, targeted delivery, emerging clinical evidence and manufacturing alternatives.", focusFa: "مهندسی درون‌تنی CAR، انتقال هدفمند، شواهد بالینی نوظهور و جایگزین‌های تولید برون‌تنی.", q1: "Q1 · 2025 · Drug Discovery / Medicine", q1Source: "https://www.scimagojr.com/journalsearch.php?q=20425&tip=sid" },
  { key: "crisprTherapy", title: "CRISPR-based therapeutic genome editing for inherited blood disorders", journal: "Nature Reviews Drug Discovery", year: "2025", doi: "10.1038/s41573-025-01236-y", url: "https://www.nature.com/articles/s41573-025-01236-y", focusEn: "Therapeutic genome editing of haematopoietic stem cells and the clinical translation of ex vivo editing.", focusFa: "ویرایش درمانی ژنوم سلول‌های بنیادی خون‌ساز و انتقال بالینی ویرایش برون‌تنی.", q1: "Q1 · 2025 · Drug Discovery / Medicine", q1Source: "https://www.scimagojr.com/journalsearch.php?q=20425&tip=sid" },
  { key: "nextGenT", title: "Next-generation T cell immunotherapies engineered with CRISPR base and prime editing: challenges and opportunities", journal: "Nature Reviews Clinical Oncology", year: "2025", doi: "10.1038/s41571-025-01072-4", url: "https://www.nature.com/articles/s41571-025-01072-4", focusEn: "Base and prime editing strategies for next-generation T-cell therapies and their safety challenges.", focusFa: "راهبردهای ویرایش پایه و پرایم برای نسل بعدی درمان‌های سلول T و چالش‌های ایمنی آن.", q1: "Q1 · 2025 · Oncology", q1Source: "https://www.scimagojr.com/journalsearch.php?q=17700156734&tip=sid" },
];

export default async function Academy({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  return <main className="intel-wrap academy-page" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "صفحه اصلی" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / ACADEMY / EVIDENCE-LED LEARNING</p>
        <h1>{fa ? "آکادمی سلول‌درمانی و ژن‌درمانی" : "PCELL Academy"}</h1>
        <p className="intel-sub">{fa ? "آموزش ساختاریافته برای پژوهشگران، متخصصان آزمایشگاهی، پزشکان و علاقه‌مندان؛ متکی بر مقالات داوری‌شده و شواهد قابل ردیابی، نه محتوای عمومی و بی‌منبع." : "Structured learning for researchers, laboratory specialists, clinicians and advanced learners—built on peer-reviewed literature and traceable evidence, not generic unsourced content."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/academy`}>{fa ? "English" : "فارسی"}</Link>
    </header>
    <section className="intel-stats">
      <div><span>{fa ? "مسیرهای آموزشی" : "Learning tracks"}</span><strong>06</strong></div>
      <div><span>{fa ? "مقالات منتخب آغازین" : "Seed readings"}</span><strong>09</strong></div>
      <div><span>{fa ? "رویکرد" : "Editorial standard"}</span><strong>{fa ? "شواهد‌محور" : "Evidence-led"}</strong></div>
    </section>
    <section className="sponsor-hero">
      <p className="eyebrow">LEARN · READ · APPRAISE · APPLY</p>
      <h2>{fa ? "از مبانی سلولی تا انتقال فناوری به بالین" : "From cell biology to clinical translation"}</h2>
      <p>{fa ? "هر مسیر شامل اهداف یادگیری، سرفصل‌ها و مقاله پایه است. محتوای درس باید با زبان آموزشی مستقل نوشته شود، به مقاله اصلی ارجاع دهد و محدودیت‌ها و کیفیت شواهد را هم توضیح دهد." : "Each track pairs learning objectives and structured topics with a foundational paper. Lessons will be independently written, cite the original literature, and explain limitations and evidence quality."}</p>
    </section>
    <article className="intel-record" role="note">
      <strong>{fa ? "دامنه نسخه فعلی آکادمی" : "Current Academy scope"}</strong>
      <p>{fa
        ? "این نسخه شامل شش مسیر یادگیری، سرفصل‌ها و کتابخانه مقالات منتخب است. درس‌های کامل مرحله‌به‌مرحله، آزمون‌های تعاملی، گواهی پایان دوره و همگام‌سازی پیشرفت یادگیری هنوز فعال نیستند."
        : "This release provides six learning pathways, topic outlines and a curated reading library. Full step-by-step lessons, interactive assessments, course certificates and synchronized learning progress are not yet active."}</p>
    </article>
    <section>
      <div className="intel-section-head"><div><p className="eyebrow">CURRICULUM / SIX TRACKS</p><h2>{fa ? "مسیرهای یادگیری" : "Learning pathways"}</h2></div></div>
      <div className="company-grid">{tracks.map((track, i) => {
        const reading = readings.find((item) => item.key === track.reading)!;
        return <article className="intel-record" key={track.id}>
          <div className="intel-record-meta"><span>{track.level}</span><span>{String(i + 1).padStart(2, "0")} / 06</span></div>
          <h3>{fa ? track.titleFa : track.titleEn}</h3>
          <p>{fa ? track.descFa : track.descEn}</p>
          <ul>{(fa ? track.topicsFa : track.topicsEn).map((topic) => <li key={topic}>{topic}</li>)}</ul>
          <p className="eyebrow">{fa ? "مقاله پایه پیشنهادی" : "FOUNDATIONAL READING"}</p>
          <p><a href={reading.url} target="_blank" rel="noopener noreferrer">{reading.title} ↗</a></p>
          <p className="intel-sub">{reading.journal} · {reading.year} · DOI: {reading.doi}</p>
        </article>;
      })}</div>
    </section>
    <section>
      <div className="intel-section-head"><div><p className="eyebrow">CURATED READING / SOURCE TRANSPARENCY</p><h2>{fa ? "کتابخانه مقالات منتخب" : "Curated research library"}</h2></div></div>
      {readings.map((paper) => <article className="intel-record" key={paper.key}>
        <div className="intel-record-meta"><span>{paper.journal}</span><span>{paper.year}</span></div>
        <h3><a href={paper.url} target="_blank" rel="noopener noreferrer">{paper.title} ↗</a></h3>
        <p>{fa ? paper.focusFa : paper.focusEn}</p>
        <p className="intel-sub">DOI: {paper.doi}</p>
        {paper.q1 ? <p className="intel-record-meta"><span>{paper.q1}</span><a href={paper.q1Source} target="_blank" rel="noopener noreferrer">{fa ? "راستی‌آزمایی رتبه مجله" : "Verify journal quartile"} ↗</a></p> : <p className="intel-sub">{fa ? "رتبه Q1 برای سال و دسته موضوعی این مجله هنوز در این فهرست تأیید نشده است." : "Q1 status for this journal/year/category is not verified in this library."}</p>}
      </article>)}
    </section>
    <section className="sponsor-principles">
      <h2>{fa ? "استاندارد انتخاب مقاله و کیفیت آموزشی" : "How papers and lessons are selected"}</h2>
      <ul>
        <li>{fa ? "Q1 بودن مجله باید برای همان سال و همان دسته موضوعی با منبعی مانند JCR یا SCImago بررسی شود؛ رتبه یک سال را به سال دیگر تعمیم نمی‌دهیم." : "Journal quartile must be checked for the relevant year and subject category using a source such as JCR or SCImago; a quartile is never carried across years by assumption."}</li>
        <li>{fa ? "ضریب تأثیر یا Q1 جایگزین ارزیابی طراحی مطالعه، حجم نمونه، سوگیری، تکرارپذیری و تعارض منافع نیست." : "Impact factor and Q1 status do not replace appraisal of study design, sample size, bias, reproducibility and conflicts of interest."}</li>
        <li>{fa ? "مرورهای معتبر برای شروع مسیر مناسب‌اند؛ اما هرجا ممکن باشد، به مطالعات اصیل و داده‌های کارآزمایی نیز پیوند می‌دهیم." : "Authoritative reviews provide an entry point, but lessons should also link to primary studies and clinical-trial data whenever possible."}</li>
        <li>{fa ? "PCELL متن کامل مقالات دارای حق نشر را بازنشر نمی‌کند؛ درس‌ها با بیان مستقل، ارجاع دقیق و پیوند به نسخه قانونی منتشر می‌شوند." : "PCELL will not republish copyrighted full texts; lessons use original explanations, precise citations and links to lawful article versions."}</li>
      </ul>
    </section>
    <p className="intel-disclaimer">{fa ? "این آکادمی محتوای آموزشی و پژوهشی است و جایگزین آموزش عملی تحت نظارت، دستورالعمل‌های مرکز درمانی یا مشاوره پزشکی نیست. در این نسخه، برچسب Q1 فقط در مواردی نمایش داده می‌شود که سال و دسته موضوعی مجله در SCImago تأیید شده باشد؛ کیفیت هر مقاله جداگانه ارزیابی می‌شود." : "This is educational and research content, not a substitute for supervised practical training, institutional SOPs or medical advice. This release includes Q1 labels only where the journal/year/category is verified against SCImago; individual article quality is appraised separately."}</p>
  </main>;
}
