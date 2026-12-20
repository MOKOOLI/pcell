import type { MetadataRoute } from "next";

export const revalidate = 3600;

const SITE_URL = "https://gcelltherapy.ir";

// Keep sitemap generation independent of Neon and external trial APIs.
// Dynamic detail URLs can be added back after their sources are served through
// bounded, shared caches and the database egress budget has been revalidated.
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

export default function sitemap(): MetadataRoute.Sitemap {
  return ["fa", "en"].flatMap((lang) =>
    routes.map((route) => ({
      url: `${SITE_URL}/${lang}${route}`,
      alternates: {
        languages: {
          fa: `${SITE_URL}/fa${route}`,
          en: `${SITE_URL}/en${route}`,
        },
      },
      changeFrequency:
        route === "" || route === "/radar" || route === "/briefing"
          ? "daily"
          : "weekly",
      priority:
        route === ""
          ? 1
          : route === "/pipeline" || route === "/companies" || route === "/literature"
            ? 0.9
            : 0.65,
    })),
  );
}
