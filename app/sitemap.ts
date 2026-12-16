import type { MetadataRoute } from "next";
import { companySlug, getCompanyProfiles, getRegulatoryProducts, productSlug } from "@/lib/intelligence";
import { getVerifiedPublicScientistSlugs } from "@/lib/scientist-seo";

export const revalidate = 3600;

const SITE_URL = "https://gcelltherapy.ir";

const routes = [
  "",
  "/alerts",
  "/atlas",
  "/briefing",
  "/cgt",
  "/companies",
  "/competitive-intelligence",
  "/events",
  "/evidence",
  "/funding",
  "/grants",
  "/intelligence",
  "/investments",
  "/iran",
  "/literature",
  "/newsletter",
  "/pipeline",
  "/products",
  "/radar",
  "/scientists",
  "/sources",
  "/sponsorship",
  "/trial-intelligence",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [companies, products, scientistSlugs] = await Promise.all([
    getCompanyProfiles(),
    getRegulatoryProducts(),
    getVerifiedPublicScientistSlugs(),
  ]);

  const detailRoutes = [
    ...companies.map((company) => `/companies/${companySlug(company.company)}`),
    ...products.map((product) => `/products/${productSlug(product.title_en)}`),
    ...scientistSlugs.map((slug) => `/scientists/${encodeURIComponent(slug)}`),
  ];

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
      changeFrequency:
        route === "" || route === "/radar" || route === "/briefing"
          ? "daily" as const
          : "weekly" as const,
      priority:
        route === ""
          ? 1
          : ["/pipeline", "/companies", "/literature", "/scientists"].includes(route)
            ? 0.9
            : 0.65,
    })),
  );
}
