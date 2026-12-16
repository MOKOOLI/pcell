import { notFound } from "next/navigation";
import Link from "next/link";
import { langs, t, Lang } from "@/lib/i18n";
import SiteNav from "@/components/SiteNav";

export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  const title = fa ? "هوشمندی بیماری‌ها | PCELL" : "Disease intelligence | PCELL";
  const description = fa
    ? "مسیر اکتشاف بیماری‌محور میان اهداف مولکولی، شواهد علمی و کارآزمایی‌های سلولی و ژنی؛ همراه با مرزبندی روشن میان ارتباط زیستی و شواهد بالینی."
    : "A disease-led discovery workspace connecting molecular targets, scientific evidence and cell and gene therapy trials, while distinguishing biological associations from clinical validation.";
  return { title, description, alternates: { canonical: `/${lang}/diseases`, languages: { fa: "/fa/diseases", en: "/en/diseases" } } };
}

const pathways = [
  { key: "hematology", fa: "بیماری‌های خونی و بدخیمی‌ها", en: "Hematology & malignancies", faDesc: "از هموگلوبینوپاتی‌ها تا بدخیمی‌های خونی؛ مرور اهداف، مطالعات و شواهد درمانی.", enDesc: "From hemoglobinopathies to hematologic malignancies: explore targets, studies and therapeutic evidence.", examples: "Sickle cell disease · β-thalassemia · Multiple myeloma · Leukemia" },
  { key: "immunology", fa: "بیماری‌های ایمنی و خودایمنی", en: "Immunology & autoimmunity", faDesc: "رصد رویکردهای سلولی تنظیم‌کننده ایمنی و درمان‌های مهندسی‌شده.", enDesc: "Track immune-regulatory cell approaches and engineered cellular therapies.", examples: "Systemic lupus erythematosus · Type 1 diabetes · Multiple sclerosis" },
  { key: "neurology", fa: "بیماری‌های عصبی و ژنتیکی", en: "Neurology & genetic disorders", faDesc: "پیوند دادن زیست‌شناسی بیماری با اهداف ژنی و مسیرهای توسعه درمان.", enDesc: "Connect disease biology with genetic targets and therapeutic development pathways.", examples: "Duchenne muscular dystrophy · Spinal muscular atrophy · Parkinson’s disease" },
  { key: "regenerative", fa: "بیماری‌های تحلیل‌برنده و بازساختی", en: "Degenerative & regenerative medicine", faDesc: "مرور شواهد سلول‌درمانی و مهندسی بافت در حوزه‌های بازساختی.", enDesc: "Review cell-therapy and tissue-engineering evidence across regenerative indications.", examples: "Osteoarthritis · Retinal degeneration · Ischemic tissue injury" },
];

const tools = [
  { href: "targets", fa: "اهداف مولکولی", en: "Molecular targets", faDesc: "بررسی اهداف و ارتباطات مولکولی با توجه به منشأ شواهد.", enDesc: "Inspect molecular targets and their evidence provenance." },
  { href: "genes", fa: "ژن‌ها", en: "Genes", faDesc: "کاوش شناسه‌ها و اطلاعات ژنی.", enDesc: "Explore gene identifiers and reference information." },
  { href: "proteins", fa: "پروتئین‌ها", en: "Proteins", faDesc: "مرور پروتئین‌ها و ارتباط آن‌ها با زیست‌شناسی درمان.", enDesc: "Review proteins relevant to therapeutic biology." },
  { href: "pathways", fa: "مسیرهای زیستی", en: "Biological pathways", faDesc: "حرکت از مولکول‌ها به شبکه‌ها و مسیرهای زیستی.", enDesc: "Move from individual molecules to biological networks." },
  { href: "literature", fa: "مقالات علمی", en: "Scientific literature", faDesc: "یافتن مقالات و شواهد منتشرشده.", enDesc: "Discover published studies and scientific evidence." },
  { href: "pipeline", fa: "خط توسعه بالینی", en: "Clinical pipeline", faDesc: "بررسی مطالعات ثبت‌شده و مراحل توسعه.", enDesc: "Explore registered trials and development stages." },
];

export default async function DiseasesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const l = lang as Lang;
  const L = t[l];
  return <main className="home-shell" dir={fa ? "rtl" : "ltr"} lang={l}>
    <header className="home-topbar">
      <Link className="brand-lockup" href={`/${l}`}><span className="brand-mark cell-brand-mark"><img src="/pcell-mark.svg" alt="" width="30" height="30" /></span><span><b>PCELL</b><small>GLOBAL CELL & GENE THERAPY INTELLIGENCE</small></span></Link>
      <SiteNav lang={l} />
      <Link className="language-pill" href={`/${fa ? "en" : "fa"}/diseases`}>{fa ? "EN" : "فارسی"}</Link>
    </header>
    <section className="module-section">
      <div className="section-heading"><div><span className="section-overline">DISEASE-LED DISCOVERY</span><h1>{fa ? "هوشمندی بیماری‌محور" : "Disease intelligence"}</h1><p>{fa ? "از پرسش بالینی به زیست‌شناسی بیماری، اهداف مولکولی، شواهد و مطالعات درمانی برسید." : "Move from a clinical question to disease biology, molecular targets, evidence and therapeutic studies."}</p></div><span className="section-index">PCELL / DISEASES</span></div>
      <div className="notice-panel" role="note"><strong>{fa ? "راهنمای تفسیر شواهد" : "Evidence interpretation"}</strong><p>{fa ? "وجود ارتباط زیستی یا مولکولی به‌تنهایی به معنای اثربخشی بالینی یا تأیید درمان نیست. هر نتیجه باید در منبع اصلی و طراحی مطالعه بررسی شود. این صفحه نقطه شروع اکتشاف است، نه توصیه پزشکی." : "A biological or molecular association alone does not establish clinical efficacy or treatment approval. Verify each finding in its primary source and study design. This page is a discovery starting point, not medical advice."}</p></div>
      <div className="module-grid">{pathways.map((item, index) => <article className="module-card" key={item.key}><div className="module-card-top"><span className="module-icon">0{index + 1}</span><span className="module-number">DISEASE AREA</span></div><h2>{fa ? item.fa : item.en}</h2><p>{fa ? item.faDesc : item.enDesc}</p><small>{item.examples}</small></article>)}</div>
    </section>
    <section className="module-section"><div className="section-heading"><div><span className="section-overline">CONNECTED INTELLIGENCE</span><h2>{fa ? "ابزارهای مرتبط" : "Connected intelligence tools"}</h2><p>{fa ? "برای بررسی هر بیماری، از مسیرهای زیر به منابع مولکولی و شواهد بروید." : "Use these connected workspaces to investigate molecular context and supporting evidence."}</p></div></div>
      <div className="module-grid">{tools.map((item) => <Link className="module-card" href={`/${l}/${item.href}`} key={item.href}><div className="module-card-top"><span className="module-icon">↗</span></div><h3>{fa ? item.fa : item.en}</h3><p>{fa ? item.faDesc : item.enDesc}</p><span className="module-arrow">↗</span></Link>)}</div>
    </section>
    <footer className="site-footer"><Link href={`/${l}`}>{fa ? "بازگشت به خانه" : "Back to home"}</Link><span>PCELL · {L.site}</span></footer>
  </main>;
}
