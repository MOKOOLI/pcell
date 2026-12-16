import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./cell-hero.css";
import "./pcell-navigation.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://gcelltherapy.ir"),
  title: {
    default: "PCELL — Global Cell & Gene Therapy Intelligence",
    template: "%s | PCELL",
  },
  description:
    "A bilingual global intelligence platform for cell and gene therapy research, clinical trials, companies, products, regulatory developments, funding and market signals.",
  applicationName: "PCELL",
  alternates: {
    canonical: "/en",
    languages: {
      en: "/en",
      fa: "/fa",
      "x-default": "/en",
    },
  },
  openGraph: {
    type: "website",
    siteName: "PCELL",
    title: "PCELL — Global Cell & Gene Therapy Intelligence",
    description:
      "Connect scientific evidence, clinical trials, company pipelines and emerging products in one intelligence workspace.",
    url: "https://gcelltherapy.ir/en",
    locale: "en_US",
    alternateLocale: ["fa_IR"],
  },
  twitter: {
    card: "summary_large_image",
    title: "PCELL — Global Cell & Gene Therapy Intelligence",
    description:
      "Global intelligence for cell and gene therapy research, clinical development and industry.",
  },
};

export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Vazirmatn, system-ui, Tahoma, sans-serif" }}>{children}</body>
    </html>
  );
}
