import type { MetadataRoute } from "next";

const SITE_URL = "https://gcelltherapy.ir";

// Public, language-specific landing pages. Transactional newsletter endpoints
// and parameterized records are intentionally excluded from this static sitemap.
const routes = [
  "",
  "/atlas",
  "/cgt",
  "/intelligence",
  "/literature",
  "/genes",
  "/proteins",
  "/structures",
  "/pathways",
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
  "/scientists",
  "/sources",
  "/sponsorship",
  "/editorial",
  "/editorial/events",
  "/editorial/newsletter",
  "/newsletter",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return ["fa", "en"].flatMap((lang) =>
    routes.map((route) => ({
      url: `${SITE_URL}/${lang}${route}`,
      lastModified: now,
      changeFrequency: route === "" || route === "/radar" || route === "/briefing" ? "daily" : "weekly",
      priority: route === "" ? 1 : route === "/pipeline" || route === "/companies" || route === "/literature" ? 0.9 : 0.7,
    })),
  );
}
