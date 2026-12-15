import type { MetadataRoute } from "next";
const base = process.env.NEXT_PUBLIC_SITE_URL || "https://pcell-app.vercel.app";
export default function sitemap(): MetadataRoute.Sitemap {
 const routes=["","/intelligence","/pipeline","/companies","/products","/evidence","/alerts","/sources","/sponsorship","/events"];
 return ["fa","en"].flatMap(lang=>routes.map(route=>({url:`${base}/${lang}${route}`,changeFrequency:route===""?"daily" as const:"weekly" as const,priority:route===""?1:0.75})));
}
