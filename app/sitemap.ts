import type { MetadataRoute } from "next";
import { neon } from "@neondatabase/serverless";

export const dynamic = "force-dynamic";

const base = process.env.NEXT_PUBLIC_SITE_URL || "https://gcelltherapy.ir";
const routes = [
  "", "/cgt", "/breakthroughs", "/atlas", "/intelligence", "/literature", "/evidence", "/patents", "/molecular", "/delivery", "/manufacturing", "/safety",
  "/pipeline", "/registries", "/trial-intelligence", "/alerts", "/radar", "/briefing",
  "/companies", "/diseases", "/api", "/products", "/grants", "/funding", "/investments",
  "/competitive-intelligence", "/iran", "/events", "/live", "/videos", "/scientists", "/opportunities",
  "/sources", "/sponsorship", "/newsletter", "/contact", "/collaborate",
];

function investorSlug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function getInvestorSitemapEntries(): Promise<MetadataRoute.Sitemap> {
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
      if (!slug || slug.length > 120) return [];
      return ["fa", "en"].map((lang) => ({
        url: `${base}/${lang}/investors/${slug}`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.55,
      }));
    });
  } catch {
    // A temporary database outage must not make the public sitemap unavailable.
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticEntries = ["fa", "en"].flatMap((lang) =>
    routes.map((route) => ({
      url: `${base}/${lang}${route}`,
      lastModified: now,
      changeFrequency: route === "" || route === "/radar" || route === "/intelligence" ? "daily" as const : "weekly" as const,
      priority: route === "" ? 1 : ["/intelligence", "/pipeline", "/companies", "/scientists", "/events"].includes(route) ? 0.85 : 0.7,
    }))
  );
  const investorEntries = await getInvestorSitemapEntries();
  return [...staticEntries, ...investorEntries];
}
