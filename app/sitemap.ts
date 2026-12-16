import type { MetadataRoute } from "next";
import { companySlug, getCompanyProfiles, getRegulatoryProducts, productSlug } from "@/lib/intelligence";
import { searchTrialIntelligence } from "@/lib/trial-intelligence";
import { getVerifiedPublicScientistSlugs } from "@/lib/scientist-seo";

export const revalidate = 3600;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gcelltherapy.ir";

// Public landing pages plus data-backed detail records.
const routes = [
  "",
  "/atlas",
  "/cgt",
  "/intelligence",
  "/literature",
  "/evidence",
  "/pipeline",
  "/trial-intelligence",
  "/scientists",
  "/alerts",
  "/companies",
  "/products",
  "/grants",
  "/funding",
  "/investments",
  "/events",
  "/radar",
  "/briefing",
  "/iran",
  "/competitive-intelligence",
  "/sources",
  "/sponsorship",
  "/newsletter",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [companies, products, trialFeed, scientistSlugs] = await Promise.all([
    getCompanyProfiles(),
    getRegulatoryProducts(),
    searchTrialIntelligence("", "", 1000),
    getVerifiedPublicScientistSlugs(),
  ]);

  const detailRoutes = [
    ...companies.map((company) => `/companies/${companySlug(company.company)}`),
    ...products.map((product) => `/products/${productSlug(product.title_en)}`),
    ...trialFeed.trials
      .map((trial) => trial.external_id.toUpperCase())
      .filter((nctId) => /^NCT\d{8}$/.test(nctId))
      .map((nctId) => `/trial-intelligence/${nctId}`),
    ...scientistSlugs.map((slug) => `/scientists/${encodeURIComponent(slug)}`),
  ].filter((route) => !route.endsWith("/"));

  const publicRoutes = [...new Set([...routes, ...detailRoutes])];

  return ["fa", "en"].flatMap((lang) =>
    publicRoutes.map((route) => ({
      url: `${SITE_URL}/${lang}${route}`,
      alternates: {
        languages: {
          fa: `${SITE_URL}/fa${route}`,
          en: `${SITE_URL}/en${route}`,
        },
      },
      changeFrequency: route === "" || route === "/radar" || route === "/briefing" ? "daily" : "weekly",
      priority: route === "" ? 1 : route === "/pipeline" || route === "/companies" || route === "/literature" ? 0.9 : 0.65,
    })),
  );
}
