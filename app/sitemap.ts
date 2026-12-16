import type { MetadataRoute } from "next";
import { companySlug, getCompanyProfiles, getRegulatoryProducts, productSlug } from "@/lib/intelligence";
import { searchTrialIntelligence } from "@/lib/trial-intelligence";
import { getVerifiedPublicScientistSlugs } from "@/lib/scientist-seo";

export const revalidate = 3600;

const SITE_URL = "https://gcelltherapy.ir";

// Public landing pages plus data-backed company and product detail records.
// Other parameterized scientific records are excluded until their identifiers are curated.
const routes = [
  "",
  "/atlas",
  "/cgt",
  "/intelligence",
  "/literature",
  "/evidence",
  "/pipeline",
  "/trial-intelligence",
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
  const [companies, products] = await Promise.all([
    getCompanyProfiles(),
    getRegulatoryProducts(),
  ]);

  const detailRoutes = [
    ...companies.map((company) => `/companies/${companySlug(company.company)}`),
    ...products.map((product) => `/products/${productSlug(product.title_en)}`),\n    ...trialFeed.trials\n      .map((trial) => trial.external_id.toUpperCase())\n      .filter((nctId) => /^NCT\\d{8}$/.test(nctId))\n      .map((nctId) => `/trial-intelligence/${nctId}`),\n    ...scientistSlugs.map((slug) => `/scientists/${encodeURIComponent(slug)}`),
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
