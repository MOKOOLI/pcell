import { notFound } from "next/navigation";
import { langs, type Lang } from "@/lib/i18n";
import BiobankDirectory from "@/components/BiobankDirectory";

export const revalidate = 3600;

export function generateStaticParams() {
  return langs.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  const title = fa
    ? "شبکه جهانی بانک‌های زیستی و منابع سلولی | PCELL"
    : "Global Biobank & Cell Resource Network | PCELL";
  const description = fa
    ? "دایرکتوری دوزبانه بانک‌های خون بندناف، زیست‌بانک‌های پژوهشی و مراکز پردازش سلولی مرتبط با اکوسیستم سلول‌درمانی و ژن‌درمانی، همراه با منابع و وضعیت شواهد."
    : "Explore a bilingual directory of cord blood banks, research biobanks and cellular-therapy processing centres, with source links and transparent evidence labels.";
  const canonical = `/${lang}/biobanks`;
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: { fa: "/fa/biobanks", en: "/en/biobanks" },
    },
    openGraph: {
      type: "website",
      siteName: "PCELL",
      title,
      description,
      url: `https://gcelltherapy.ir${canonical}`,
      locale: fa ? "fa_IR" : "en_US",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function BiobanksPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  return <main><BiobankDirectory lang={lang as "fa" | "en"} /></main>;
}
