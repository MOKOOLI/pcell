import type { MetadataRoute } from "next";

const base = process.env.NEXT_PUBLIC_SITE_URL || "https://gcelltherapy.ir";
const routes = [
  "", "/cgt", "/atlas", "/intelligence", "/literature", "/evidence", "/patents", "/molecular", "/delivery", "/manufacturing", "/safety",
  "/pipeline", "/registries", "/trial-intelligence", "/alerts", "/radar", "/briefing",
  "/companies", "/products", "/grants", "/funding", "/investments",
  "/competitive-intelligence", "/iran", "/events", "/live", "/videos", "/scientists",
  "/sources", "/sponsorship", "/newsletter", "/contact", "/collaborate",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return ["fa", "en"].flatMap((lang) =>
    routes.map((route) => ({
      url: `${base}/${lang}${route}`,
      lastModified: now,
      changeFrequency: route === "" || route === "/radar" || route === "/intelligence" ? "daily" as const : "weekly" as const,
      priority: route === "" ? 1 : ["/intelligence", "/pipeline", "/companies", "/scientists", "/events"].includes(route) ? 0.85 : 0.7,
    }))
  );
}
