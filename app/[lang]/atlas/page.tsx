import { notFound } from "next/navigation";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import GlobalCellAtlas from "@/components/GlobalCellAtlas";
import AtlasTrendInsights from "@/components/AtlasTrendInsights";
import AtlasOpportunityRadar from "@/components/AtlasOpportunityRadar";
import { getGlobalAtlasSnapshot } from "@/lib/atlas";
import { langs, Lang } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  const title = fa ? "اطلس جهانی سلول‌درمانی و ژن‌درمانی | PCELL" : "Global Cell & Gene Therapy Atlas | PCELL";
  const description = fa
    ? "نقشه و تحلیل جغرافیایی کارآزمایی‌های سلول‌درمانی و ژن‌درمانی بر اساس رکوردهای عمومی ClinicalTrials.gov؛ با توضیح محدودیت پوشش و تاریخ بازیابی."
    : "Explore a geographic atlas and trend analysis of cell and gene therapy trials from public ClinicalTrials.gov records, with explicit coverage and retrieval caveats.";
  const canonical = `/${lang}/atlas`;
  return {
    title,
    description,
    alternates: { canonical, languages: { fa: "/fa/atlas", en: "/en/atlas" } },
    openGraph: {
      type: "website",
      siteName: "PCELL",
      title,
      description,
      url: `https://gcelltherapy.ir${canonical}`,
      locale: fa ? "fa_IR" : "en_US",
      alternateLocale: fa ? ["en_US"] : ["fa_IR"],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function AtlasPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const l = lang as Lang;
  const fa = l === "fa";
  const snapshot = await getGlobalAtlasSnapshot();
  const { trials } = snapshot;
  return <main className="home-shell atlas-page" dir={fa ? "rtl" : "ltr"} lang={l}>
    <header className="home-topbar">
      <Link className="brand-lockup" href={`/${l}`}><span className="brand-mark">P</span><span><b>PCELL</b><small>GLOBAL CELL & GENE THERAPY INTELLIGENCE</small></span></Link>
      <SiteNav lang={l} />
      <Link className="language-pill" href={`/${fa ? "en" : "fa"}/atlas`}>{fa ? "EN" : "فارسی"}</Link>
    </header>
    <section className="atlas-hero">
      <span className="hero-kicker"><i/> {fa ? "اطلس جهانی توسعه بالینی" : "GLOBAL CLINICAL DEVELOPMENT ATLAS"}</span>
      <h1>{fa ? <>نقشه جهانی <em>سلول‌درمانی و ژن‌درمانی</em></> : <>Mapping the global <em>cell & gene therapy</em> frontier.</>}</h1>
      <p>{fa ? "از کارآزمایی‌های ثبت‌شده تا مراکز اجرای مطالعه؛ نمایی جغرافیایی از توسعه بالینی درمان‌های سلولی و ژنی." : "From registered trials to individual study sites — a geographic view of the clinical cell and gene therapy landscape."}</p>
    </section>
    <AtlasOpportunityRadar trials={trials} lang={l} />
    <AtlasTrendInsights trials={trials} lang={l} />
    <GlobalCellAtlas trials={trials} lang={l} refreshedAt={snapshot.checkedAt} sourceAvailable={snapshot.sourceAvailable} />
    <footer className="home-footer"><span>PCELL — GLOBAL CELL & GENE THERAPY INTELLIGENCE</span><span>{fa ? "منبع اصلی: ClinicalTrials.gov | پوشش داده‌ها محدود به رکوردهای بازیابی‌شده است." : "Primary source: ClinicalTrials.gov | Coverage is limited to retrieved records."}</span></footer>
  </main>;
}
