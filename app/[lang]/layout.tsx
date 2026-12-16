import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import "../globals.css";
import "../cell-hero.css";
import "../pcell-navigation.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://gcelltherapy.ir"),
  title: {
    default: "PCELL — Global Cell & Gene Therapy Intelligence",
    template: "%s | PCELL",
  },
  description:
    "A bilingual global intelligence platform for cell and gene therapy research, clinical trials, companies, products, regulatory developments, funding and market signals.",
  applicationName: "PCELL",
  openGraph: {
    type: "website",
    siteName: "PCELL",
    title: "PCELL — Global Cell & Gene Therapy Intelligence",
    description:
      "Connect scientific evidence, clinical trials, company pipelines and emerging products in one intelligence workspace.",
  },
  twitter: {
    card: "summary_large_image",
    title: "PCELL — Global Cell & Gene Therapy Intelligence",
    description:
      "Global intelligence for cell and gene therapy research, clinical development and industry.",
  },
};

export function generateStaticParams() {
  return langs.map((lang) => ({ lang }));
}

export default async function LocaleRootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();

  return (
    <html lang={lang} dir={lang === "fa" ? "rtl" : "ltr"}>
      <body style={{ fontFamily: "Vazirmatn, system-ui, Tahoma, sans-serif" }}>
        {children}
      </body>
    </html>
  );
}
