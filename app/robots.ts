const base = process.env.NEXT_PUBLIC_SITE_URL || "https://gcelltherapy.ir";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/admin/",
          "/fa/editorial/",
          "/en/editorial/",
          "/fa/newsletter/confirm",
          "/en/newsletter/confirm",
          "/fa/newsletter/unsubscribe",
          "/en/newsletter/unsubscribe",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
