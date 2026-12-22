import Link from "next/link";
import {notFound} from "next/navigation";
import {langs,Lang} from "@/lib/i18n";
import ScientificQAModeration from "@/components/ScientificQAModeration";
export const dynamic="force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 const fa = lang === "fa";
 return { title: fa ? "مدیریت پرسش و پاسخ علمی" : "Scientific Q&A Moderation Desk", description: fa ? "این مسیر بخشی از محیط داخلی مدیریت و بازبینی PCELL است." : "This route is part of the internal PCELL editorial and moderation workspace.", robots: { index: false, follow: false } };
}

export default async function ScientificQAPage({params}:{params:Promise<{lang:string}>}){
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}/editorial/events`}>← {fa?"مدیریت رویدادها":"Event moderation"}</Link><p className="eyebrow">PCELL / EDITORIAL STUDIO</p><h1>{fa?"میز پرسش‌وپاسخ علمی":"Scientific Q&A desk"}</h1><p className="intel-sub">{fa?"بررسی، انتشار و پاسخ‌گویی به پرسش‌های علمی رویدادهای PCELL.":"Review, publish and answer scientific questions submitted to PCELL events."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/editorial/scientific-qa`}>{fa?"English":"فارسی"}</Link></header>
  <ScientificQAModeration fa={fa}/>
 </main>;
}
