const SITE_URL = "https://gcelltherapy.ir";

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
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
