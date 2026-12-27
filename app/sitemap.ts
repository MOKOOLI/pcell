import type { MetadataRoute } from "next";
export const revalidate = 3600;
const base = "https://gcelltherapy.ir";
// Keep crawler discovery independent of Neon and external registries. This
// static list remains available even when the database quota is exhausted.
// Dynamic entity URLs can return after their source reads are safely cached.
const routes = [
  "", "/cgt", "/breakthroughs", "/atlas", "/intelligence", "/platform", "/literature", "/evidence", "/patents", "/molecular", "/delivery", "/manufacturing", "/safety",
  "/pipeline", "/registries", "/trial-intelligence", "/alerts", "/radar", "/briefing", "/insights", "/regulatory",
  "/companies", "/biobanks", "/diseases", "/products", "/grants", "/funding", "/investments", "/investors",
  "/competitive-intelligence", "/research-development", "/iran", "/academy", "/api", "/organizations", "/collaborations", "/partners", "/events", "/live", "/videos", "/scientists", "/opportunities",
  "/sources", "/sponsorship", "/newsletter", "/contact", "/collaborate",
  "/genes", "/pathways", "/proteins", "/structures", "/targets",
];
export default function sitemap(): MetadataRoute.Sitemap {
  return ["fa", "en"].flatMap((lang) => routes.map((route) => ({
    url: `${base}/${lang}${route}`,
    alternates: { languages: { fa: `${base}/fa${route}`, en: `${base}/en${route}` } },
    changeFrequency: route === "" || route === "/radar" || route === "/intelligence" || route === "/briefing" || route === "/insights" ? "daily" as const : "weekly" as const,
    priority: route === "" ? 1 : ["/intelligence", "/platform", "/pipeline", "/companies", "/scientists", "/events", "/literature", "/regulatory", "/insights", "/partners", "/biobanks"].includes(route) ? 0.85 : 0.7,
  })));
}
