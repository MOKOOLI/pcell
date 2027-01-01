import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import ScienceSectionVisuals from "@/components/ScienceSectionVisuals";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";

export function generateStaticParams() { return langs.map((lang) => ({ lang })); }
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  return localizedPageMetadata({
    lang,
    path: "/molecular",
    titleFa: "اطلس ژن، هدف، پروتئین و مسیرهای زیستی | PCELL",
    titleEn: "Gene, Target, Protein & Pathway Intelligence | PCELL",
    descriptionFa: "درگاه یکپارچه برای بررسی ژن‌ها، اهداف درمانی، پروتئین‌ها، مسیرهای زیستی و ساختارهای مولکولی مرتبط با درمان‌های سلولی و ژنی.",
    descriptionEn: "A bilingual entry point to gene identity, therapeutic targets, proteins, biological pathways and molecular structures relevant to cell and gene therapy.",
  });
}

export default async function MolecularHub({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const modules = [
    { href: "/genes/CD19", en: "Gene intelligence", fa: "هوشمندی ژن", descEn: "Gene identity, genomic context and external identifiers.", descFa: "هویت ژن، زمینه ژنومی و شناسه‌های مرجع." },
    { href: "/targets/ENSG00000177455", en: "Therapeutic target evidence", fa: "شواهد اهداف درمانی", descEn: "Target–disease associations and supporting evidence.", descFa: "ارتباط هدف و بیماری همراه با شواهد پشتیبان." },
    { href: "/proteins/CD19", en: "Protein intelligence", fa: "هوشمندی پروتئین", descEn: "Protein identity, reviewed annotations and cross-references.", descFa: "هویت پروتئین، حاشیه‌نویسی‌های بازبینی‌شده و ارجاع‌های متقاطع." },
    { href: "/pathways/CD19", en: "Biological pathways", fa: "مسیرهای زیستی", descEn: "Pathway context and biological process relationships.", descFa: "زمینه مسیرهای زیستی و ارتباط فرایندهای سلولی." },
    { href: "/structures/CD19", en: "Molecular structures", fa: "ساختارهای مولکولی", descEn: "Available structural records and molecular context.", descFa: "رکوردهای ساختاری موجود و زمینه مولکولی." },
  ];
  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / MOLECULAR INTELLIGENCE</p>
        <h1>{fa ? "هوشمندی مولکولی و اهداف درمانی" : "Molecular & Therapeutic Target Intelligence"}</h1>
        <p className="intel-sub">{fa
          ? "از ژن و پروتئین تا مسیر زیستی و ساختار؛ یک نقطه ورود برای بررسی زیست‌شناسی اهداف مرتبط با سلول‌درمانی و ژن‌درمانی."
          : "From genes and proteins to pathways and structures—a single entry point for exploring the biology behind cell and gene therapy targets."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/molecular`}>{fa ? "English" : "فارسی"}</Link>
    </header>
    <ScienceSectionVisuals lang={lang as "fa" | "en"} items={["cell", "vector"]} />
    <div className="intel-record" style={{ marginTop: 18 }}>
      <p className="intel-disclaimer">{fa
        ? "نمونه‌های زیر با CD19 باز می‌شوند تا مسیرهای موجود قابل مشاهده باشند. برای تحلیل واقعی، نماد ژن یا شناسه مرجع هدف موردنظر را در صفحه مربوط وارد کنید. ارتباط هدف با بیماری یا مسیر به‌تنهایی اثربخشی بالینی یا مناسب‌بودن هدف برای یک درمان را اثبات نمی‌کند."
        : "The examples below open with CD19 to make the existing workflows discoverable. For a real analysis, use the relevant gene symbol or target identifier in the destination page. A target–disease or pathway association alone does not establish clinical efficacy or therapeutic suitability."}</p>
    </div>
    <section className="trial-intel-grid" style={{ marginTop: 22 }}>
      {modules.map((item) => <article className="intel-record" key={item.href}>
        <p className="eyebrow">MOLECULAR DATA</p>
        <h2><Link href={`/${lang}${item.href}`}>{fa ? item.fa : item.en} ↗</Link></h2>
        <p>{fa ? item.descFa : item.descEn}</p>
      </article>)}
    </section>
    <p className="intel-disclaimer">{fa
      ? "منابع و میزان پوشش در هر ماژول متفاوت است؛ رکورد منبع، امتیاز ارتباط و شواهد تجربی باید از هم تفکیک شوند."
      : "Source coverage differs by module. Source records, association scores and experimental evidence must remain distinct."}</p>
  </main>;
}
