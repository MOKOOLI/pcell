import type { MetadataRoute } from "next";
import { neon } from "@neondatabase/serverless";
import { companySlug, getCompanyProfiles, getRegulatoryProducts, productSlug } from "@/lib/intelligence";

export const revalidate = 3600;

const base = process.env.NEXT_PUBLIC_SITE_URL || "https://gcelltherapy.ir";
const routes = [
  "", "/cgt", "/atlas", "/intelligence", "/literature", "/evidence",
  "/pipeline", "/trial-intelligence", "/alerts", "/radar", "/briefing",
  "/companies", "/products", "/grants", "/funding", "/investments",
  "/competitive-intelligence", "/iran", "/events", "/scientists",
  "/sources", "/sponsorship", "/newsletter",
];

async function getVerifiedPublicScientistSlugs(): Promise<string[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT public_slug
      FROM pcell_scientist_profiles
      WHERE visibility = 'public'
        AND verification_status = 'verified'
        AND public_slug IS NOT NULL
        AND btrim(public_slug) <> ''
      ORDER BY display_name ASC
      LIMIT 1000
    `;
    return rows.map((row) => String(row.public_slug));
  } catch (error) {
    console.error("[PCELL] Sitemap scientist profiles unavailable", error instanceof Error ? error.name : "UnknownError");
    return [];
  }
}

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
          : ["/intelligence", "/pipeline", "/companies", "/scientists", "/events"].includes(route)
            ? 0.9
            : 0.65,
    })),
  );
}
