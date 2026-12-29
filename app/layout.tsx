import type { Metadata } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import "@fontsource-variable/vazirmatn";
import "./globals.css";
import "./cell-hero.css";
import "./pcell-navigation.css";
import "./home-institutional.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://gcelltherapy.ir"),
  applicationName: "PCELL",
  category: "science",
  title: {
    default: "PCELL — Global Cell Therapy Intelligence",
    // Page metadata already carries the PCELL brand where appropriate.
    // Appending it globally created duplicate suffixes such as "| PCELL | PCELL".
    template: "%s",
  },
  description:
    "A bilingual intelligence workspace for cell and gene therapy research, clinical trials, companies, products, regulatory developments and market signals.",
  alternates: { languages: { fa: "/fa", en: "/en" } },
  openGraph: {
    type: "website",
    siteName: "PCELL",
    title: "PCELL — Global Cell & Gene Therapy Intelligence",
    description: "Research evidence, clinical development, companies, grants, investors and regulatory intelligence for cell and gene therapy.",
    url: "https://gcelltherapy.ir",
    locale: "fa_IR",
    alternateLocale: ["en_US"],
  },
  twitter: {
    card: "summary_large_image",
    title: "PCELL — Global Cell & Gene Therapy Intelligence",
    description: "A global intelligence workspace for cell and gene therapy.",
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  icons: { icon: "/icon.svg", shortcut: "/icon.svg" },
};

export default async function Root({ children }: { children: ReactNode }) {
  const requestHeaders = await headers();
  const locale = requestHeaders.get("x-pcell-locale") === "en" ? "en" : "fa";
  return (
    <html lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "Organization", "@id": "https://gcelltherapy.ir/#organization", name: "PCELL", url: "https://gcelltherapy.ir", logo: "https://gcelltherapy.ir/pcell-mark.svg", description: "Global cell and gene therapy intelligence." },
            { "@type": "WebSite", "@id": "https://gcelltherapy.ir/#website", name: "PCELL", url: "https://gcelltherapy.ir", inLanguage: ["fa", "en"], publisher: { "@id": "https://gcelltherapy.ir/#organization" } }
          ]
        }) }} />
        {children}
      </body>
    </html>
  );
}
