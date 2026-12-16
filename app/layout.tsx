import type { Metadata } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import "./globals.css";
import "./cell-hero.css";
import "./pcell-navigation.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://gcelltherapy.ir"),
  title: {
    default: "PCELL — Global Cell Therapy Intelligence",
    template: "%s | PCELL",
  },
  description:
    "A bilingual intelligence workspace for cell and gene therapy research, clinical trials, companies, products, regulatory developments and market signals.",
};

export default async function Root({ children }: { children: ReactNode }) {
  const requestHeaders = await headers();
  const locale = requestHeaders.get("x-pcell-locale") === "en" ? "en" : "fa";
  return (
    <html lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
      <body>{children}</body>
    </html>
  );
}
