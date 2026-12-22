import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import EditorialReviewPanel from "@/components/EditorialReviewPanel";
import EntityAliasReviewPanel from "@/components/EntityAliasReviewPanel";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 const fa = lang === "fa";
 return { title: fa ? "پنل مدیریت تحریریه PCELL" : "PCELL Editorial Workspace", description: fa ? "این مسیر بخشی از محیط داخلی مدیریت و بازبینی PCELL است." : "This route is part of the internal PCELL editorial and moderation workspace.", robots: { index: false, follow: false } };
}

export default async function EditorialStudio({params}:{params:Promise<{lang:string}>}) {
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / EDITORIAL STUDIO</p><h1>{fa?"اتاق خبر و تحریریه":"Editorial Studio"}</h1><p className="intel-sub">{fa?"مرکز بررسی منابع، تصمیم تحریریه و آماده‌سازی محتوای تخصصی سلول‌درمانی.":"Review source-backed cell therapy intelligence before it moves toward publication."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/editorial`}>{fa?"English":"فارسی"}</Link></header>
  <section className="sponsor-hero"><span className="section-overline">{fa?"کنترل کیفیت تحریریه":"EDITORIAL QUALITY CONTROL"}</span><h2>{fa?"هیچ خبر تأییدنشده‌ای خودکار منتشر نمی‌شود":"No unreviewed story is published automatically"}</h2><p>{fa?"هر کارت به منبع اصلی پیوند دارد. تأیید، فقط اجازه ورود به مرحله بعدی تولید محتوا را می‌دهد و به‌تنهایی خبر را عمومی نمی‌کند.":"Every item links to its original source. Approval only moves it to the next editorial stage; it does not make the story public."}</p></section>
  <div className="editorial-campaign-link"><Link className="primary-cta" href={`/${lang}/editorial/newsletter`}>{fa?"استودیوی کمپین خبرنامه":"Newsletter campaign studio"} ↗</Link> <Link className="secondary-cta" href={`/${lang}/editorial/scientists`}>{fa?"بررسی پروفایل پژوهشگران":"Scientist profile moderation"} ↗</Link> <Link className="secondary-cta" href={`/${lang}/editorial/events`}>{fa?"بررسی رویدادها":"Event moderation"} ↗</Link></div>
  <EditorialReviewPanel lang={fa?"fa":"en"}/>
  <EntityAliasReviewPanel lang={fa?"fa":"en"}/>
  <p className="intel-disclaimer">{fa?"رده شواهد و تطبیق منابع شاخص‌های کمکی هستند و جایگزین بررسی علمی و داوری انسانی نیستند.":"Evidence tiers and source matching are decision-support signals, not substitutes for scientific review and human judgment."}</p>
  <style>{`
   .editorial-queue{margin:2rem 0}.editorial-toolbar{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start;margin-bottom:1rem}.editorial-toolbar h2{font-size:1.5rem;margin:.5rem 0}.editorial-toolbar p,.editorial-item p{color:var(--muted,#9aa8b8);line-height:1.7}.editorial-toolbar button,.editorial-actions button{border:1px solid rgba(80,210,190,.35);background:rgba(20,160,145,.12);color:inherit;padding:.65rem 1rem;border-radius:10px;cursor:pointer}.editorial-list{display:grid;gap:1rem}.editorial-item{padding:1.2rem;border:1px solid rgba(130,170,190,.2);border-radius:16px;background:rgba(8,24,38,.42)}.editorial-item h3{font-size:1.1rem;line-height:1.6;margin:.7rem 0}.editorial-item-top{display:flex;justify-content:space-between;gap:1rem;color:var(--muted,#9aa8b8);font-size:.8rem}.editorial-source{color:#66d8c4}.editorial-meta{font-size:.8rem;color:var(--muted,#9aa8b8);margin:.7rem 0}.editorial-item a{color:#66d8e8;text-decoration:underline}.editorial-actions{display:flex;gap:.6rem;margin-top:1rem}.editorial-actions .editorial-reject{border-color:rgba(240,120,120,.35);background:rgba(180,50,50,.12)}.editorial-status{display:inline-block;margin-top:1rem;font-size:.85rem;color:#70d6bc}.editorial-error{color:#ff9b9b}.editorial-queue button:disabled{opacity:.5;cursor:wait}@media(max-width:600px){.editorial-toolbar{flex-direction:column}.editorial-item-top{flex-direction:column}}
  `}</style>
 </main>;
}
