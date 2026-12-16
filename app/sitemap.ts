import type { MetadataRoute } from "next";

const SITE_URL = "https://gcelltherapy.ir";

// Public landing pages only. Parameterized scientific records are added later
// through a data-backed sitemap once their canonical detail URLs are verified.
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
  "/scientists",
  "/sources",
  "/sponsorship",
  "/newsletter",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return ["fa", "en"].flatMap((lang) =>
    routes.map((route) => ({
      url: `${SITE_URL}/${lang}${route}`,
      changeFrequency: route === "" || route === "/radar" || route === "/briefing" ? "daily" : "weekly",
      priority: route === "" ? 1 : route === "/pipeline" || route === "/companies" || route === "/literature" ? 0.9 : 0.7,
    })),
  );
}
