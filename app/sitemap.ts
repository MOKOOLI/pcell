import type { MetadataRoute } from "next";
import { companySlug, getCompanyProfiles, getRegulatoryProducts, productSlug } from "@/lib/intelligence";
import { getVerifiedPublicScientistSlugs } from "@/lib/scientist-seo";

export const revalidate = 3600;

const base = process.env.NEXT_PUBLIC_SITE_URL || "https://gcelltherapy.ir";
const routes = [
  "", "/cgt", "/atlas", "/intelligence", "/literature", "/evidence",
  "/pipeline", "/trial-intelligence", "/alerts", "/radar", "/briefing",
  "/companies", "/products", "/grants", "/funding", "/investments",
  "/competitive-intelligence", "/iran", "/events", "/scientists",
  "/sources", "/sponsorship", "/newsletter", "/genes/CD19",
  "/pathways", "/proteins", "/structures", "/targets",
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
      url: `${base}/${lang}${route}`,
      alternates: {
        languages: {
          fa: `${base}/fa${route}`,
          en: `${base}/en${route}`,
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
