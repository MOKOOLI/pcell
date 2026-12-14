import type { MetadataRoute } from "next";

// Keep all indexed URLs on the canonical production host. An old
// NEXT_PUBLIC_SITE_URL value must not leak deprecated domains into the sitemap.
const base = "https://pcell-app.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/intelligence",
    "/pipeline",
    "/companies",
    "/products",
    "/evidence",
    "/alerts",
    "/sources",
    "/sponsorship",
  ];

  return ["fa", "en"].flatMap((lang) =>
    routes.map((route) => ({
      url: `${base}/${lang}${route}`,
      changeFrequency: route === "" ? ("daily" as const) : ("weekly" as const),
      priority: route === "" ? 1 : 0.75,
    })),
  );
}
