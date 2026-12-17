import type { Metadata } from "next";

type LocalizedPageMetadataInput = {
  lang: string;
  path: string;
  titleFa: string;
  titleEn: string;
  descriptionFa: string;
  descriptionEn: string;
};

export function localizedPageMetadata({
  lang,
  path,
  titleFa,
  titleEn,
  descriptionFa,
  descriptionEn,
}: LocalizedPageMetadataInput): Metadata {
  const fa = lang === "fa";
  const title = fa ? titleFa : titleEn;
  const description = fa ? descriptionFa : descriptionEn;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://gcelltherapy.ir").replace(/\/+$/, "");
  const url = `${siteUrl}/${lang}${path}`;

  return {
    title,
    description,
    alternates: {
      canonical: `/${lang}${path}`,
      languages: {
        fa: `/fa${path}`,
        en: `/en${path}`,
      },
    },
    openGraph: {
      type: "website",
      siteName: "PCELL",
      title,
      description,
      url,
      locale: fa ? "fa_IR" : "en_US",
      alternateLocale: fa ? ["en_US"] : ["fa_IR"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}
