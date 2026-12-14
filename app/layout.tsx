import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./cell-hero.css";
import "./pcell-navigation.css";

export const metadata: Metadata = {
  title: {
    default: "PCELL — Global Cell Therapy Intelligence",
    template: "%s | PCELL",
  },
  description:
    "A bilingual intelligence workspace for cell and gene therapy research, clinical trials, companies, products, regulatory developments and market signals.",
};

export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Vazirmatn, system-ui, Tahoma, sans-serif" }}>{children}</body>
    </html>
  );
}
