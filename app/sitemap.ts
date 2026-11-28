import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return ["fa", "en"].map((l) => ({ url: `${base}/${l}`, changeFrequency: "daily" as const, priority: 1 }));
}
