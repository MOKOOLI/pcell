import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./cell-hero.css";
import "./pcell-navigation.css";
import { Vazirmatn } from "next/font/google";

const vazirmatn = Vazirmatn({ subsets: ["arabic", "latin"], weight: ["400", "500", "600", "700", "800"], display: "swap", variable: "--font-vazirmatn" });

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
      <body className={vazirmatn.variable}>{children}</body>
    </html>
  );
}
