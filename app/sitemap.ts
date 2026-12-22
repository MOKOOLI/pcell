import type { MetadataRoute } from "next";
import { neon } from "@neondatabase/serverless";
import {
  companySlug,
  getCompanyProfiles,
  getRegulatoryProducts,
  productSlug,
} from "@/lib/intelligence";
import { getVerifiedPublicScientistSlugs } from "@/lib/scientist-seo";

export const revalidate = 3600;

const base = "https://gcelltherapy.ir";
const routes = [
  "", "/cgt", "/breakthroughs", "/atlas", "/intelligence", "/literature", "/evidence", "/patents", "/molecular", "/delivery", "/manufacturing", "/safety",
  "/pipeline", "/registries", "/trial-intelligence", "/alerts", "/radar", "/briefing",
  "/companies", "/diseases", "/products", "/grants", "/funding", "/investments",
  "/competitive-intelligence", "/research-development", "/iran", "/academy", "/api", "/organizations", "/investors", "/collaborations", "/events", "/live", "/videos", "/scientists", "/opportunities",
  "/sources", "/sponsorship", "/newsletter", "/contact", "/collaborate",
];

function investorSlug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function getInvestorSitemapEntries(): Promise<string[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT DISTINCT substring(tag FROM length('investor-mention:') + 1) AS investor_name
      FROM news_items n
      CROSS JOIN LATERAL unnest(COALESCE(n.tags, ARRAY[]::text[])) AS tag
      WHERE n.status = 'published'
        AND tag LIKE 'investor-mention:%'
        AND length(substring(tag FROM length('investor-mention:') + 1)) > 1
      ORDER BY investor_name
      LIMIT 2000
    `;
    return rows.flatMap((row) => {
      const slug = investorSlug(String(row.investor_name || ""));
      return slug && slug.length <= 120 ? [`/investors/${slug}`] : [];
    });
  } catch (error) {
    console.error(
      "[PCELL] Investor sitemap lookup unavailable",
      error instanceof Error ? error.name : "UnknownError",
    );
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [companies, products, scientistSlugs, investorRoutes] = await Promise.all([
    getCompanyProfiles(),
    getRegulatoryProducts(),
    getVerifiedPublicScientistSlugs(),
    getInvestorSitemapEntries(),
  ]);

  // Detail URLs are derived from the same qualified records and slug helpers
  // used by the public detail pages. No generic organization or unverified
  // scientist profile is admitted to crawler discovery.
  const detailRoutes = [
    ...companies.map((company) => `/companies/${companySlug(company.company)}`),
    ...products.map((product) => `/products/${productSlug(product.title_en)}-${product.id}`),
    ...scientistSlugs.map((slug) => `/scientists/${encodeURIComponent(slug)}`),
    ...investorRoutes,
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
        route === "" || route === "/radar" || route === "/intelligence" || route === "/briefing"
          ? "daily" as const
          : "weekly" as const,
      priority:
        route === ""
          ? 1
          : ["/intelligence", "/pipeline", "/companies", "/scientists", "/events", "/literature"].includes(route)
            ? 0.85
            : route.startsWith("/companies/") || route.startsWith("/products/") || route.startsWith("/scientists/")
              ? 0.65
              : 0.7,
    })),
  );
}
