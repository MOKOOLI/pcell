const canonicalBase = "https://pcell-app.vercel.app";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${canonicalBase}/sitemap.xml`,
  };
}
